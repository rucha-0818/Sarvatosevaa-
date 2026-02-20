import DeliveryBoy from "../models/DeliveryBoy.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

export const deliveryBoyAuth = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = auth.split(" ")[1];

    /* ---------------- DUMMY TOKEN (DEV ONLY) ---------------- */
    if (token === "dummy-token-123") {
      req.deliveryBoy = {
        _id: null,
        name: "Temp Delivery Boy",
        phone: "9999999999",
        area: "general",
      };
      return next();
    }

    /* ---------------- TEMP LOGIN TOKEN ---------------- */
    if (token.startsWith("temp-")) {
      const id = token.replace("temp-", "").trim();

      // 🔴 CRITICAL FIX
      if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return res.status(401).json({
          message: "Invalid or missing delivery token",
        });
      }

      const deliveryBoy = await DeliveryBoy.findById(id);
      if (!deliveryBoy) {
        return res.status(404).json({ message: "Delivery boy not found" });
      }

      req.deliveryBoy = deliveryBoy;
      return next();
    }

    /* ---------------- REAL JWT (FUTURE OTP) ---------------- */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    const deliveryBoy = await DeliveryBoy.findById(decoded.id);
    if (!deliveryBoy) {
      return res.status(404).json({ message: "Delivery boy not found" });
    }

    req.deliveryBoy = deliveryBoy;
    next();

  } catch (err) {
    console.error("deliveryBoyAuth ERROR:", err);
    return res.status(500).json({ message: "Delivery authentication failed" });
  }
};
