// services/inventoryService.js
import Inventory from "../models/Inventory.js";

/**
 * FEFO (First Expiry First Out) stock deduction
 *
 * @param {ObjectId} pharmacistId
 * @param {ObjectId} medicineId
 * @param {number} requiredQty
 * @param {ClientSession|null} session
 *
 * @throws Error("INSUFFICIENT_STOCK")
 * @throws Error("INVALID_QUANTITY")
 */
export const deductStockFEFO = async ({
  pharmacistId,
  medicineId,
  requiredQty,
  session = null,
}) => {
  if (!requiredQty || requiredQty <= 0) {
    throw new Error("INVALID_QUANTITY");
  }

  let remainingQty = requiredQty;

  // 1️⃣ Fetch valid inventory batches (FEFO order)
  const batches = await Inventory.find({
    pharmacistId,
    medicineId,
    quantity: { $gt: 0 },
    expiry: { $gt: new Date() },
  })
    .sort({ expiry: 1 }) // FEFO
    .session(session);

  if (!batches.length) {
    throw new Error("INSUFFICIENT_STOCK");
  }

  // 2️⃣ Check total available stock
  const totalAvailable = batches.reduce(
    (sum, batch) => sum + batch.quantity,
    0
  );

  if (totalAvailable < requiredQty) {
    throw new Error("INSUFFICIENT_STOCK");
  }

  // 3️⃣ Prepare batch-wise deductions
  const deductions = [];

  for (const batch of batches) {
    if (remainingQty <= 0) break;

    const deductQty = Math.min(batch.quantity, remainingQty);
    remainingQty -= deductQty;

    deductions.push({
      batchId: batch._id,
      deductedQty: deductQty,
    });
  }

  // 4️⃣ Apply deductions atomically
  for (const d of deductions) {
    await Inventory.updateOne(
      { _id: d.batchId },
      { $inc: { quantity: -d.deductedQty } },
      { session }
    );
  }

  return {
    success: true,
    medicineId,
    pharmacistId,
    requestedQty: requiredQty,
    deductions, // batch-level record (important)
  };
};
