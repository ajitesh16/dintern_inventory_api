const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
exports.create = async (req, res, next) => {
  try {
    const { name, sku, description, category, price, quantity = 0 } = req.body;
    if (!name || !sku || price === undefined || !Number.isFinite(Number(price)) || Number(price) < 0 || !Number.isInteger(Number(quantity)) || Number(quantity) < 0)
      return res.status(400).json({ success: false, message: "name, sku, non-negative price and non-negative integer quantity are required." });
    const product = await Product.create({ name, sku, description, category, price: Number(price) });
    const inventory = await Inventory.create({ product: product._id, quantity: Number(quantity) });
    res.status(201).json({ success: true, product, inventory });
  } catch (err) { if (err.code === 11000) return res.status(409).json({ success: false, message: "SKU already exists." }); next(err); }
};
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filter = { isActive: true };
    if (req.query.category) filter.category = new RegExp(req.query.category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (req.query.search) filter.$text = { $search: req.query.search };
    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter)
    ]);
    const ids = products.map(p => p._id);
    const stocks = await Inventory.find({ product: { $in: ids } }).lean();
    const stockMap = new Map(stocks.map(s => [String(s.product), s]));
    res.json({ success: true, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, products: products.map(p => { const s = stockMap.get(String(p._id)); return { ...p, inventory: s ? { quantity: s.quantity, reserved: s.reserved, available: s.quantity - s.reserved } : null }; }) });
  } catch (err) { next(err); }
};
exports.getOne = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    const inventory = await Inventory.findOne({ product: product._id }).lean();
    res.json({ success: true, product, inventory: inventory && { ...inventory, available: inventory.quantity - inventory.reserved } });
  } catch (err) { next(err); }
};
