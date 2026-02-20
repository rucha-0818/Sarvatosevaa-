import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    pharmacistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacist",
      required: true,
    },
    batch: {
      type: String,
      required: true,
    },
    expiry: {
      type: Date,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    price: {
      type: Number,
    },
  },
  { 
    timestamps: true 
  },
  {
  minStockAlert:
   {
  type: Number,
  default: 10,
}
  }

);

// Prevent duplicate stock per batch
inventorySchema.index(
  { medicineId: 1, pharmacistId: 1, batch: 1 },
  { unique: true }
);

const Inventory = mongoose.model("Inventory", inventorySchema);
export default Inventory;
