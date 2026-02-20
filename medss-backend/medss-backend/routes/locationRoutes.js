import express from "express";
import { resolveZone } from "../controllers/locationController.js";

const router = express.Router();

/**
 * Resolve user location (lat/lng) → delivery zone
 * PUBLIC ENDPOINT (no auth)
 */
router.post("/resolve-zone", resolveZone);

export default router;
