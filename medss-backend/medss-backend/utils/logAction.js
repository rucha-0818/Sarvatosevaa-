// medss-backend/utils/logAction.js
import ActivityLog from "../models/ActivityLog.js";
import { io } from "../server.js"; // ✅ import io instance from server.js

/**
 * Logs an activity (pharmacist actions like Add, Update, Delete product)
 * and emits it to all connected admins via Socket.IO.
 *
 * @param {Object} opts - Activity data
 * @param {String} opts.pharmacistId
 * @param {String} opts.pharmacistName
 * @param {String} opts.pharmacistEmail
 * @param {String} opts.area
 * @param {String} opts.action
 * @param {String} [opts.details]
 */
export const logAction = async (opts = {}) => {
  try {
    const pharmacistId = opts.pharmacistId || "—";
    const pharmacistName = opts.pharmacistName || "—";
    const pharmacistEmail = opts.pharmacistEmail || "—";

    // sanitize area (remove quotes + trim)
    const rawArea = opts.area || "Unknown Area";
    const area = String(rawArea).replace(/^"+|"+$/g, "").trim();

    const action = opts.action || opts.actionType || "—";
    const details = opts.details || "";

    // ✅ Create activity log document
    const log = new ActivityLog({
      pharmacistId,
      pharmacistEmail,
      pharmacistName,
      area,
      action,
      details,
      timestamp: new Date(),
    });

    await log.save();

   // ✅ Emit in real time only if Socket.IO is active
if (io && io.emit) {
  io.emit("newActivity", log); // For admin dashboard
  io.to(area).emit("areaActivity", log); // Optional: area dashboards
}

    console.log(`📢 Activity Logged & Emitted: ${action} (${pharmacistEmail})`);
    return log;
  } catch (err) {
    console.error("❌ logAction error:", err);
    throw err;
  }
};
