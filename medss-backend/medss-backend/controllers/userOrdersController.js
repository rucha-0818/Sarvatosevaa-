import Order from "../models/Order.js";
import { io } from "../server.js";
import { resolveDeliveryZoneByPoint } from "../utils/resolveDeliveryZone.js";

/**
 * CREATE USER ORDER
 */
/**
 * CREATE USER ORDER
 */
export const createUserOrder = async (req, res) => {
  try {
    console.log("📦 PAYLOAD RECEIVED:", req.body);

    const { items, address, billing, paymentMode } = req.body;

    /* ---------------- VALIDATION ---------------- */
    if (!address?.lat || !address?.lng || !address?.fullAddress) {
      return res.status(400).json({
        message: "Complete delivery address required",
      });
    }

    const lat = Number(address.lat);
    const lng = Number(address.lng);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({
        message: "Invalid coordinates",
      });
    }

    /* ---------------- ZONE RESOLUTION ---------------- */
    const zoneDoc = await resolveDeliveryZoneByPoint({
      lat,
      lng,
    });

    if (!zoneDoc) {
      return res.status(400).json({
        message: "Service unavailable in this area",
      });
    }

  /* ---------------- BILLING NORMALIZATION ---------------- */
const subtotal = Number(billing?.subtotal);
let deliveryCharge = Number(billing?.deliveryCharge);
const tax = Number(billing?.tax || 0);

if ([subtotal, deliveryCharge].some(isNaN)) {
  return res.status(400).json({
    message: "Invalid billing data",
  });
}

// 🔹 Check if this is the user’s first order
const userEmail = req.user?.email || req.body.userEmail;

const previousOrdersCount = await Order.countDocuments({
  userEmail,
});

// 🔹 First order → free delivery
if (previousOrdersCount === 0) {
  deliveryCharge = 0;
}

const totalAmount = subtotal + deliveryCharge + tax;


    /* ---------------- CREATE ORDER ---------------- */
    const newOrder = new Order({
      userEmail: req.user?.email || req.body.userEmail || "guest@medss.com",
      userName: req.user?.name || req.body.userName || "Customer",

      address: address.fullAddress,   // ✅ MUST be string
      area: zoneDoc.zone,             // ✅ required field

      items: items || [],

      subtotal,
      deliveryCharge,
      tax,
      totalAmount,

      paymentMode:
        paymentMode === "Cash on Delivery" ||
        req.body.paymentMode === "COD"
          ? "COD"
          : "ONLINE",

      status: "Pending",
      zone: zoneDoc.zone.toUpperCase(),

      location: { lat, lng },         // optional, matches schema
    });

    await newOrder.save();

    console.log("✅ Order Saved:", newOrder._id);

    return res.status(201).json({
      success: true,
      order: newOrder,
    });
  } catch (err) {
    console.error("❌ Order Creation Error:", err.message);
    return res.status(500).json({
      message: err.message,
    });
  }
};
