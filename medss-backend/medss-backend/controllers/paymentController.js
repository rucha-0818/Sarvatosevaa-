import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order.js";

let razorpay;

/* Initialize lazily AFTER env is loaded */
const getRazorpayInstance = () => {
  if (!razorpay) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error("Razorpay keys missing in backend .env");
    }

    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpay;
};

/* ================================
   CREATE RAZORPAY ORDER
================================ */
export const createPaymentOrder = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount) {
      return res.status(400).json({ message: "Amount is required" });
    }

    const rp = getRazorpayInstance();

    const order = await rp.orders.create({
      amount: Math.round(amount * 100), // ₹ → paise
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    });

    res.json(order);
  } catch (err) {
    console.error("❌ Razorpay order error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

/* ================================
   VERIFY PAYMENT (SECURE VERSION)
================================ */
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Verification error:", err);
    res.status(500).json({ message: "Payment verification failed" });
  }
};

/* ================================
   CASH ON DELIVERY
================================ */
export const createCODPayment = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ message: "Order ID required" });
    }

    await Order.findByIdAndUpdate(orderId, { paymentMode: "COD" });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "COD failed" });
  }
};
