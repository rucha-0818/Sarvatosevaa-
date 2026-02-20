import AreaZone from "../models/AreaZone.js";
import Inventory from "../models/Inventory.js";
import Product from "../models/Product.js";
import mongoose from "mongoose";
import { resolveDeliveryZoneByPoint } from "../utils/resolveDeliveryZone.js";

/* ---------------------------------------
   🔍 Search medicines by name + zone
--------------------------------------- */
export const searchInventory = async (req, res) => {
  try {
    const name = req.query.name?.trim();
    const zoneName = req.query.zone?.toLowerCase().trim();

    if (!name || !zoneName) {
      return res.status(400).json({ message: "name and zone required" });
    }

    // 1️⃣ Resolve zone → pharmacist
    const zone = await AreaZone.findOne({ area: zoneName });
    if (!zone) return res.json([]);

    const pharmacistId = zone.pharmacistId;

    // 2️⃣ Find matching medicines by name
    const products = await Product.find({
      name: { $regex: name, $options: "i" },
    })
      .select("name category description imageUrl")
      .lean();

    if (!products.length) return res.json([]);

    // 3️⃣ Fetch inventory
    const inventories = await Inventory.find({
      pharmacistId,
      medicineId: { $in: products.map((p) => p._id) },
      quantity: { $gt: 0 },
      expiry: { $gt: new Date() },
    }).lean();

    const productMap = new Map(
      products.map((p) => [p._id.toString(), p])
    );

    // 4️⃣ Merge response
    res.json(
      inventories.map((inv) => {
        const product = productMap.get(inv.medicineId.toString());

        return {
          medicineId: inv.medicineId,
          name: product?.name || "Unknown",
          category: product?.category || "General",
          description: product?.description || "",
          imageUrl: product?.imageUrl || "",
          price: inv.price,
          quantity: inv.quantity,
          expiry: inv.expiry,
        };
      })
    );
  } catch (err) {
    console.error("searchInventory error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* ---------------------------------------
   🏠 Get medicines for logged-in user
--------------------------------------- */
export const getMedicinesForUser = async (req, res) => {
  try {
    const { lat, lng } = req.query;
    const userId = req.user?._id || req.user?.id;

    console.log("🔍 getMedicinesForUser called:", {
      userId,
      lat,
      lng,
      userZone: req.user?.area,
    });

    if (!lat || !lng) {
      return res.status(400).json({ message: "Location required" });
    }

    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
      return res.status(400).json({ message: "Valid location required" });
    }

    // Resolve zone using GPS first
    let zone = await resolveDeliveryZoneByPoint({
      lat: latNum,
      lng: lngNum,
    });

    // Fallback 1: resolve zone from user's saved area
    if (!zone) {
      const userArea = String(req.user?.area || "")
        .trim()
        .toLowerCase();
      if (userArea) {
        zone = await AreaZone.findOne({ area: userArea }).lean();
      }
    }

    // Fallback 2: use first configured service area so dashboard is not empty
    if (!zone) {
      zone = await AreaZone.findOne().sort({ createdAt: 1 }).lean();
    }

    if (!zone) {
      console.log("⚠️ User location outside all delivery zones:", {
        userId,
        lat: latNum,
        lng: lngNum,
      });
      return res.json([]);
    }

    const pharmacistId = zone.pharmacistId;

    console.log("✅ Zone resolved for medicines:", {
      userId,
      zoneName: zone.zone,
      pharmacistId: pharmacistId?.toString?.() || pharmacistId,
      coordinates: { lat: latNum, lng: lngNum },
    });

    // 2️⃣ Get inventory
    const inventories = await Inventory.find({
      pharmacistId,
      quantity: { $gt: 0 },
      expiry: { $gt: new Date() },
    }).lean();

    if (!inventories.length) return res.json([]);

    // 3️⃣ Get product details
    const medicineIds = inventories.map((i) =>
      new mongoose.Types.ObjectId(i.medicineId)
    );

    const products = await Product.find({
      _id: { $in: medicineIds },
    })
      .select("name category description imageUrl")
      .lean();

    const productMap = new Map(
      products.map((p) => [p._id.toString(), p])
    );

    // 4️⃣ Merge
    const medicines = inventories.map((inv) => {
      const product = productMap.get(inv.medicineId.toString());

      return {
        _id: inv.medicineId,
        medicineId: inv.medicineId,
        inventoryId: inv._id,
        zone: zone.zone,
        pharmacistId: pharmacistId,
        name: product?.name || "Unknown Medicine",
        category: product?.category || "General",
        description: product?.description || "",
        imageUrl: product?.imageUrl || "",
        price: inv.price,
        quantity: inv.quantity,
        expiry: inv.expiry,
      };
    });

    res.json(medicines);
  } catch (err) {
    console.error("getMedicinesForUser error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
