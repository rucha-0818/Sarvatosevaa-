import mongoose from "mongoose";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const hashed = await bcrypt.hash("123456", 10);

    const result = await User.updateOne(
      { email: "priyankautture@gmail.com" },
      { $set: { password: hashed, role: "pharmacist", zone: "GENERAL" } }
    );

    console.log("Update result:", result);
    console.log("Password reset to: 123456");
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
