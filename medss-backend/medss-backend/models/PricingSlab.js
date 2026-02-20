// models/PricingSlab.js
import mongoose from "mongoose";

const pricingSlabSchema = new mongoose.Schema({
  min: Number,
  max: Number,
  deliveryCharge: Number,
  label: String, // "Low cart value", "Standard delivery", etc.
});

export default mongoose.model("PricingSlab", pricingSlabSchema);
