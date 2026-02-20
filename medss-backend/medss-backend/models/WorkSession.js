import mongoose from "mongoose";

const workSessionSchema = new mongoose.Schema({
  deliveryBoy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "DeliveryBoy",
    required: true,
  },
  startTime: {
    type: Date,
    required: true,
  },
  endTime: {
    type: Date,
    default: null,
  },
});

export default mongoose.model("WorkSession", workSessionSchema);
