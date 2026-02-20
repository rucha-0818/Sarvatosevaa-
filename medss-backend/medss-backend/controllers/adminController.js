import jwt from "jsonwebtoken";
import ActivityLog from "../models/ActivityLog.js";
import Order from "../models/Order.js";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "ruchachavan08@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123"; // demo only

/* ===================== ADMIN LOGIN ===================== */
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const token = jwt.sign(
      { role: "admin", email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ token });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ message: "Server error during admin login" });
  }
};

/* ===================== ACTIVITY LOGS ===================== */
export const getActivityLogs = async (req, res) => {
  try {
    const { area } = req.query;
    const filter = area ? { area } : {};

    const logs = await ActivityLog.find(filter)
      .sort({ timestamp: -1 });

    res.json(logs);
  } catch (err) {
    console.error("Error fetching activity logs:", err);
    res.status(500).json({ message: "Failed to fetch activity logs" });
  }
};

/* ===================== ADMIN ORDERS ===================== */
export const getAdminOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("deliveryBoy", "name phone")
      .sort({ createdAt: -1 })
      .select(
        "userName items totalAmount status deliveryStatus deliveryBoy createdAt"
      );

    res.json({ orders });
  } catch (err) {
    console.error("❌ Admin orders fetch error:", err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};
