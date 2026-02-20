import express from "express";
import DeliveryLocation from "../models/DeliveryLocation.js";

const router = express.Router();

// Save live location
router.post("/update-location", async (req, res) => {
  try {
    const { deliveryBoyId, lat, lng } = req.body;

    if (!deliveryBoyId) return res.status(400).json({ error: "Missing deliveryBoyId" });

    const location = await DeliveryLocation.findOneAndUpdate(
      { deliveryBoy: deliveryBoyId },
      { lat, lng, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    res.json({ success: true, location });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get location of a delivery boy
router.get("/:deliveryBoyId", async (req, res) => {
  try {
    const location = await DeliveryLocation.findOne({ deliveryBoy: req.params.deliveryBoyId });
    res.json(location);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
