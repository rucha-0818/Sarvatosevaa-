// controllers/activityLogsController.js
import ActivityLog from "../models/ActivityLog.js";

// Fetch logs (optionally filtered by area)
export const getActivityLogs = async (req, res) => {
  try {
    // If admin route uses admin controller, admin can call /api/admin/logs
    const { area } = req.query;
    const filter = area ? { area } : {};
    const logs = await ActivityLog.find(filter).sort({ timestamp: -1 });
    res.status(200).json(logs);
  } catch (err) {
    console.error("Error fetching activity logs:", err);
    res.status(500).json({ message: "Failed to fetch activity logs" });
  }
};

// Add a new activity log (called by backend controllers or directly by frontend)
export const addActivityLog = async (req, res) => {
  try {
    // prefer values from req.user (if verified by middleware) then payload
    const pharmacistId = req.user?.uid || req.body.pharmacistId || req.body.pharmacist;
    const pharmacistName = req.user?.name || req.body.pharmacistName || req.body.pharmacist || "—";
    let area = req.body.area || req.user?.area || "unknown";

    // normalize area: trim, remove stray quotes and lowercase (optional)
    area = String(area).replace(/^"+|"+$/g, "").trim();

    const action = req.body.action || req.body.actionType || "UNKNOWN";
    const details = req.body.details || req.body.description || "";

    const newLog = new ActivityLog({
      pharmacistId,
      pharmacistName,
      area,
      action,
      details,
      timestamp: new Date(),
    });

    await newLog.save();

    // Emit real-time event via socket.io
    // IMPORTANT: your server must export `io` or set it on app
    const io = req.app.get("io"); // server.js should set app.set("io", io)
    if (io) {
      // emit to area room and a general admin room
      io.to(area).emit("newActivity", newLog);
      io.to("general").emit("newActivity", newLog);
    }

    res.status(201).json(newLog);
  } catch (err) {
    console.error("Error adding activity log:", err);
    res.status(500).json({ message: "Failed to add activity log" });
  }
};
