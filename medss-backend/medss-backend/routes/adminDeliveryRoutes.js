import express from "express";
import DeliveryBoy from "../models/DeliveryBoy.js";
import ActivityLog from "../models/ActivityLog.js";

const router = express.Router();

/* --------------------------------------------
   GET ALL DELIVERY BOYS
--------------------------------------------- */
router.get("/", async (req, res) => {
  try {
    console.log("🔥 HIT: GET /api/admin/delivery-boys");

    const deliveryBoys = await DeliveryBoy.find().sort({ createdAt: -1 });

    res.json(deliveryBoys);
  } catch (err) {
    console.error("❌ Error fetching delivery boys:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* --------------------------------------------
   GET LOGS FOR ONE DELIVERY BOY
--------------------------------------------- */
router.get("/logs/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🔥 HIT: GET /api/admin/delivery-boys/logs/${id}`);

    const boy = await DeliveryBoy.findById(id);

    if (!boy) {
      console.log("⚠️ Delivery boy not found:", id);
      return res.json([]);
    }

    // Find logs for delivery boy
    const logs = await ActivityLog.find({
      deliveryBoyId: id   // this matches how you save logs
    }).sort({ timestamp: -1 });

    res.json(logs);
  } catch (err) {
    console.error("❌ Error fetching delivery logs:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
