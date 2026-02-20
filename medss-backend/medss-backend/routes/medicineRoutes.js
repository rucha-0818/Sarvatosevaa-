import express from "express";
import {
  searchInventory,
  getMedicinesForUser,
} from "../controllers/medicineController.js";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { resolveDeliveryZoneByPoint } from "../utils/resolveDeliveryZone.js";

const router = express.Router();

// 🏠 Dashboard medicines
router.get("/", verifyJWT, getMedicinesForUser);

// 🔍 Search medicines
router.get("/inventory/search", searchInventory);

// 🐛 DEBUG: Check zone resolution
router.get("/debug/zone", async (req, res) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ message: "lat and lng required" });
    }
    const zone = await resolveDeliveryZoneByPoint({
      lat: Number(lat),
      lng: Number(lng),
    });
    res.json({
      coordinates: { lat: Number(lat), lng: Number(lng) },
      resolvedZone: zone
        ? {
            zone: zone.zone,
            pharmacistId: zone.pharmacistId,
            priority: zone.priority,
          }
        : null,
      message: zone ? "✅ Zone found" : "❌ No zone found for these coordinates",
    });
  } catch (err) {
    console.error("Debug zone error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
