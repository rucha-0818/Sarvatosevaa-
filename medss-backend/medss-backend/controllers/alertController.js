// controllers/alertController.js
import {
  getLowStockAlerts,
  getExpiryAlerts,
} from "../services/alertService.js";

export const fetchAlerts = async (req, res) => {
  try {
    const pharmacistId = req.user._id;

    const [lowStock, expiring30, expiring60] = await Promise.all([
      getLowStockAlerts(pharmacistId),
      getExpiryAlerts(pharmacistId, 30),
      getExpiryAlerts(pharmacistId, 60),
    ]);

    res.json({
      lowStock,
      expiringIn30Days: expiring30,
      expiringIn60Days: expiring60,
    });
  } catch (err) {
    console.error("❌ Alert fetch error:", err);
    res.status(500).json({ message: "Failed to fetch alerts" });
  }
};
