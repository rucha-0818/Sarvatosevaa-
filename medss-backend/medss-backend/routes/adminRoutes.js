import express from "express";
import {
  adminLogin,
  getActivityLogs,
  getAdminOrders
} from "../controllers/adminController.js";
import { verifyAdminJWT } from "../middleware/authMiddleware.js";
import DeliveryBoy from "../models/DeliveryBoy.js";
import ActivityLog from "../models/ActivityLog.js";

const router = express.Router();

/* -------------------- ADMIN LOGIN -------------------- */
router.post("/login", adminLogin);

/* -------------------- ACTIVITY LOGS -------------------- */
router.get("/logs", verifyAdminJWT, getActivityLogs);

/* -------------------- ALL ORDERS -------------------- */
router.get("/orders", verifyAdminJWT, getAdminOrders);

/* -------------------- DELIVERY BOYS -------------------- */
router.get("/delivery-boys", verifyAdminJWT, async (req, res) => {
  try {
    const boys = await DeliveryBoy.find().sort({ createdAt: -1 });
    res.json(boys);
  } catch (err) {
    console.error("Fetch delivery boys error:", err);
    res.status(500).json([]);
  }
});

/* -------------------- DELIVERY BOY LOGS -------------------- */
router.get("/delivery-boys/logs/:id", verifyAdminJWT, async (req, res) => {
  try {
    const logs = await ActivityLog.find({
      deliveryBoyId: req.params.id,
    }).sort({ timestamp: -1 });

    res.json(logs);
  } catch (err) {
    console.error("Fetch delivery logs error:", err);
    res.status(500).json([]);
  }
});

export default router;
