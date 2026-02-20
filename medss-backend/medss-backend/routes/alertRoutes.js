import express from "express";
import { fetchAlerts } from "../controllers/alertController.js";
import { verifyPharmacistJWT } from "../middleware/authMiddleware.js";

const router = express.Router();

// Pharmacist alerts (low stock, expiry)
router.get("/alerts", verifyPharmacistJWT, fetchAlerts);

export default router;
