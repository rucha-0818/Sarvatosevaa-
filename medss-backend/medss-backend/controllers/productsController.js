import Product from "../models/Product.js";
import ActivityLog from "../models/ActivityLog.js";

/* -----------------------------------------
   GET ALL PRODUCTS (catalog only)
------------------------------------------ */
export const getProducts = async (req, res) => {
  try {
    // Only return active products
    const products = await Product.find({ isActive: true })
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (err) {
    console.error("❌ Error fetching products:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -----------------------------------------
   CREATE PRODUCT (catalog entry)
------------------------------------------ */
export const createProduct = async (req, res) => {
  try {
    const pharmacist = req.user; // from JWT middleware

    const product = new Product(req.body);
    await product.save();

    // 🔥 Save activity log
    await ActivityLog.create({
      pharmacistId: pharmacist.uid,
      pharmacistName: pharmacist.name,
      pharmacistEmail: pharmacist.email,
      area: pharmacist.area,
      action: "CREATE_PRODUCT",
      details: `Created product ${product.name}`,
      timestamp: new Date()
    });

    res.json({ success: true, product });
  } catch (err) {
    console.error("Error creating product:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -----------------------------------------
   UPDATE PRODUCT
------------------------------------------ */
export const updateProduct = async (req, res) => {
  try {
    const pharmacist = req.user;
    const { id } = req.params;

    const updated = await Product.findByIdAndUpdate(
      id,
      req.body,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 🔥 Save update log
    await ActivityLog.create({
      pharmacistId: pharmacist.uid,
      pharmacistName: pharmacist.name,
      pharmacistEmail: pharmacist.email,
      area: pharmacist.area,
      action: "UPDATE_PRODUCT",
      details: `Updated product ${updated.name}`,
      timestamp: new Date()
    });

    res.json({ success: true, updated });
  } catch (err) {
    console.error("Error updating product:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/* -----------------------------------------
   DELETE PRODUCT
------------------------------------------ */
export const deleteProduct = async (req, res) => {
  try {
    const pharmacist = req.user;
    const { id } = req.params;

    const deleted = await Product.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 🔥 Save delete log
    await ActivityLog.create({
      pharmacistId: pharmacist.uid,
      pharmacistName: pharmacist.name,
      pharmacistEmail: pharmacist.email,
      area: pharmacist.area,
      action: "DELETE_PRODUCT",
      details: `Deleted product ${deleted.name}`,
      timestamp: new Date()
    });

    res.json({ success: true, deleted });
  } catch (err) {
    console.error("Error deleting product:", err);
    res.status(500).json({ message: "Server error" });
  }
};
