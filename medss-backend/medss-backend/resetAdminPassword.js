// resetAdminPassword.js
import Admin from "./models/Admin.js";
import bcrypt from "bcryptjs";

const reset = async () => {
  const admin = await Admin.findOne({ email: "ruchachavan08@gmail.com" });
  const hashed = await bcrypt.hash("admin123", 10);
  admin.password = hashed;
  await admin.save();
  console.log("✅ Password reset successfully");
};
reset();
