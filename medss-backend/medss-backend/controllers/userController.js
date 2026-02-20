import admin from "../config/firebaseAdmin.js";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

export const loginUser = async (req, res) => {
  try {
    const { idToken } = req.body;
    const decoded = await admin.auth().verifyIdToken(idToken);

    const { uid, email, phone_number, name } = decoded;

    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      user = await User.create({ firebaseUid: uid, name: name || "", email: email || "", phone: phone_number || "" });
    }

    const jwtToken = jwt.sign({ uid: user.firebaseUid, role: "user" }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({ message: "User login successful", jwtToken });
  } catch (err) {
    console.error("Error verifying user token:", err);
    res.status(401).json({ error: "Invalid user token" });
  }
};
