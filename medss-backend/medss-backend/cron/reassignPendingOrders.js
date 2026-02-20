import cron from "node-cron";
import Order from "../models/Order.js";
import { selectPharmacist } from "../utils/selectPharmacist.js";
import { io } from "../server.js";

/*
  Runs every 2 minutes
*/
cron.schedule("*/2 * * * *", async () => {
  try {
    console.log("⏱️ Cron: Checking pending orders...");

    // 3 minutes timeout
    const timeoutMs = 3 * 60 * 1000;

    const stuckOrders = await Order.find({
      status: "Pending",
      assignedPharmacist: { $ne: null },
      updatedAt: { $lt: new Date(Date.now() - timeoutMs) },
    });

    for (const order of stuckOrders) {
      const lastPharmacist = order.assignedPharmacist;

      // Mark NO_RESPONSE
      order.assignmentAttempts.push({
        pharmacist: lastPharmacist,
        status: "NO_RESPONSE",
      });

      // Find next pharmacist (same area → nearby)
      const nextPharmacist = await selectPharmacist(order.area);

      if (!nextPharmacist) {
        await order.save();
        continue; // wait for next cron cycle
      }

      order.assignedPharmacist = nextPharmacist._id;

      order.assignmentAttempts.push({
        pharmacist: nextPharmacist._id,
        status: "ASSIGNED",
      });

      await order.save();

      // Notify new pharmacist
      io.to(`pharmacist:${nextPharmacist._id}`).emit(
        "order-assigned",
        order
      );

      console.log(
        `🔁 Order ${order._id} reassigned to pharmacist ${nextPharmacist._id}`
      );
    }
  } catch (err) {
    console.error("❌ Cron job error:", err);
  }
});
