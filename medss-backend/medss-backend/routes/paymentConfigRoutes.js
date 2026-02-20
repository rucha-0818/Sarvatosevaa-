import express from "express";
import { getPaymentMethods } from "../controllers/paymentConfigController.js";

const router = express.Router();
router.get("/payment-methods", getPaymentMethods);

export default router;
