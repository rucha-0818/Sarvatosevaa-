// routes/walletRoutes.js
import express from "express";
import {
  getMyWallet,
  withdrawRequest,
  adminCredit,
  orderDelivered,
  approveWithdraw,
  rejectWithdraw
} from "../controllers/walletController.js";

import { deliveryBoyAuth } from "../middleware/deliveryBoyAuth.js";

const router = express.Router();

/* -------------------------
   DELIVERY BOY ROUTES
-------------------------- */

// GET wallet + transactions
router.get("/me", deliveryBoyAuth, getMyWallet);

// Request withdraw
router.post("/withdraw", deliveryBoyAuth, withdrawRequest);

// Automatically credit wallet after order delivered
router.post("/order-delivered", deliveryBoyAuth, orderDelivered);


/* -------------------------
   ADMIN ROUTES
-------------------------- */

// Manually credit wallet
router.post("/credit", adminCredit);

// Approve withdraw
router.post("/withdraw/:txId/approve", approveWithdraw);

// Reject withdraw + refund
router.post("/withdraw/:txId/reject", rejectWithdraw);

export default router;
