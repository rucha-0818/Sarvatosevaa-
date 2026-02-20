import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    slug: { type: String, unique: true, lowercase: true, trim: true },

    category: { type: String, required: true, trim: true },

    description: { type: String },

    imageUrl: { type: String },

    isActive: { type: Boolean, default: true },

    // optional but useful for pharmacy systems
    salt: { type: String },        // e.g. "Glimepiride"
    strength: { type: String },    // e.g. "1 mg"
    form: { type: String },        // e.g. "Tablet"
  },
  { timestamps: true }
);

export default mongoose.model("Product", ProductSchema);
