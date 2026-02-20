import express from "express";
import Order from "../models/Order.js";
import Prescription from "../models/Prescription.js";
import { verifyPharmacistJWT } from "../middleware/authMiddleware.js";

const router = express.Router();

/* ZONE NORMALIZER */
const normalizeZone = (val) =>
  typeof val === "string" ? val.trim().toUpperCase() : null;

router.get(
  "/orders",
  ...verifyPharmacistJWT,
  async (req, res) => {
    try {
      const pharmacistId = req.user._id;
      const pharmacistZone = req.user.zone || req.user.area;

      if (!pharmacistZone) {
        return res
          .status(400)
          .json({ message: "Pharmacist zone/area not identified" });
      }

      const cleanZone = normalizeZone(pharmacistZone);

      const availableOrders = await Order.find({
        zone: cleanZone,
        status: { $in: ["Placed", "Pending"] },
        pharmacistId: { $exists: false },
      }).sort({ createdAt: -1 });

      const activeOrders = await Order.find({
        pharmacistId: pharmacistId,
        status: { $in: ["Accepted", "Processing"] },
      }).sort({ createdAt: -1 });

      const orderHistory = await Order.find({
        pharmacistId: pharmacistId,
        status: { $in: ["Completed", "Cancelled", "Rejected"] },
      }).sort({ createdAt: -1 });

      const prescriptions = await Prescription.find({
        $or: [{ pharmacistId }, { zone: cleanZone }, { area: cleanZone }],
      }).sort({ uploadedAt: -1 });

      res.json({
        availableOrders,
        activeOrders,
        orderHistory,
        prescriptions,
        currentZone: cleanZone,
      });
    } catch (error) {
      console.error("❌ Pharma Fetch Error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  }
);

router.put(
  "/orders/:id",
  ...verifyPharmacistJWT,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const pharmacistId = req.user._id;
      const pharmacistZone = normalizeZone(req.user.zone || req.user.area);

      if (!pharmacistZone) {
        return res
          .status(400)
          .json({ message: "Pharmacist zone/area not identified" });
      }

      const allowed = ["Accepted", "Rejected"];
      if (!allowed.includes(status)) {
        return res.status(400).json({ message: "Invalid order status" });
      }

        // Find the order by ID first, then verify zone more robustly
        const order = await Order.findById(id);

        if (!order) {
          return res.status(404).json({ message: "Order not found" });
        }

        const orderZone = normalizeZone(order.zone || order.area || "");

        // If pharmacist's zone doesn't match the order's zone, block the update
        if (orderZone !== pharmacistZone) {
          return res
            .status(403)
            .json({ message: "Order not within your pharmacist zone" });
        }

        // Apply updates and save to preserve schema hooks
        order.status = status;
        order.pharmacistId = pharmacistId;
        await order.save();

        res.json(order);
    } catch (error) {
      console.error("❌ Pharma Update Error:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  }
);

export default router;
