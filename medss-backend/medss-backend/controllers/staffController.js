import Staff from "../models/Staff.js";
import jwt from "jsonwebtoken";

export const loginStaff = async (req, res) => {
  console.log("🔥 REAL STAFF LOGIN CONTROLLER RUNNING 🔥");

  const { email, role } = req.body;

  if (!email || !role) {
    return res.status(400).json({ message: "Email and role are required" });
  }

  const staff = await Staff.findOne({
    email: email.toLowerCase().trim(),
    role,
  });

  if (!staff) {
    return res.status(401).json({
      message: "Staff not registered. Contact admin.",
    });
  }

  if (!staff.zone || staff.zone.trim() === "") {
    return res.status(400).json({
      message: "Staff zone not configured. Contact admin.",
    });
  }

  const token = jwt.sign(
    { id: staff._id, role: staff.role, zone: staff.zone },
    process.env.JWT_SECRET,
    { expiresIn: "150d" }
  );

  return res.json({
    token,
    role: staff.role,
    zone: staff.zone,
    email: staff.email,
    name: staff.name,
  });
};
