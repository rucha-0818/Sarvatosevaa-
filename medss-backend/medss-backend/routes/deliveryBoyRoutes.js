import express from "express";
import {
  getAssignedOrders,
  acceptOrder,
  rejectOrder,
  pickedOrder,
  outForDelivery,
  deliveredOrder,
  tempLogin,
  startWorkSession,
  endWorkSession,
  getRealHoursWorked,
  getDeliveryHistory
} from "../controllers/deliveryBoyController.js";

import { deliveryBoyAuth } from "../middleware/deliveryBoyAuth.js";

const router = express.Router();

/* ----------------------------------------------------------
   TEMP LOGIN (NO OTP)
----------------------------------------------------------- */
router.post("/temp-login", tempLogin);

/* ----------------------------------------------------------
   WORK SESSION (REAL HOURS)
----------------------------------------------------------- */
// Call this AFTER successful login
router.post("/start-session", deliveryBoyAuth, startWorkSession);

// Call this BEFORE logout
router.post("/end-session", deliveryBoyAuth, endWorkSession);

// REAL HOURS WORKED (ONLY SOURCE)
router.get("/hours-worked", deliveryBoyAuth, getRealHoursWorked);

/* ----------------------------------------------------------
   PROFILE
----------------------------------------------------------- */
router.get("/profile", deliveryBoyAuth, (req, res) => {
  res.json({ success: true, deliveryBoy: req.deliveryBoy });
});

/* ----------------------------------------------------------
   ORDERS
----------------------------------------------------------- */
router.get("/orders", deliveryBoyAuth, getAssignedOrders);

router.post("/order/accept", deliveryBoyAuth, acceptOrder);
router.post("/order/reject", deliveryBoyAuth, rejectOrder);
router.post("/order/picked", deliveryBoyAuth, pickedOrder);
router.post("/order/out", deliveryBoyAuth, outForDelivery);
router.post("/order/delivered", deliveryBoyAuth, deliveredOrder);

/* ----------------------------------------------------------
   ORDER HISTORY
----------------------------------------------------------- */
router.get("/history", deliveryBoyAuth, getDeliveryHistory);

export default router;
