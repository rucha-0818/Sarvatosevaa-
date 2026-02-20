import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      default: "user",
      enum: ["user", "admin", "pharmacist", "delivery"],
    },
    contact: { type: String, default: "" },
    phone: { type: String, default: "" },
    address: { type: String },
    area: { type: String, default: "general" }, // ✅ Added field
  },
  { timestamps: true }
);

// ✅ Correct ES Module export
const User = mongoose.model("User", userSchema);
export default User;
