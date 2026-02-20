// routes/userOrders.js
import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Inventory from "../models/Inventory.js";
import Product from "../models/Product.js";
import Prescription from "../models/Prescription.js";
import { io } from "../server.js";
// 👇 ADD THIS IMPORT
import { verifyUserJWT } from "../middleware/authMiddleware.js"; 
import { resolveDeliveryZoneByPoint } from "../utils/resolveDeliveryZone.js";

const router = express.Router();

/* ============================================================
   HELPER
============================================================ */
const normalizeZone = (val) =>
  typeof val === "string" ? val.trim().toUpperCase() : null;

/* ---------------- 1. CREATE ORDER (POST) ---------------- */
export const createUserOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const { items, address, billing, paymentMode } = req.body;

    /* ---------------- VALIDATION ---------------- */
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new Error("Cart is empty");
    }

    // Validate all items have required fields
    const invalidItems = items.filter(
      (item) => !item.medicineId || !item.quantity
    );

    if (invalidItems.length > 0) {
      console.error("❌ Invalid items in request:", invalidItems);
      throw new Error(
        `Cart contains invalid items. Please refresh your cart and try again.`
      );
    }

    if (!address?.lat || !address?.lng || !address?.fullAddress) {
      throw new Error("Complete delivery address required");
    }

    const lng = Number(address.lng);
    const lat = Number(address.lat);

    if (isNaN(lat) || isNaN(lng)) {
      throw new Error("Invalid coordinates");
    }

    /* ---------------- ZONE RESOLUTION ---------------- */
    const zoneDoc = await resolveDeliveryZoneByPoint({
      lat,
      lng,
      session,
    });

    if (!zoneDoc) {
      throw new Error("Service not available at this location");
    }

    const zone = normalizeZone(zoneDoc.zone);
    const pharmacistId = zoneDoc.pharmacistId;

    /* ---- PRE-LOAD PRODUCT NAMES (OUTSIDE TRANSACTION) ---- */
    // Do this BEFORE the transaction to avoid session issues
    console.log("📥 Items received from frontend:", items.map(i => ({
      medicineId: i.medicineId,
      medicineName: i.medicineName,
      name: i.name,
      quantity: i.quantity,
    })));

    // Check for data quality issues
    const unknownNameItems = items.filter(i => 
      !i.medicineName || 
      i.medicineName === "Unknown" || 
      i.medicineName.includes("Unknown") ||
      !i.name || 
      i.name === "Unknown" || 
      i.name.includes("Unknown")
    );
    
    if (unknownNameItems.length > 0) {
      console.error("❌ WARNING: Items with unknown names received from frontend:", unknownNameItems);
      throw new Error(
        "Cart contains items with missing or unknown product information. Please refresh your cart and try again."
      );
    }

    const productIds = items
      .map((i) => {
        try {
          return new mongoose.Types.ObjectId(i.medicineId);
        } catch {
          return null;
        }
      })
      .filter((id) => id);
    
    const products = await Product.find(
      { _id: { $in: productIds } },
      { name: 1 }
    ); // NO SESSION - query outside transaction
    
    const productMap = new Map(products.map((p) => [p._id.toString(), p.name]));
    
    console.log("📦 Product Map for Error Messages:", {
      productsFound: products.length,
      query: productIds.map(id => id.toString()),
      map: Array.from(productMap.entries()),
    });

    /* ---------------- INVENTORY CHECK + DEDUCTION ---------------- */
    let subtotal = 0;
    const outOfStockItems = [];
    const partialItems = [];

    for (const item of items) {
      const requestedQty = Number(item.quantity);
      if (!Number.isFinite(requestedQty) || requestedQty <= 0) {
        throw new Error(`Invalid quantity for medicine: ${item.medicineId}`);
      }

      // Convert medicineId to ObjectId for inventory search
      let medicineObjectId;
      try {
        medicineObjectId = new mongoose.Types.ObjectId(item.medicineId);
      } catch {
        throw new Error(
          `Invalid medicine ID format: ${item.medicineId}`
        );
      }

      const validBatches = await Inventory.find({
        medicineId: medicineObjectId,
        pharmacistId,
        quantity: { $gt: 0 },
        expiry: { $gt: new Date() },
      })
        .sort({ expiry: 1, createdAt: 1 })
        .session(session);

      const totalAvailable = validBatches.reduce(
        (sum, batch) => sum + Number(batch.quantity || 0),
        0
      );

      if (totalAvailable < requestedQty) {
        const earliestBatch = validBatches[0];

        // Get product name from map or use medicineName/name from request
        const productName =
          productMap.get(medicineObjectId.toString()) ||
          item.medicineName ||
          item.name ||
          "Unknown Medicine";

        console.log(`Item Lookup: ${item.name || item.medicineName}`, {
          medicineId: medicineObjectId.toString(),
          foundInProductMap: !!productMap.get(medicineObjectId.toString()),
          resultName: productName,
          inventoryQty: totalAvailable,
        });

        if (totalAvailable > 0) {
          // Partial availability across multiple batches
          partialItems.push({
            medicineId: item.medicineId,
            medicineName: productName,
            requestedQuantity: requestedQty,
            availableQuantity: totalAvailable,
            batch: earliestBatch?.batch,
            expiry: earliestBatch?.expiry,
          });
        } else {
          // Completely out of stock
          outOfStockItems.push({
            medicineId: item.medicineId,
            medicineName: productName,
            requestedQuantity: requestedQty,
          });
        }
      } else {
        // Stock available across one or more batches (FEFO deduction)
        let remainingQty = requestedQty;
        let itemTotal = 0;

        for (const batch of validBatches) {
          if (remainingQty <= 0) break;

          const deductQty = Math.min(Number(batch.quantity || 0), remainingQty);
          if (deductQty <= 0) continue;

          batch.quantity -= deductQty;
          await batch.save({ session });

          const unitPrice = Number(batch.price || 0);
          itemTotal += unitPrice * deductQty;
          remainingQty -= deductQty;
        }

        item.quantity = requestedQty;
        item.price =
          requestedQty > 0 ? Number((itemTotal / requestedQty).toFixed(2)) : 0;
        subtotal += itemTotal;
      }
    }

    // If any items are out of stock, provide detailed error response
    if (outOfStockItems.length > 0 || partialItems.length > 0) {
      await session.abortTransaction();
      session.endSession();

      const errorResponse = {
        success: false,
        errorType: "INVENTORY_ERROR",
        message: "Unable to process order due to inventory issues",
        details: {
          outOfStock: outOfStockItems,
          partiallyAvailable: partialItems,
        },
        suggestions: [
          "Remove out-of-stock items and retry",
          "Reduce quantity for partially available items",
          "Check back later for stock updates",
          "Contact pharmacy support for alternatives",
        ],
      };

      console.warn(
        "⚠️ Order Inventory Error:",
        JSON.stringify(errorResponse, null, 2)
      );

      return res.status(400).json(errorResponse);
    }

    /* ---------------- BILLING ---------------- */
    const deliveryCharge = Number(billing?.deliveryCharge || 0);
    const tax = Number(billing?.tax || 0);
    const totalAmount = subtotal + deliveryCharge + tax;

    /* ---------------- CREATE ORDER ---------------- */
    const newOrder = await Order.create(
      [
        {
          // This now correctly uses the req.user data attached by the middleware
          userEmail:
            req.user?.email || req.body.userEmail || "guest@medss.com",
          userName: req.user?.name || req.body.userName || "Customer",

          address: address.fullAddress,
          area: zone,

          items,
          subtotal,
          deliveryCharge,
          tax,
          totalAmount,

          paymentMode:
            paymentMode === "Cash on Delivery" ||
            req.body.paymentMode === "COD"
              ? "COD"
              : "ONLINE",

          status: "Pending",
          zone,
          pharmacistId,

          location: {
            lat,
            lng,
          },
        },
      ],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    /* ---------------- NOTIFY PHARMACIST ---------------- */
    const targetRoom = `pharma:${zone}`;

    io.to(targetRoom).emit("newOrder", {
      ...newOrder[0]._doc,
      totalAmount: newOrder[0].totalAmount,
    });

    console.log(
      `✅ Order ${newOrder[0]._id} routed → pharma:${zone} | pharmacist:${pharmacistId}`
    );

    return res.status(201).json({
      success: true,
      order: newOrder[0],
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();

    console.error("❌ Order Creation Error:", {
      message: err.message,
      code: err.code,
      timestamp: new Date().toISOString(),
      requestBody: { items: req.body.items?.length, address: req.body.address?.fullAddress },
    });

    // Categorized error responses
    let errorResponse = {
      success: false,
      errorType: "SERVER_ERROR",
      message: "Order creation failed. Please try again.",
    };

    if (err.message.includes("Cart is empty")) {
      errorResponse = {
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Your cart is empty. Add items before placing an order.",
      };
    } else if (err.message.includes("Cart contains invalid items")) {
      errorResponse = {
        success: false,
        errorType: "VALIDATION_ERROR",
        message:
          "Your cart has invalid data. Please refresh the cart and try again.",
        suggestions: [
          "Refresh your browser and add items again",
          "Clear your cart and restart",
          "Contact support if problem persists",
        ],
      };
    } else if (err.message.includes("delivery address required")) {
      errorResponse = {
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Please provide a complete delivery address with valid location.",
      };
    } else if (err.message.includes("Invalid coordinates")) {
      errorResponse = {
        success: false,
        errorType: "LOCATION_ERROR",
        message: "Invalid delivery location. Please select a valid address.",
      };
    } else if (err.message.includes("Service not available")) {
      errorResponse = {
        success: false,
        errorType: "SERVICE_UNAVAILABLE",
        message: "We don't deliver to this location yet. Please check another address.",
        suggestions: [
          "Try a different delivery address",
          "Contact support for service expansion info",
          "Check our service coverage map",
        ],
      };
    }

    const statusCode =
      errorResponse.errorType === "VALIDATION_ERROR" ||
      errorResponse.errorType === "LOCATION_ERROR" ||
      errorResponse.errorType === "SERVICE_UNAVAILABLE"
        ? 400
        : 500;

    res.status(statusCode).json(errorResponse);
  }
};

/* ---------------- 2. GET ACTIVE ORDERS ---------------- */
router.get("/active/:email", async (req, res) => {
  try {
    const { email } = req.params;

    if (!email || !email.includes("@")) {
      return res.status(400).json({
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Valid email address required",
      });
    }

    const orders = await Order.find({
      userEmail: email,
      status: { $in: ["Pending", "Accepted", "Placed"] },
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
      count: orders.length,
    });
  } catch (err) {
    console.error("❌ Get Active Orders Error:", err.message);
    res.status(500).json({
      success: false,
      errorType: "SERVER_ERROR",
      message: "Failed to fetch active orders. Please try again.",
    });
  }
});

/* ---------------- 2A. GET ALL ORDERS + PRESCRIPTIONS ---------------- */
router.get("/all/:email", async (req, res) => {
  try {
    const email = String(req.params.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Valid email address required",
      });
    }

    const [orders, prescriptions] = await Promise.all([
      Order.find({ userEmail: email }).sort({ createdAt: -1 }),
      Prescription.find({ userEmail: email }).sort({ uploadedAt: -1 }),
    ]);

    return res.json({
      success: true,
      orders,
      prescriptions,
    });
  } catch (err) {
    console.error("Get All Orders Error:", err.message);
    return res.status(500).json({
      success: false,
      errorType: "SERVER_ERROR",
      message: "Failed to fetch orders and prescriptions.",
    });
  }
});

