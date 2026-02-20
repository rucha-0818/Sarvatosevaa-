import express from "express";
import Staff from "../models/Staff.js";

import ActivityLog from "../models/ActivityLog.js";

const router = express.Router();

/* ---------------------------------------------------
   GET ALL PHARMACISTS
--------------------------------------------------- */
router.get("/", async (req, res) => {
  try {
    console.log("🔥 HIT: GET /api/admin/pharmacists");

const pharmacists = await Staff.find({ role: "pharmacist" }).sort({ createdAt: -1 });


    res.json(pharmacists);
  } catch (err) {
    console.error("❌ Error fetching pharmacists:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------------------------------------------
   GET LOGS OF ONE PHARMACIST
--------------------------------------------------- */
router.get("/logs/:id", async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`🔥 HIT: GET /api/admin/pharmacists/logs/${id}`);

    // FIRST fetch the pharmacist record
  const pharmacist = await Staff.findById(id);


    if (!pharmacist) {
      console.log("⚠️ Pharmacist not found for ID:", id);
      return res.json([]);
    }

    // NOW fetch logs for:
    // ✔ new logs (ObjectId match)
    // ✔ old logs (email match)
    // ✔ fallback logs (name match)
  const logs = await ActivityLog.find({
  $or: [
    { pharmacistId: pharmacist.uid },          
    { pharmacistEmail: pharmacist.email },     
    { pharmacistName: pharmacist.name }        
  ]
}).sort({ timestamp: -1 });


    res.json(logs);
  } catch (err) {
    console.error("❌ Error fetching logs:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------------------------------------------
   ADD ACTIVITY ENTRY
--------------------------------------------------- */
router.post("/log", async (req, res) => {
  try {
    const log = new ActivityLog(req.body);
    await log.save();

    res.json({ success: true, log });
  } catch (err) {
    console.error("❌ Error saving log:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
