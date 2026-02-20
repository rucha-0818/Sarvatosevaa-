import express from "express";
import axios from "axios";
import Order from "../models/Order.js";

const router = express.Router();

// =============================
// GET ORDER DETAILS (for Live Tracking)
// =============================
router.get("/order/:orderId", async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate("deliveryBoy");

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json({ order });
  } catch (err) {
    console.error("Order fetch error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// =============================
// NOTHING ELSE BELONGS HERE
// (Delivery actions are in deliveryBoyRoutes)
// =============================

export default router;
