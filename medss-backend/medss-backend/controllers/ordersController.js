import Product from "../models/Product.js";
import Inventory from "../models/Inventory.js"; // ✅ REQUIRED
import Order from "../models/Order.js";
import { logAction } from "../utils/logAction.js";
import { io } from "../server.js";

/* ============================================================

============================================================ */
const normalizeZone = (val) =>
  typeof val === "string"
    ? val
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, "")
    : null;

/* ============================================================
   ⚠️ LEGACY HELPER (kept only to avoid refactor ripple)
   NOTE: areas are deprecated but function signature preserved
============================================================ */
const getPharmacistAreas = (user) => {
  return user.areas?.length
    ? user.areas.map(normalizeZone)
    : [normalizeZone(user.area)];
};

// -------------------- PRODUCTS SECTION --------------------
// ⚠️ Products are METADATA only (no stock mutation)

export const getProducts = async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    console.error("❌ Error fetching products:", err);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { name, category, description } = req.body;

    if (!name || !category) {
      return res.status(400).json({ message: "Name and category required" });
    }

    const product = new Product({
      name,
      category,
      description,
      isActive: true,
    });

    await product.save();

    await logAction({
      pharmacistId:req.user._id,

      pharmacistName: req.user.name || "—",
      area: normalizeZone(req.user.zone || req.user.area),
      actionType: "CREATE_PRODUCT",
      details: `Created product: ${name}`,
    });

    res.status(201).json(product);
  } catch (err) {
    console.error("❌ Error creating product:", err);
    res.status(500).json({ message: "Failed to create product" });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { name, category, description, isActive } = req.body;

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (name !== undefined) product.name = name;
    if (category !== undefined) product.category = category;
    if (description !== undefined) product.description = description;
    if (isActive !== undefined) product.isActive = isActive;

    await product.save();

    await logAction({
      pharmacistId: req.user._id,
      pharmacistName: req.user.name || "—",
      area: normalizeZone(req.user.zone || req.user.area),
      actionType: "UPDATE_PRODUCT",
      details: `Updated product: ${product.name}`,
    });

    res.json(product);
  } catch (err) {
    console.error("❌ Error updating product:", err);
    res.status(500).json({ message: "Failed to update product" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    await Product.findByIdAndDelete(req.params.id);

    await logAction({
      pharmacistId: req.user._id,
      pharmacistName: req.user.name || "—",
      area: normalizeZone(req.user.zone || req.user.area),
      actionType: "DELETE_PRODUCT",
      details: `Deleted product: ${product.name}`,
    });

    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error("❌ Error deleting product:", err);
    res.status(500).json({ message: "Failed to delete product" });
  }
};

// -------------------- ORDERS SECTION --------------------

export const getOrdersByArea = async (req, res) => {
  try {
    const pharmaZone = normalizeZone(req.user.zone || req.user.area);

    if (!pharmaZone) {
      return res.status(400).json({ message: "Pharmacist zone not set" });
    }

    // 🆕 Available Orders
    const availableOrders = await Order.find({
      zone: pharmaZone,
      status: "Pending",
    }).sort({ createdAt: -1 });

    // ⏳ Active Orders
    const activeOrders = await Order.find({
      zone: pharmaZone,
      status: "Accepted",
    }).sort({ createdAt: -1 });

    // 📜 History
    const orderHistory = await Order.find({
      zone: pharmaZone,
      status: { $in: ["Delivered", "Cancelled"] },
    }).sort({ createdAt: -1 });

    res.json({
      availableOrders,
      activeOrders,
      orderHistory,
    });
  } catch (err) {
    console.error("Error fetching pharmacist orders:", err);
    res.status(500).json({ message: "Server error" });
  }
};



// -------------------- UPDATE ORDER STATUS --------------------
// ⚠️ NO STOCK MUTATION HERE (already handled by FEFO)

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const pharmaZone = normalizeZone(req.user.zone || req.user.area);

    const validStatuses = [
      "Pending",
      "Accepted",
      "Rejected",
      "Completed",
      "Cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const order = await Order.findOneAndUpdate(
      { _id: id, zone: pharmaZone },
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found in your zone" });
    }

    // 🚚 Delivery notification ONLY (no stock logic)
    if (status === "Accepted") {
      io.to(`delivery:${pharmaZone}`).emit("new-delivery-request", {
        orderId: order._id.toString(),
        userName: order.userName,
        address: order.address,
        totalAmount: order.totalAmount,
        area: order.area,
      });
    }

    await logAction({
      pharmacistId: req.user._id,
      pharmacistName: req.user.name || "—",
      area: pharmaZone,
      actionType: "ORDER_UPDATE",
      details: `Order ${id} → ${status}`,
    });

    res.json(order);
  } catch (err) {
    console.error("❌ Error updating order:", err);
    res.status(500).json({ message: "Failed to update order" });
  }
};
