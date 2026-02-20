import express from "express";
import {
  createPaymentOrder,
  verifyPayment,
  createCODPayment,
} from "../controllers/paymentController.js";

const router = express.Router();

router.get("/key", (req, res) => {
  res.json({ keyId: process.env.RAZORPAY_KEY_ID || "" });
});

/* GET payment methods for frontend */
router.get("/", (req, res) => {
  res.json([
    { code: "COD", displayName: "Cash on Delivery" },
    { code: "ONLINE", displayName: "Online Payment" }
  ]);
});


/* Payment processing */
router.post("/create-order", createPaymentOrder);
router.post("/verify", verifyPayment);
router.post("/cod", createCODPayment);

export default router;
