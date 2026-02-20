import mongoose from "mongoose";
import csv from "csvtojson";
import dotenv from "dotenv";
import Inventory from "../models/Inventory.js";

dotenv.config();

/**
 * Converts "31-07-2026" → Date
 */
function parseExpiry(dateStr) {
  if (!dateStr) return null;
  const [dd, mm, yyyy] = dateStr.split("-");
  return new Date(`${yyyy}-${mm}-${dd}`);
}

async function importInventory() {
  try {
    // 1️⃣ Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    // 2️⃣ Read CSV
    const rows = await csv().fromFile("inventories.csv");
    console.log("Rows found:", rows.length);
    console.log("First row:", rows[0]);

    // 3️⃣ Validate + map rows
    const validRows = rows
      .map((row, index) => {
        const medicineId = row.medicineId?.trim();
        const pharmacistId = row.pharmacistId?.trim();

        if (
          !mongoose.Types.ObjectId.isValid(medicineId) ||
          !mongoose.Types.ObjectId.isValid(pharmacistId)
        ) {
          console.warn(
            `❌ Skipping row ${index + 1} — Invalid ObjectId`,
            { medicineId, pharmacistId }
          );
          return null;
        }

        return {
          medicineId: new mongoose.Types.ObjectId(medicineId),
          pharmacistId: new mongoose.Types.ObjectId(pharmacistId),
          batch: "DEFAULT-BATCH",
          expiry: parseExpiry(row.expiryDate),
          quantity: Number(row.stock) || 0,
          price: Number(row.mrp) || 0,
        };
      })
      .filter(Boolean);

    console.log("Valid rows to process:", validRows.length);

    // 4️⃣ Build bulk upsert operations
    const bulkOps = validRows.map((row) => ({
      updateOne: {
        filter: {
          medicineId: row.medicineId,
          pharmacistId: row.pharmacistId,
          batch: row.batch,
        },
        update: {
          $inc: { quantity: row.quantity }, // accumulate stock
          $set: {
            expiry: row.expiry,
            price: row.price,
          },
        },
        upsert: true,
      },
    }));

    // 5️⃣ Execute bulk write
    if (bulkOps.length > 0) {
      const result = await Inventory.bulkWrite(bulkOps);
      console.log("Bulk import result:", {
        matched: result.matchedCount,
        upserted: result.upsertedCount,
        modified: result.modifiedCount,
      });
    } else {
      console.log("No valid rows to import.");
    }

    console.log("✅ Inventory import completed successfully");
    process.exit(0);
  } catch (err) {
    console.error("❌ Import error:", err);
    process.exit(1);
  }
}

importInventory();
