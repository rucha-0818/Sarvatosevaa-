import mongoose from "mongoose";

const WalletTransactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true
    },
    type: {
      type: String,
      enum: ["CREDIT", "DEBIT", "WITHDRAW"],
      required: true
    },
    amount: { type: Number, required: true },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order"
    },
    note: { type: String },
    status: {
      type: String,
      enum: ["PENDING", "COMPLETED"],
      default: "COMPLETED"
    }
  },
  { timestamps: true }
);

const WalletTransaction = mongoose.model(
  "WalletTransaction",
  WalletTransactionSchema
);

export default WalletTransaction;
