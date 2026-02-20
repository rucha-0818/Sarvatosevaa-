import { io } from "socket.io-client";

/* ----------------------------------------------------
   READ EVERYTHING CLEANLY FROM LOCAL STORAGE
---------------------------------------------------- */
const role = localStorage.getItem("role");         // pharmacist / delivery / admin
const token =
  role === "pharmacist"
    ? localStorage.getItem("pharmacistToken")
    : role === "delivery"
    ? localStorage.getItem("deliveryToken")
    : localStorage.getItem("token");
const userEmail = localStorage.getItem("userEmail");

// Area for EVERYONE (user, pharmacist, delivery)
const rawArea =
  localStorage.getItem("userArea") || // staff + users
  "";

// Clean the area
const area = rawArea.replace(/['"]+/g, "").trim().toLowerCase();

/* ----------------------------------------------------
   BUILD SOCKET CONNECTION OPTIONS
---------------------------------------------------- */
let connectionOptions = {};

if (token && (role === "pharmacist" || role === "delivery")) {
  // Authenticated STAFF with area
  connectionOptions = {
    auth: { token },
    query: { area, role },
    transports: ["websocket"],
    reconnection: true,
  };

  console.log(`🔐 Connecting as STAFF (${role}) | Area:`, area);
}

else if (token && role === "admin") {
  // Admin should NOT join area rooms
  connectionOptions = {
    auth: { token },
    query: {},
    transports: ["websocket"],
    reconnection: true,
  };

  console.log("🔐 Connecting as ADMIN (no area)");
}

else if (userEmail) {
  // Public user
  connectionOptions = {
    query: {
      email: userEmail.trim().toLowerCase(),
      area,
      role: "user",
    },
    transports: ["websocket"],
    reconnection: true,
  };

  console.log("🧾 Connecting as USER | Area:", area);
}

/* ----------------------------------------------------
   SOCKET INITIALIZATION
---------------------------------------------------- */
export const socket = io("http://localhost:5000", connectionOptions);

/* ----------------------------------------------------
   GENERAL SOCKET EVENTS
---------------------------------------------------- */
socket.on("connect", () => {
  console.log(
    "🟢 Socket Connected:",
    socket.id,
    "| Role:",
    role || "user",
    "| Area:",
    area || "none"
  );
});

socket.on("disconnect", () => {
  console.log("🔴 Socket Disconnected");
});
