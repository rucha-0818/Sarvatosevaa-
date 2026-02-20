import AreaZone from "../models/AreaZone.js";

export const resolveArea = async (req, res) => {
  try {
    const area = req.body.area?.toLowerCase().trim();

    if (!area) {
      return res.status(400).json({ message: "Area is required" });
    }

    const zone = await AreaZone.findOne({ area });

    if (!zone) {
      return res.status(404).json({ message: "Service not available in this area" });
    }

    res.json({
      area: zone.area,
      pharmacistId: zone.pharmacistId,
    });
  } catch (err) {
    console.error("Resolve area error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
