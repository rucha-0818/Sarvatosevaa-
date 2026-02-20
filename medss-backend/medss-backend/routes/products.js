import express from "express";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productsController.js";
import { verifyPharmacistJWT } from "../middleware/authMiddleware.js";

const router = express.Router();

// 🧑‍⚕️ Pharmacist (authenticated)
router.get("/", verifyPharmacistJWT, getProducts); // area-wise view
router.post("/", verifyPharmacistJWT, createProduct);
router.put("/:id", verifyPharmacistJWT, updateProduct);
router.delete("/:id", verifyPharmacistJWT, deleteProduct);

// 👩‍💻 User (public)
router.get("/public", getProducts); // see all medicines

export default router;
