import User from "../models/User.js";
import Staff from "../models/Staff.js";   // ✅ ADD THIS LINE
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";


export const registerUser = async (req, res) => {
  console.log("📥 Incoming register request:", req.body);
  try {
    const { name, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({ name, email, password: hashedPassword });
    const token = jwt.sign({ id: newUser._id, role: newUser.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.json({ message: "Registration successful", token, user: newUser });
  } catch (err) {
    console.error("❌ Registration error:", err.message);
    res.status(500).json({ message: "Error during registration" });
  }
};
export const loginUser = async (req, res) => {
  try {
    console.log("📥 Incoming login request:", req.body);

    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    // 🔥 Check staff first
    let account = await Staff.findOne({ email });

    // Then check normal users
    if (!account) {
      account = await User.findOne({ email });
    }

    if (!account) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, account.password || "");
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    const payload = {
      id: account._id,
      name: account.name,
      email: account.email,
      role: account.role,
      area: account.zone || account.area || null,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    console.log(`✅ Login successful: ${account.email} (${account.role})`);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: payload,
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    return res.status(500).json({ message: "Server error during login" });
  }
};


export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    console.error("❌ Profile error:", err.message);
    res.status(500).json({ message: "Error fetching profile" });
  }
};
