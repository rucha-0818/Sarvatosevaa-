import mongoose from "mongoose";

const adBannerSchema = new mongoose.Schema(
  {
    tag: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    ctaText: { type: String, trim: true, default: "" },
    ctaLink: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    priority: { type: Number, default: 0 },
  },
  { timestamps: true }
);

adBannerSchema.index({ isActive: 1, startsAt: 1, endsAt: 1, priority: -1 });

export default mongoose.model("AdBanner", adBannerSchema);
