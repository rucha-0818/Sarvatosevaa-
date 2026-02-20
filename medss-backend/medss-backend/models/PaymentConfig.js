import mongoose from "mongoose";

const paymentConfigSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true, // gpay, phonepe, cod
      required: true,
    },

    method: {
      type: String,
      enum: ["UPI", "COD"],
      required: true,
    },

    displayName: String,      // "Google Pay"
    icon: String,             // "/icons/gpay.png"
    enabled: {
      type: Boolean,
      default: true,
    },

    upiApp: {
      type: String,           // google_pay | phonepe | null
      default: null,
    },

    sortOrder: {
      type: Number,
      default: 1,
    },

    minOrderAmount: {
      type: Number,
      default: 0,
    },

    maxOrderAmount: {
      type: Number,
      default: null,
    },

    extraFee: {
      type: Number,
      default: 0, // COD fee, etc.
    },
  },
  { timestamps: true }
);

export default mongoose.model("PaymentConfig", paymentConfigSchema);
