// models/AreaZone.js
import mongoose from "mongoose";

const areaZoneSchema = new mongoose.Schema(
  {
    area: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    zone: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    pharmacistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacist",
      required: true,
    },

    // ⭐ DELIVERY BOUNDARY (CORE FIX)
    location: {
      type: {
        type: String,
        enum: ["Polygon"],
        required: true,
      },
      coordinates: {
        type: [[[Number]]], // GeoJSON Polygon
        required: true,
      },
    },
  },
  { timestamps: true }
);

// 🔑 GEO INDEX (MANDATORY)
areaZoneSchema.index({ location: "2dsphere" });

export default mongoose.model("AreaZone", areaZoneSchema, "AreaZone");
