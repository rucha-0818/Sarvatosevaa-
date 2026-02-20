import express from "express";
import "dotenv/config";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import jwt from "jsonwebtoken";
import path from "path";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";

/* ROUTES */
import adminRoutes from "./routes/adminRoutes.js";
import staffRoutes from "./routes/staff.js";
import ordersRoutes from "./routes/orders.js";
import productsRouter from "./routes/products.js";
import activityLogsRoutes from "./routes/activityLogs.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import prescriptionRoutes from "./routes/prescriptionRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userOrders from "./routes/userOrders.js";
import userRoutes from "./routes/userRoutes.js";
import deliveryBoyRoutes from "./routes/deliveryBoyRoutes.js";
import deliveryLocationRoutes from "./routes/deliveryLocationRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import mapsProxy from "./routes/mapsProxy.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import adminDeliveryBoyRoutes from "./routes/adminDeliveryBoyRoutes.js";
import paymentConfigRoutes from "./routes/paymentConfigRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import adminPharmacistsRoutes from "./routes/adminPharmacistsRoutes.js";
import pharmacistOrders from "./routes/pharmacistOrders.js";
import medicineRoutes from "./routes/medicineRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import adBannerRoutes from "./routes/adBannerRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js"; // ✅ NEW

/* ---------------- HELPERS ---------------- */
const normalizeZone = (val) =>
  typeof val === "string"
    ? val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "")
    : null;

const app = express();
const server = createServer(app);

/* ---------------- DB ---------------- */
connectDB();
mongoose.set("debug", true);

/* ---------------- MIDDLEWARE ---------------- */
app.use(
  cors({
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));

/* ---------------- ROUTES ---------------- */

// Staff & auth
app.use("/api/staff", staffRoutes);
app.use("/api/auth", authRoutes);

// User
app.use("/api/user", userRoutes);
app.use("/api/user/orders", userOrders);

// Orders
app.use("/api/orders", ordersRoutes);
app.use("/api/pharmacist", pharmacistOrders);

// Products (catalog)
app.use("/api/products", productsRouter);

// Inventory (pharmacist stock)
app.use("/api/inventory", inventoryRoutes); // ✅ NEW CORE ROUTE

// Medicines search
app.use("/api/medicines", medicineRoutes);

// Categories & prescriptions
app.use("/api/categories", categoryRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/ad-banners", adBannerRoutes);

// Delivery
app.use("/api/delivery-boys", deliveryBoyRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/delivery-location", deliveryLocationRoutes); // fixed conflict

// Admin
app.use("/api/admin", adminRoutes);
app.use("/api/admin/delivery-boys", adminDeliveryBoyRoutes);
app.use("/api/admin/pharmacists", adminPharmacistsRoutes);

// Wallet & maps
app.use("/api/wallet", walletRoutes);
app.use("/api/maps", mapsProxy);

// Payments
app.use("/api/payment-methods", paymentRoutes);

app.use("/api/payment-config", paymentConfigRoutes);

// Alerts & location
app.use("/api/alerts", alertRoutes);
app.use("/api/location", locationRoutes);

// Activity logs
app.use("/api/activity-logs", activityLogsRoutes);

app.get("/", (req, res) => res.send("✅ Backend working fine!"));

/* ---------------- SOCKET.IO ---------------- */
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

export { io };

io.on("connection", (socket) => {
  console.log("🟢 Socket connected:", socket.id);

  const token = socket.handshake.auth?.token || null;
  const qArea = normalizeZone(socket.handshake.query?.area);
  const qEmailRaw = socket.handshake.query?.email || null;

  try {
    /* ---------- TEMP DELIVERY BOY ---------- */
    if (token && token.startsWith("temp-")) {
      const deliveryBoyId = token.replace("temp-", "");

      socket.user = { id: deliveryBoyId, role: "delivery", area: qArea };

      if (qArea) socket.join(`delivery:${qArea}`);
      return;
    }

    /* ---------- AUTHENTICATED ---------- */
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded;

      /* PHARMACIST */
      if (decoded.role === "pharmacist") {
        const pharmaZone = normalizeZone(decoded.zone);
        if (!pharmaZone) return socket.disconnect();

        socket.join(`pharma:${pharmaZone}`);
        return;
      }

      /* DELIVERY */
      if (decoded.role === "delivery") {
        const deliveryZone = normalizeZone(decoded.zone || qArea);
        if (deliveryZone) socket.join(`delivery:${deliveryZone}`);
        return;
      }
    }

    /* ---------- PUBLIC ---------- */
    if (qArea) socket.join(qArea);
    if (qEmailRaw)
      socket.join(`user:${String(qEmailRaw).trim().toLowerCase()}`);
  } catch (err) {
    console.error("❌ SOCKET ERROR:", err.message);
    socket.disconnect();
  }
});

/* ---------------- START SERVER ---------------- */
const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
