import express from "express";
import { loginStaff } from "../controllers/staffController.js";

const router = express.Router();

// ✅ SINGLE SOURCE OF TRUTH
router.post("/login", loginStaff);

export default router;
