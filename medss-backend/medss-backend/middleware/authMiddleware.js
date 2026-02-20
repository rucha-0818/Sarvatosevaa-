import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Staff from "../models/Staff.js";
import Pharmacist from "../models/Pharmacist.js";
import DeliveryZone from "../models/DeliveryZone.js";

/* ---------------- VERIFY JWT ---------------- */
export const verifyJWT = async (req, res, next) => {
  let token = null;

  // 1️⃣ Check Authorization header FIRST
  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  }

  // 2️⃣ Fallback to cookie
  if (!token && req.cookies?.token) {
    token = req.cookies.token;
  }

  // 3️⃣ No token
  if (!token) {
    console.error("🔴 AUTH FAILED: No token provided in request");
    return res.status(401).json({ message: "Not authenticated" });
  }

  try {
    // 4️⃣ Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 🔍 Debug log
    console.log("✅ DECODED TOKEN:", decoded);

    let user = null;

    // 5️⃣ Fetch correct model
    if (decoded.role === "user") {
      user = await User.findById(decoded.id).select("-password").lean();
    } else if (decoded.role === "pharmacist") {
      // Support both current Staff model and legacy Pharmacist model
      user = await Staff.findById(decoded.id).select("-password").lean();

      if (!user) {
        user = await Staff.findOne({ uid: decoded.id }).select("-password").lean();
      }

      if (!user) {
        user = await Pharmacist.findById(decoded.id).select("-password").lean();
      }
    } else {
      user = await Staff.findById(decoded.id).select("-password").lean();

      if (!user) {
        user = await Staff.findOne({ uid: decoded.id }).select("-password").lean();
      }
    }

    if (!user && decoded.role === "pharmacist" && decoded.id) {
      // Permanent fix: self-heal legacy pharmacist IDs by creating a Staff record
      // so future auth is fully DB-backed (no token-only fallback).
      if (mongoose.Types.ObjectId.isValid(decoded.id)) {
        const zoneDoc = await DeliveryZone.findOne({
          pharmacistId: new mongoose.Types.ObjectId(decoded.id),
        })
          .select("zone")
          .lean();

        const normalizedZone = String(
          decoded.zone || decoded.area || zoneDoc?.zone || "general"
        )
          .trim()
          .toLowerCase();

        await Staff.findByIdAndUpdate(
          decoded.id,
          {
            $setOnInsert: {
              uid: decoded.id,
              name: decoded.name || "Pharmacist",
              email: decoded.email || `pharmacist.${decoded.id}@medss.local`,
              password: "__AUTO_GENERATED__",
            },
            $set: {
              role: "pharmacist",
              zone: normalizedZone,
            },
          },
          { upsert: true, new: true, runValidators: false }
        );

        user = await Staff.findById(decoded.id).select("-password").lean();

        if (user) {
          console.log(`✅ AUTH SELF-HEAL: Created legacy pharmacist staff ${decoded.id}`);
        }
      }
    }

    if (!user) {
      console.error(`🔴 AUTH FAILED: User ${decoded.id} not found in database (role: ${decoded.role})`);
      return res.status(401).json({ message: "User no longer exists" });
    }

    // 6️⃣ Attach safe user object (ensure role is set)
    req.user = {
      ...user,
      _id: user._id,
      uid: user.uid || user._id?.toString?.(),
      role: decoded.role || user.role,
      area: decoded.area || user.area || user.zone || null,
      zone: decoded.zone || user.zone || user.area || null,
    };

    console.log(`✅ AUTH SUCCESS: ${req.user.role} user authenticated (${req.user._id})`);
    next();
  } catch (err) {
    console.error(`🔴 JWT verification failed: ${err.message}`);
    return res.status(401).json({ message: "Invalid token" });
  }
};

/* ---------------- ROLE CHECK ---------------- */
export const verifyRole = (role) => async (req, res, next) => {
  if (!req.user) {
    console.error(`🔴 ROLE CHECK FAILED: req.user is not defined for role check '${role}'`);
    return res.status(401).json({ message: "Not authenticated" });
  }

  const actualRole = String(req.user.role || "").toLowerCase();
  const expectedRole = String(role || "").toLowerCase();

  console.log(`🔍 ROLE CHECK: Expected '${expectedRole}', Got '${actualRole}' for user ${req.user._id}`);

  if (actualRole !== expectedRole) {
    console.error(`🔴 ROLE CHECK FAILED: User role '${actualRole}' does not match required '${expectedRole}'`);
    return res.status(403).json({ message: `Forbidden: ${role}s only` });
  }

  console.log(`✅ ROLE CHECK SUCCESS: User has required role '${expectedRole}'`);
  next();
};

/* ---------------- ROLE EXPORTS ---------------- */
export const verifyAdminJWT = [verifyJWT, verifyRole("admin")];
export const verifyPharmacistJWT = [verifyJWT, verifyRole("pharmacist")];
export const verifyDeliveryJWT = [verifyJWT, verifyRole("delivery")];
export const verifyUserJWT = [verifyJWT, verifyRole("user")];
