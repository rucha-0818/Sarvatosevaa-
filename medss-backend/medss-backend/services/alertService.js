// services/alertService.js
import Inventory from "../models/Inventory.js";

export const getLowStockAlerts = async (pharmacistId) => {
  return Inventory.find({
    pharmacistId,
    quantity: { $lte: "$minStockAlert" },
  })
    .populate("medicineId", "name")
    .lean();
};

export const getExpiryAlerts = async (pharmacistId, days = 30) => {
  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(today.getDate() + days);

  return Inventory.find({
    pharmacistId,
    expiry: { $gte: today, $lte: futureDate },
    quantity: { $gt: 0 },
  })
    .sort({ expiry: 1 })
    .populate("medicineId", "name")
    .lean();
};
