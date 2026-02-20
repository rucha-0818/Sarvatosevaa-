import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, required: true },
    methodCode: String,
    gateway: String,
    amount: Number,
    status: {
      type: String,
      enum: ["CREATED", "SUCCESS", "FAILED"],
      default: "CREATED",
    },
    razorpayOrderId: String,
    gatewayPaymentId: String,
    rawResponse: Object,
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);
