const Inventory = require("../models/Inventory");
const Product = require("../models/Product");
exports.getAll = async (req, res, next) => {
  try {
    const rows = await Inventory.find().populate("product", "name sku category price").sort({ updatedAt: -1 }).lean();
    res.json({ success: true, count: rows.length, inventory: rows.map(x => ({ ...x, available: x.quantity - x.reserved })) });
  } catch (err) { next(err); }
};
exports.adjust = async (req, res, next) => {
  try {
    const delta = Number(req.body.quantityChange);
    if (!Number.isInteger(delta) || delta === 0) return res.status(400).json({ success: false, message: "quantityChange must be a non-zero integer." });
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    // Conditional atomic update prevents stock from ever becoming negative.
    const updated = await Inventory.findOneAndUpdate(
      { product: product._id, quantity: { $gte: Math.max(0, -delta) } },
      { $inc: { quantity: delta } }, { new: true, runValidators: true }
    );
    if (!updated) return res.status(409).json({ success: false, message: "Insufficient stock or inventory record not found." });
    res.json({ success: true, inventory: { ...updated.toObject(), available: updated.quantity - updated.reserved } });
  } catch (err) { next(err); }
};
