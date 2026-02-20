import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";   // 🔴 change here
import { connectDB } from "../config/db.js";

const run = async () => {
  try {
    await connectDB();

    const email = "deepanjali@gmail.com";
    const newPassword = "123456";

    const hash = await bcrypt.hash(newPassword, 10);

    const result = await User.updateOne(   // 🔴 change here
      { email },
      { $set: { password: hash } }
    );

    if (result.matchedCount === 0) {
      console.log("❌ User not found");
    } else {
      console.log("✅ User password reset to:", newPassword);
    }

    process.exit();
  } catch (err) {
    console.error("Error resetting password:", err);
    process.exit(1);
  }
};

run();
