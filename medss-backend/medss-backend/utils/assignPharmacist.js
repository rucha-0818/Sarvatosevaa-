import Pharmacist from "../models/Pharmacist.js";

export const assignPharmacist = async (area, orderId) => {
  const pharmacists = await Pharmacist.find({
    area,
    isOpen: true,
    isOnline: true,
  }).sort({ priority: 1, currentOrders: 1 });

  if (!pharmacists.length) return null;

  return pharmacists[0]; // best available pharmacist
};
