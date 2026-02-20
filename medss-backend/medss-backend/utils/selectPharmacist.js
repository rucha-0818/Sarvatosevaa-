import Pharmacist from "../models/Pharmacist.js";
import Area from "../models/Area.js";

export const selectPharmacist = async (customerArea) => {
  // 1️⃣ Get customer area coordinates
  const baseArea = await Area.findOne({ name: customerArea });
  if (!baseArea) return null;

  // 2️⃣ Radius expansion strategy (dynamic)
  const radiusStepsKm = [0, 2, 4, 6]; // 0 = same area

  for (const radius of radiusStepsKm) {
    let allowedAreas = [];

    if (radius === 0) {
      // SAME AREA FIRST (R.K. Nagar)
      allowedAreas = [customerArea];
    } else {
      // NEARBY AREAS
      const nearbyAreas = await Area.find({
        location: {
          $near: {
            $geometry: baseArea.location,
            $maxDistance: radius * 1000,
          },
        },
      }).select("name");

      allowedAreas = nearbyAreas.map(a => a.name);
    }

    // 3️⃣ Find pharmacist in allowed areas
    const pharmacist = await Pharmacist.findOne({
      area: { $in: allowedAreas },
      isOpen: true,
      isOnline: true,
    }).sort({ priority: 1, currentOrders: 1 });

    if (pharmacist) return pharmacist;
  }

  return null;
};