/* ---------------- 2B. GET ORDER INVOICE ---------------- */
router.get("/invoice/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Invalid order ID format",
      });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) {
      return res.status(404).json({
        success: false,
        errorType: "NOT_FOUND",
        message: "Invoice not found for this order.",
      });
    }

    const invoicePayload = {
      invoiceNumber: order.invoiceNumber || `INV-${String(order._id).slice(-8).toUpperCase()}`,
      createdAt: order.createdAt,
      paymentMode: order.paymentMode || "COD",
      userName: order.userName || "Customer",
      address: order.address || "",
      items: Array.isArray(order.items) ? order.items : [],
      subtotal: Number(order.subtotal || 0),
      deliveryCharge: Number(order.deliveryCharge || 0),
      handlingFee: Number(order.handlingFee || 0),
      tax: Number(order.tax || 0),
      discount: Number(order.discount || 0),
      totalAmount: Number(order.totalAmount || 0),
    };

    return res.json(invoicePayload);
  } catch (err) {
    console.error("Get Invoice Error:", err.message);
    return res.status(500).json({
      success: false,
      errorType: "SERVER_ERROR",
      message: "Failed to load invoice",
    });
  }
});

/* ---------------- 3. GET SINGLE ORDER ---------------- */
router.get("/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;

    // FIX: prevent Cast to ObjectId "undefined" errors
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        errorType: "VALIDATION_ERROR",
        message: "Invalid order ID format",
      });
    }

    const order = await Order.findById(orderId).populate("deliveryBoy");

    if (!order) {
      return res.status(404).json({
        success: false,
        errorType: "NOT_FOUND",
        message: "Order not found. It may have been deleted.",
        suggestions: [
          "Check your order history",
          "Verify the order number",
          "Contact support if you can't find your order",
        ],
      });
    }

    res.json({
      success: true,
      order,
    });
  } catch (err) {
    console.error("❌ Fetch Order Error:", {
      message: err.message,
      orderId: req.params.orderId,
      timestamp: new Date().toISOString(),
    });
    res.status(500).json({
      success: false,
      errorType: "SERVER_ERROR",
      message: "Failed to fetch order details. Please try again.",
    });
  }
});

/* ---------------- ROUTES CONFIG ---------------- */
// 👇 UPDATED: Applied the JWT middleware here
router.post("/", verifyUserJWT, createUserOrder);

export default router;
