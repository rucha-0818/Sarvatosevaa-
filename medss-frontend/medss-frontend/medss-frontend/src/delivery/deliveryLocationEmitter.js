import { io } from "socket.io-client";

let socket = null;
let watchId = null;

// Initialize socket for delivery boy WITH AUTH TOKEN
export function initDeliverySocket(API, token) {
  if (socket) return socket;

  socket = io(API, {
    transports: ["websocket"],
    auth: { token }   // ⭐ SEND TOKEN HERE
  });

  socket.on("connect", () => {
    console.log("🟢 Delivery socket connected:", socket.id);
  });

  socket.on("connect_error", (err) => {
    console.log("❌ Delivery socket error:", err.message);
  });

  return socket;
}

// Start GPS live streaming
export function startLocationTracking(orderId, deliveryBoyId) {
  if (!socket) {
    console.warn("❌ Socket not initialized");
    return;
  }

  // ⭐ VERY IMPORTANT: join order-specific room
  socket.emit("joinOrderRoom", orderId);

  if (!navigator.geolocation) {
    console.warn("❌ Geolocation unavailable");
    return;
  }

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const payload = {
        orderId,
        deliveryBoyId,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        speed: pos.coords.speed || 0,
      };

      socket.emit("deliveryLocation", payload);

      console.log("📡 GPS SENT →", payload);
    },
    (err) => console.log("GPS ERROR:", err),
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 5000,
    }
  );
}

// Stop tracking
export function stopLocationTracking() {
  if (watchId) navigator.geolocation.clearWatch(watchId);
  watchId = null;
}
