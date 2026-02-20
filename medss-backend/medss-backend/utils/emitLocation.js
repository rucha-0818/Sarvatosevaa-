// server/utils/emitLocation.js
// usage: emitRiderLocation(io, { deliveryBoyId, lat, lng })
export const emitRiderLocation = async (io, payload) => {
  // payload: { deliveryBoyId, lat, lng, heading, ts }
  // Find active orders assigned to this deliveryBoy and emit to their rooms:
  try {
    const Order = require("../models/Order").default; // adjust import if using ES modules
    const activeOrders = await Order.find({
      deliveryBoy: payload.deliveryBoyId,
      deliveryStatus: { $in: ["ACCEPTED", "PICKED", "OUT_FOR_DELIVERY"] },
    }).select("_id");

    activeOrders.forEach((o) => {
      const room = `order_${o._id.toString()}`; // client can join 'order_<orderId>'
      io.to(room).emit("riderLocation", {
        orderId: o._id.toString(),
        deliveryBoyId: payload.deliveryBoyId,
        lat: payload.lat,
        lng: payload.lng,
        heading: payload.heading || 0,
        ts: payload.ts || Date.now(),
      });
    });
  } catch (err) {
    console.error("emitRiderLocation error", err);
  }
};
