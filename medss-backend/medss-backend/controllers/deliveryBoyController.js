import Order from "../models/Order.js";
import DeliveryBoy from "../models/DeliveryBoy.js";
import ActivityLog from "../models/ActivityLog.js";
import WorkSession from "../models/WorkSession.js";

import { io } from "../server.js";

const toZoneKey = (val) =>
  typeof val === "string"
    ? val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "")
    : null;

const areaTokensRegex = (val) => {
  if (typeof val !== "string") return null;
  const tokens = val.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.length) return null;
  return new RegExp(`^${tokens.join("[\\s._-]*")}$`, "i");
};

/* ==========================================================
   WORK SESSION (REAL HOURS)
========================================================== */

// START WORK (call on login)
export const startWorkSession = async (req, res) => {
  await WorkSession.create({
    deliveryBoy: req.deliveryBoy._id,
    startTime: new Date(),
  });

  res.json({ success: true });
};

// END WORK (call on logout)
export const endWorkSession = async (req, res) => {
  const session = await WorkSession.findOne({
    deliveryBoy: req.deliveryBoy._id,
    endTime: null,
  });

  if (session) {
    session.endTime = new Date();
    await session.save();
  }

  res.json({ success: true });
};

// GET REAL HOURS WORKED (ONLY SOURCE OF TRUTH)
export const getRealHoursWorked = async (req, res) => {
  const sessions = await WorkSession.find({
    deliveryBoy: req.deliveryBoy._id,
    endTime: { $ne: null },
  });

  let totalMs = 0;

  sessions.forEach((s) => {
    totalMs += new Date(s.endTime) - new Date(s.startTime);
  });

  const hoursWorked = (totalMs / (1000 * 60 * 60)).toFixed(2);

  res.json({ hoursWorked });
};

/* ==========================================================
   LOG HELPER
========================================================== */
const logDeliveryActivity = async (deliveryBoy, action, details, area) => {
  try {
    await ActivityLog.create({
      deliveryBoyId: deliveryBoy._id,
      deliveryBoyName: deliveryBoy.name,
      action,
      details,
      area,
    });
  } catch (err) {
    console.error("❌ Log Save Error:", err);
  }
};

/* ==========================================================
   GET ASSIGNED ORDERS
========================================================== */
export const getAssignedOrders = async (req, res) => {
  try {
    const area = req.deliveryBoy?.area;
    if (!area) {
      return res.status(400).json({ message: "Delivery area not configured" });
    }

    const areaRegex = areaTokensRegex(area);
    if (!areaRegex) {
      return res.status(400).json({ message: "Invalid delivery area" });
    }

    const orders = await Order.find({
      $or: [{ area: areaRegex }, { zone: areaRegex }],
      deliveryStatus: {
        $in: ["UNASSIGNED", "ASSIGNED", "ACCEPTED", "PICKED", "OUT_FOR_DELIVERY"],
      },
      status: { $nin: ["Completed", "Cancelled", "Rejected"] },
    }).sort({ createdAt: -1 });

    res.json({ orders });
  } catch (err) {
    console.error("getAssignedOrders error:", err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

/* ==========================================================
   DELIVERY LIFECYCLE
========================================================== */

export const acceptOrder = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });

  order.deliveryBoy = req.deliveryBoy._id;
  order.deliveryStatus = "ACCEPTED";
  order.deliveryTimeline.acceptedAt = new Date();
  await order.save();

  await logDeliveryActivity(
    req.deliveryBoy,
    "ORDER_ACCEPTED",
    `Accepted Order ${order._id}`,
    order.area
  );

  const deliveryRoom = `delivery:${toZoneKey(order.zone || order.area)}`;
  io.to(deliveryRoom).emit("updateOrder", order);
  res.json({ message: "Order accepted", order });
};

export const rejectOrder = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });

  order.deliveryStatus = "REJECTED";
  order.deliveryTimeline.rejectedAt = new Date();
  order.deliveryBoy = null;
  await order.save();

  await logDeliveryActivity(
    req.deliveryBoy,
    "ORDER_REJECTED",
    `Rejected Order ${order._id}`,
    order.area
  );

  const deliveryRoom = `delivery:${toZoneKey(order.zone || order.area)}`;
  io.to(deliveryRoom).emit("updateOrder", order);
  res.json({ message: "Order rejected", order });
};

export const pickedOrder = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });

  order.deliveryStatus = "PICKED";
  order.deliveryTimeline.pickedAt = new Date();
  await order.save();

  const deliveryRoom = `delivery:${toZoneKey(order.zone || order.area)}`;
  io.to(deliveryRoom).emit("updateOrder", order);
  res.json({ message: "Order picked", order });
};

export const outForDelivery = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });

  order.deliveryStatus = "OUT_FOR_DELIVERY";
  order.deliveryTimeline.outForDeliveryAt = new Date();
  await order.save();

  const deliveryRoom = `delivery:${toZoneKey(order.zone || order.area)}`;
  io.to(deliveryRoom).emit("updateOrder", order);
  res.json({ message: "Out for delivery", order });
};

export const deliveredOrder = async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) return res.status(404).json({ message: "Order not found" });

  order.deliveryStatus = "DELIVERED";
  order.status = "Completed";
  order.deliveryTimeline.deliveredAt = new Date();
  await order.save();

  await logDeliveryActivity(
    req.deliveryBoy,
    "ORDER_DELIVERED",
    `Delivered Order ${order._id}`,
    order.area
  );

  const deliveryRoom = `delivery:${toZoneKey(order.zone || order.area)}`;
  io.to(deliveryRoom).emit("updateOrder", order);
  res.json({ message: "Order delivered", order });
};

/* ==========================================================
   DELIVERY HISTORY
========================================================== */
export const getDeliveryHistory = async (req, res) => {
  const history = await Order.find({
    deliveryBoy: req.deliveryBoy._id,
    deliveryStatus: { $in: ["DELIVERED", "REJECTED"] },
  })
    .sort({ "deliveryTimeline.deliveredAt": -1 })
    .select("userName items totalAmount deliveryStatus createdAt deliveryTimeline");

  res.json({ history });
};
export const tempLogin = async (req, res) => {
  const { phone } = req.body;

  const deliveryBoy = await DeliveryBoy.findOne({ phone });
  if (!deliveryBoy) {
    return res.status(404).json({ message: "Delivery boy not found" });
  }

  const token = "temp-" + deliveryBoy._id;

  res.json({
    success: true,
    token,
    deliveryBoy: {
      _id: deliveryBoy._id,
      name: deliveryBoy.name,
      phone: deliveryBoy.phone,
      area: deliveryBoy.area,
    },
  });
};
