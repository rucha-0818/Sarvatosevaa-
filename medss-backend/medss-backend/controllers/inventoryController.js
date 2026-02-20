import Inventory from "../models/Inventory.js";
import ActivityLog from "../models/ActivityLog.js";

/* -----------------------------------------
   GET MY INVENTORY (pharmacist stock)
------------------------------------------ */
export const getMyInventory = async (req, res) => {
  try {
    const pharmacistId = req.user.uid;

    const inventory = await Inventory.find({ pharmacistId })
      .populate("medicineId")
      .sort({ createdAt: -1 });

    res.json(inventory);
  } catch (err) {
    console.error("Error fetching inventory:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -----------------------------------------
   ADD STOCK
------------------------------------------ */
export const addStock = async (req, res) => {
  try {
    const pharmacist = req.user;

    const { medicineId, batch, expiry, quantity, price } = req.body;

    const inventory = new Inventory({
      medicineId,
      pharmacistId: pharmacist.uid,
      batch,
      expiry,
      quantity,
      price,
    });

    await inventory.save();

    await ActivityLog.create({
      pharmacistId: pharmacist.uid,
      pharmacistName: pharmacist.name,
      pharmacistEmail: pharmacist.email,
      area: pharmacist.area,
      action: "ADD_STOCK",
      details: `Added stock for medicine ${medicineId} (Qty: ${quantity}, Price: ₹${price})`,
      timestamp: new Date()
    });

    res.json({ success: true, inventory });
  } catch (err) {
    console.error("Error adding stock:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -----------------------------------------
   UPDATE STOCK
------------------------------------------ */
export const updateStock = async (req, res) => {
  try {
    const pharmacist = req.user;
    const { id } = req.params;

    const updated = await Inventory.findByIdAndUpdate(
      id,
      req.body,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Inventory not found" });
    }

    await ActivityLog.create({
      pharmacistId: pharmacist.uid,
      pharmacistName: pharmacist.name,
      pharmacistEmail: pharmacist.email,
      area: pharmacist.area,
      action: "UPDATE_STOCK",
      details: `Updated stock for medicine ${updated.medicineId}`,
      timestamp: new Date()
    });

    res.json({ success: true, updated });
  } catch (err) {
    console.error("Error updating stock:", err);
    res.status(500).json({ message: "Server error" });
  }
};
