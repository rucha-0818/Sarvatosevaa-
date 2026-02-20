import mongoose from "mongoose";
import csv from "csvtojson";
import dotenv from "dotenv";
import Product from "../models/Product.js";

dotenv.config();

function makeSlug(name) {
  return (
    name
      .toString()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || Date.now().toString()
  );
}

async function run() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected for product creation");

    const csvPath = process.argv[2] || "inventories.csv";
    console.log("Using CSV file:", csvPath);
    const rows = await csv().fromFile(csvPath);
    console.log("CSV rows loaded:", rows.length);

    // Map unique medicineId -> { name, category }
    const map = new Map();
    for (const r of rows) {
      const mid = (r.medicineId || "").trim();
      const name = (r.medicineName || r.name || "").trim();
      const category = (r.category || "General").trim() || "General";
      if (!mid) continue;
      if (!map.has(mid)) map.set(mid, { name, category });
    }

    console.log("Unique medicine IDs to create:", map.size);

    const bulk = [];
    for (const [mid, info] of map) {
      if (!mongoose.Types.ObjectId.isValid(mid)) {
        console.warn("Skipping invalid medicineId:", mid);
        continue;
      }

      const oid = new mongoose.Types.ObjectId(mid);
      const slug = makeSlug(info.name || mid);

      bulk.push({
        updateOne: {
          filter: { _id: oid },
          update: {
            $setOnInsert: {
              _id: oid,
              name: info.name || "Unknown Medicine",
              category: info.category || "General",
              slug,
            },
          },
          upsert: true,
        },
      });
    }

    if (bulk.length === 0) {
      console.log("No products to create");
      process.exit(0);
    }

    const result = await Product.bulkWrite(bulk);
    console.log("Bulk write result:", {
      matched: result.matchedCount,
      upserted: result.upsertedCount,
      modified: result.modifiedCount,
    });

    console.log("✅ Product creation completed");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error creating products:", err);
    process.exit(1);
  }
}

run();
