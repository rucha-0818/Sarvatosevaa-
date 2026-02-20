import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema({
  // Pharmacist fields
  pharmacistId: String,
  pharmacistEmail: {
    type: String,
    trim: true,
    lowercase: true,
    default: "unknown@medss.com",
  },
  pharmacistName: {
    type: String,
    trim: true,
    default: "Unknown Pharmacist",
  },

  // Delivery Boy fields
  deliveryBoyId: String,
  deliveryBoyName: String,

  // Common fields
  area: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },

  action: {
    type: String,
    required: true,
  },

  details: {
    type: String,
    trim: true,
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model("ActivityLog", activityLogSchema);
