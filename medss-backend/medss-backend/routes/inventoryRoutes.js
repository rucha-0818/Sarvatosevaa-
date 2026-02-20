import express from "express";
import {
  getMyInventory,
  addStock,
  updateStock,
} from "../controllers/inventoryController.js";

import { verifyJWT, verifyRole } from "../middleware/authMiddleware.js";

const router = express.Router();

// Only pharmacists can access inventory
router.use(verifyJWT, verifyRole("pharmacist"));

router.get("/my", getMyInventory);
router.post("/", addStock);
router.put("/:id", updateStock);

export default router;
