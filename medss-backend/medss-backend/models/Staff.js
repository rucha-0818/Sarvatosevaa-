import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
  {
    uid: { type: String, unique: true, sparse: true },
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["admin", "pharmacist", "delivery"],
      required: true,
    },

    // SINGLE SOURCE OF TRUTH
    zone: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Staff", staffSchema);
