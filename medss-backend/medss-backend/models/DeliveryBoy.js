// models/DeliveryBoy.js
import mongoose from "mongoose";

const deliveryBoySchema = new mongoose.Schema({
  name: String,
  phone: String,
  email: String,
  area: String,
  status: String,
}, { timestamps: true });

export default mongoose.model("DeliveryBoy", deliveryBoySchema);
