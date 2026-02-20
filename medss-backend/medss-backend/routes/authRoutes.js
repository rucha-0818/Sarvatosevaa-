import express from "express";
import { registerUser, loginUser, getProfile } from "../controllers/authController.js";
import { verifyJWT } from "../middleware/authMiddleware.js";

const router = express.Router();

// User Registration
router.post("/register", registerUser);

// User Login
router.post("/login", loginUser);

// User Profile
router.get("/profile", verifyJWT, getProfile);

export default router;

