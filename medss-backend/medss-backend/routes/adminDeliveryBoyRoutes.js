// routes/adminDeliveryBoyRoutes.js
import express from "express";
import DeliveryBoy from "../models/DeliveryBoy.js";
import ActivityLog from "../models/ActivityLog.js";

const router = express.Router();

/* ---------------------------------------------------
   GET ALL DELIVERY BOYS
--------------------------------------------------- */
router.get("/", async (req, res) => {
  try {
    const boys = await DeliveryBoy.find().sort({ createdAt: -1 });
    res.json(boys);
  } catch (err) {
    console.error("❌ Error fetching delivery boys:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------------------------------------------
   GET DELIVERY BOY LOGS
--------------------------------------------------- */
router.get("/logs/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const logs = await ActivityLog.find({
      $or: [
        { deliveryBoyId: id },       // new logs
        { assignedTo: id }           // fallback logs
      ]
    }).sort({ timestamp: -1 });

    res.json(logs);
  } catch (err) {
    console.error("❌ Error fetching delivery logs:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* ---------------------------------------------------
   ADD DELIVERY ACTIVITY ENTRY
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
