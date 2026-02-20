import mongoose from "mongoose";

const areaSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true,
    },
  },
});

areaSchema.index({ location: "2dsphere" });

export default mongoose.model("Area", areaSchema);
