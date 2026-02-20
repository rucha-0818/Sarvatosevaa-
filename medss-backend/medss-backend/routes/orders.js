// routes/orders.js (Pharmacist dashboard)
import express from "express";
import { verifyJWT, verifyRole } from "../middleware/authMiddleware.js";
import { getOrdersByArea, updateOrderStatus } from "../controllers/ordersController.js";

const router = express.Router();

// Only pharmacists can view/update orders
router.use(verifyJWT, verifyRole("pharmacist"));

router.get("/", getOrdersByArea);
router.put("/:id", updateOrderStatus);

export default router;
