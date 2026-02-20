// File: routes/prescriptionRoutes.js
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import Prescription from "../models/Prescription.js";
import AreaZone from "../models/AreaZone.js";
import User from "../models/User.js";
import { io } from "../server.js";
import { logAction } from "../utils/logAction.js";

const router = express.Router();

/* ============================================================

============================================================ */
const normalizeZone = (val) =>
  typeof val === "string" ? val.trim().toUpperCase() : null;

const normalizeRoomZone = (val) =>
  typeof val === "string"
    ? val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "")
    : null;

const normalizeContactNumber = (val) => {
  if (typeof val !== "string") return "";
  return val.trim();
};

// ✅ Ensure upload folder exists
const uploadDir = path.join(path.resolve(), "uploads/prescriptions");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("📁 Created folder:", uploadDir);
}

// ✅ Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|pdf/;
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.test(ext)) cb(null, true);
    else cb(new Error("Only JPG, JPEG, PNG, and PDF files are allowed"));
  },
});

// ✅ POST /api/prescriptions/upload
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    // Verify JWT
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing token" });
    }

    const token = authHeader.split(" ")[1];
    if (!process.env.JWT_SECRET) {
      console.error("❌ Missing JWT_SECRET in .env");
      return res.status(500).json({ message: "Server misconfiguration" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      console.error("❌ JWT verification failed:", err.message);
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    // Validate file
    if (!req.file) {
      console.error("❌ No file received by multer");
      return res.status(400).json({ message: "No file uploaded" });
    }

    // ✅ Normalize area / zone (legacy-compatible)
    const rawArea = (decoded?.area || "GENERAL").toString();
    const userArea = normalizeZone(rawArea);
    const areaLower = rawArea.trim().toLowerCase();
    const areaZone = await AreaZone.findOne({ area: areaLower }).lean();
    const mappedPharmacistId = areaZone?.pharmacistId || null;
    const mappedZone = normalizeZone(areaZone?.zone || userArea || "GENERAL");
    const bodyContact = normalizeContactNumber(req.body?.contactNumber);
    const tokenContact = normalizeContactNumber(
      decoded?.contactNumber || decoded?.contact || decoded?.phone
    );

    let dbContact = "";
    if (decoded?.email) {
      const userDoc = await User.findOne({ email: decoded.email })
        .select("contact phone")
        .lean();
      dbContact = normalizeContactNumber(userDoc?.contact || userDoc?.phone);
    }

    const contactNumber = bodyContact || tokenContact || dbContact || "";

    // ✅ Save to MongoDB
    const newPrescription = new Prescription({
      userEmail: decoded.email,
      userName: decoded.name || "Anonymous User",
      contactNumber,
      area: userArea,
      zone: mappedZone,
      pharmacistId: mappedPharmacistId,
      fileUrl: `/uploads/prescriptions/${req.file.filename}`,
      uploadedAt: new Date(),
    });

    await newPrescription.save();

    console.log("📥 Prescription saved:", {
      id: newPrescription._id,
      userEmail: newPrescription.userEmail,
      contactNumber: newPrescription.contactNumber,
      area: newPrescription.area,
      zone: newPrescription.zone,
      pharmacistId: newPrescription.pharmacistId,
      fileUrl: newPrescription.fileUrl,
    });

    // ✅ Log + Emit to pharmacists + admin dashboard
    try {
      const log = await logAction({
        pharmacistId: null,
        pharmacistName: "System",
        area: userArea,
        actionType: "NEW_PRESCRIPTION",
        details: `Prescription uploaded by ${decoded.name} (${decoded.email})`,
      });

      // Emit to pharmacists in that area
      io.to(userArea).emit("newActivityLog", {
        ...(log.toObject ? log.toObject() : log),
        fileUrl: newPrescription.fileUrl,
        actionType: "NEW_PRESCRIPTION",
      });

      const pharmaRoom = normalizeRoomZone(mappedZone || userArea);
      if (pharmaRoom) {
        io.to(`pharma:${pharmaRoom}`).emit("newPrescriptionUploaded", newPrescription);
      }

      // Emit to admin dashboard
      io.emit("newActivityLog", {
        ...(log.toObject ? log.toObject() : log),
        fileUrl: newPrescription.fileUrl,
        actionType: "NEW_PRESCRIPTION",
      });

      // Emit specific event for pharmacists’ dashboard
      io.to(userArea).emit("newPrescriptionUploaded", newPrescription);

      console.log(
        `🩺 Logged + emitted NEW_PRESCRIPTION for ${decoded.email} (${userArea})`
      );
    } catch (logErr) {
      console.warn(
        "⚠️ Failed to write or emit activity log:",
        logErr?.message || logErr
      );
    }

    return res.status(201).json({
      message: "Prescription uploaded successfully",
      prescription: newPrescription,
    });
  } catch (err) {
    console.error("❌ Upload failed:", err.stack || err);
    return res.status(500).json({
      message: "Server error: " + (err.message || err),
    });
  }
});

// ✅ GET /api/prescriptions/:area — for pharmacists
router.get("/:area", async (req, res) => {
  try {
    const { area } = req.params;
    if (!area) return res.status(400).json({ message: "Area is required" });

    const normalized = normalizeZone(area);
    console.log("📤 Fetching prescriptions for area:", normalized);

    const prescriptions = await Prescription.find({
      $or: [{ zone: normalized }, { area: normalized }],
    }).sort({
      uploadedAt: -1,
    });

    return res.json(prescriptions);
  } catch (err) {
    console.error("❌ Failed to fetch prescriptions:", err.message || err);
    return res.status(500).json({
      message: "Server error while fetching prescriptions",
    });
  }
});

// ✅ GET /api/prescriptions/admin/all — admin dashboard
router.get("/admin/all", async (req, res) => {
  try {
    const prescriptions = await Prescription.find()
      .sort({ uploadedAt: -1 })
      .limit(200);
    res.json(prescriptions);
  } catch (err) {
    console.error(
      "❌ Failed to fetch all prescriptions for admin:",
      err.message
    );
    res.status(500).json({
      message: "Server error while fetching prescriptions",
    });
  }
});

export default router;
