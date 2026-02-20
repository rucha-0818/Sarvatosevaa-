import mongoose from "mongoose";

const deliveryZoneSchema = new mongoose.Schema(
  {
    pharmacistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacist",
      required: true,
      unique: true, // 1 pharmacist = 1 zone
    },

    zone: {
      type: String,
      required: true, // e.g. PRATIBHA_NAGAR
    },

    // Higher priority wins when polygons overlap
    priority: {
      type: Number,
      default: 0,
    },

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

/* 🔥 Geo index (CRITICAL) */
deliveryZoneSchema.index({ location: "2dsphere" });

const DeliveryZone = mongoose.model("DeliveryZone", deliveryZoneSchema);
export default DeliveryZone;
