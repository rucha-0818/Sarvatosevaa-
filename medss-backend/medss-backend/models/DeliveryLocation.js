import mongoose from "mongoose";

const deliveryLocationSchema = new mongoose.Schema({
  deliveryBoy: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryBoy", required: true },
  lat: Number,
  lng: Number,
  updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model("DeliveryLocation", deliveryLocationSchema);
