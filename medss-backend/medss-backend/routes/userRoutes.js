import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Prescription from "../models/Prescription.js";
import DeliveryIssue from "../models/DeliveryIssue.js";

const router = express.Router();

const FAQ_ITEMS = [
  {
    id: 1,
    question: "How long does delivery take?",
    answer: "Most orders are delivered in 30 to 90 minutes depending on area and stock.",
  },
  {
    id: 2,
    question: "Can I cancel an order after placing it?",
    answer: "Yes, cancellation is possible until the order is assigned for delivery.",
  },
  {
    id: 3,
    question: "How do I upload a prescription?",
    answer: "Use the prescription upload option from the home page before checkout.",
  },
];

const getSupportInfo = () => ({
  phone: process.env.SUPPORT_PHONE || "+91-00000-00000",
  email: process.env.SUPPORT_EMAIL || "support@medss.com",
  whatsapp: process.env.SUPPORT_WHATSAPP || "",
  hours: process.env.SUPPORT_HOURS || "9:00 AM - 9:00 PM",
});

// Place new order (legacy public route)
router.post("/", async (req, res) => {
  try {
    const { name, email, items, totalAmount, address, paymentMode } = req.body;

    if (!email || !items?.length) {
      return res.status(400).json({ message: "Invalid order data" });
    }

    const newOrder = new Order({
      userEmail: email,
      userName: name,
      items,
      totalAmount,
      address,
      paymentMode: paymentMode || "COD",
      status: "Pending",
      createdAt: new Date(),
    });

    await newOrder.save();
    res.status(201).json({ message: "Order placed successfully", order: newOrder });
  } catch (err) {
    console.error("Error placing order:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get profile
router.get("/profile/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get only delivery address
router.get("/profile/:email/address", async (req, res) => {
  try {
    const email = String(req.params.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email }).select("address");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ address: user.address || "" });
  } catch (err) {
    console.error("Error fetching address:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Update only delivery address
router.put("/profile/:email/address", async (req, res) => {
  try {
    const email = String(req.params.email || "").trim().toLowerCase();
    const address = String(req.body?.address || "").trim();

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!address) {
      return res.status(400).json({ message: "Address is required" });
    }

    const updatedUser = await User.findOneAndUpdate(
      { email },
      { $set: { address } },
      { new: true }
    ).select("name email address");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "Address updated", user: updatedUser });
  } catch (err) {
    console.error("Error updating address:", err);
    res.status(500).json({ message: "Failed to update address" });
  }
});

// Profile sections: orders, prescriptions, FAQ, support, delivery issues
router.get("/profile/sections/:email", async (req, res) => {
  try {
    const email = String(req.params.email || "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const [orders, prescriptions, deliveryIssues] = await Promise.all([
      Order.find({ userEmail: email })
        .sort({ createdAt: -1 })
        .select("_id status totalAmount createdAt"),
      Prescription.find({ userEmail: email })
        .sort({ uploadedAt: -1 })
        .select("_id fileUrl uploadedAt"),
      DeliveryIssue.find({ userEmail: email })
        .sort({ createdAt: -1 })
        .limit(20)
        .select("_id issueType message orderId status createdAt updatedAt"),
    ]);

    res.json({
      myOrders: {
        count: orders.length,
        latest: orders[0] || null,
      },
      myPrescriptions: {
        count: prescriptions.length,
        latest: prescriptions[0] || null,
      },
      helpSupport: getSupportInfo(),
      faq: FAQ_ITEMS,
      deliveryIssues,
    });
  } catch (err) {
    console.error("Error fetching profile sections:", err);
    res.status(500).json({ message: "Failed to fetch profile sections" });
  }
});

// Update profile
router.put("/profile/:email", async (req, res) => {
  try {
    const { name, contact, address, newEmail } = req.body;
    const updatedUser = await User.findOneAndUpdate(
      { email: req.params.email },
      {
        $set: {
          name,
          contact,
          address,
          email: newEmail || req.params.email,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(updatedUser);
  } catch (err) {
    console.error("Error updating profile:", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// Create delivery issue
router.post("/delivery-issues", async (req, res) => {
  try {
    const { email, issueType, message, orderId } = req.body;
    const normalizedEmail = String(email || "").trim().toLowerCase();

    if (!normalizedEmail || !issueType || !message) {
      return res.status(400).json({ message: "Email, issue type and message are required" });
    }

    if (orderId && !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    if (orderId) {
      const order = await Order.findOne({ _id: orderId, userEmail: normalizedEmail });
      if (!order) {
        return res.status(404).json({ message: "Order not found for this user" });
      }
    }

    const issue = await DeliveryIssue.create({
      userEmail: normalizedEmail,
      issueType,
      message,
      orderId: orderId || null,
    });

    res.status(201).json({
      message: "Delivery issue submitted successfully",
      issue,
    });
  } catch (err) {
    console.error("Error creating delivery issue:", err);
    res.status(500).json({ message: "Failed to submit delivery issue" });
  }
});

// Legacy route: get user's orders
router.get("/:email", async (req, res) => {
  try {
    const orders = await Order.find({ userEmail: req.params.email }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
