import admin from "../config/firebaseAdmin.js";
import DeliveryBoy from "../models/DeliveryBoy.js";
import jwt from "jsonwebtoken";

// EXISTING OTP HANDLERS (unchanged)
export const sendOTP = (req, res) => {
  res.json({
    success: true,
    message: "OTP will be sent from frontend Firebase.",
  });
};

export const verifyOTP = async (req, res) => {
  try {
    const { idToken, name, area } = req.body;

    if (!idToken)
      return res.status(400).json({ message: "ID Token missing" });

    const decoded = await admin.auth().verifyIdToken(idToken);
    const phone = decoded.phone_number;

    let deliveryBoy = await DeliveryBoy.findOne({ phone });

    if (!deliveryBoy) {
      deliveryBoy = await DeliveryBoy.create({ name, phone, area });
    }

    const token = jwt.sign(
      { id: deliveryBoy._id, role: "delivery", area: deliveryBoy.area },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "OTP verified successfully",
      token,
      deliveryBoy,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ⭐ TEMPORARY LOGIN (NO OTP, but REAL JWT)
export const tempLogin = async (req, res) => {
  try {
    const { name, phone, area } = req.body;

    if (!phone)
      return res.status(400).json({ message: "Phone is required" });

    let deliveryBoy = await DeliveryBoy.findOne({ phone });

    // Create new delivery boy if not found
    if (!deliveryBoy) {
      if (!name || !area) {
        return res.status(400).json({
          message: "Name and area required for first-time login"
        });
      }

      deliveryBoy = await DeliveryBoy.create({ name, phone, area });
    }

    // Create REAL JWT
    const token = jwt.sign(
      { id: deliveryBoy._id, role: "delivery", area: deliveryBoy.area },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "Temporary login successful",
      token,
      deliveryBoy,
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
