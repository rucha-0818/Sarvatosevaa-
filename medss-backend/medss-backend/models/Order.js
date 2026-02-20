// models/Order.js
import mongoose from "mongoose";

/* -----------------------------
   DELIVERY TIMELINE
------------------------------ */
const deliveryTimelineSchema = new mongoose.Schema({
  acceptedAt: Date,
  pickedAt: Date,
  outForDeliveryAt: Date,
  deliveredAt: Date,
  rejectedAt: Date,
});

/* -----------------------------
   ORDER SCHEMA
------------------------------ */
const orderSchema = new mongoose.Schema(
  {
    /* =========================
       USER DETAILS
    ========================== */
    userEmail: { type: String, required: true },
    userName: { type: String, required: true },
    address: { type: String, required: true },
    area: { type: String, required: true },

    /* =========================
       ORDER ITEMS
    ========================== */
    items: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      },
    ],

    /* =========================
       INVOICE & BILLING
    ========================== */
    invoiceNumber: { type: String, unique: true, sparse: true },

    subtotal: { type: Number, required: true },

    deliveryCharge: { type: Number, required: true },

    handlingFee: { type: Number, default: 3 },

    tax: {
      type: Number,
      required: true,
      default: 0, // 🔥 IMPORTANT
    },

    discount: { type: Number, default: 0 },

    totalAmount: { type: Number, required: true },

    paymentMode: {
      type: String,
      enum: ["ONLINE", "COD"],
      default: "COD",
    },

    /* =========================
       ORDER STATUS
    ========================== */
   // Change ONLY these fields in your models/Order.js
status: {
  type: String,
  enum: ["Placed", "Pending", "Accepted", "Rejected", "Completed", "Cancelled"], // Ensure "Pending" matches
  default: "Pending", 
},
// Add this if it's missing to avoid routing errors
zone: { type: String },

    /* =========================
       DELIVERY STATUS
    ========================== */
    deliveryStatus: {
      type: String,
      enum: [
        "UNASSIGNED",
        "ASSIGNED",
        "ACCEPTED",
        "PICKED",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "REJECTED",
      ],
      default: "UNASSIGNED",
    },

    deliveryBoy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliveryBoy",
      default: null,
    },

    deliveryTimeline: {
      type: deliveryTimelineSchema,
      default: {},
    },

    /* =========================
       LIVE LOCATION
    ========================== */
    location: {
      lat: Number,
      lng: Number,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
