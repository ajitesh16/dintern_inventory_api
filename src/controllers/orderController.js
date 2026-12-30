const mongoose = require("mongoose");
const Product = require("../models/Product");
const Inventory = require("../models/Inventory");
const Order = require("../models/Order");
exports.create = async (req, res, next) => {
  const { customerName, customerEmail, items } = req.body;
  if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0)
    return res.status(400).json({ success: false, message: "customerName, customerEmail and a non-empty items array are required." });
  const normalized = new Map();
  for (const item of items) {
    const id = String(item.productId || ""); const qty = Number(item.quantity);
    if (!mongoose.isValidObjectId(id) || !Number.isInteger(qty) || qty < 1)
      return res.status(400).json({ success: false, message: "Each item needs a valid productId and positive integer quantity." });
    normalized.set(id, (normalized.get(id) || 0) + qty);
  }
  const session = await mongoose.startSession();
  try {
    let created;
    await session.withTransaction(async () => {
      const ids = [...normalized.keys()];
      const products = await Product.find({ _id: { $in: ids }, isActive: true }).session(session);
      if (products.length !== ids.length) { const e = new Error("One or more products were not found."); e.status = 404; throw e; }
      const byId = new Map(products.map(p => [String(p._id), p]));
      const orderItems = []; let totalAmount = 0;
      for (const [id, quantity] of normalized) {
        const p = byId.get(id);
        // Atomic conditional decrement. The transaction rolls back all earlier decrements if any item fails.
        const stock = await Inventory.findOneAndUpdate(
          { product: p._id, quantity: { $gte: quantity } },
          { $inc: { quantity: -quantity } }, { new: true, session, runValidators: true }
        );
        if (!stock) { const e = new Error(`Insufficient stock for ${p.name}.`); e.status = 409; throw e; }
        const lineTotal = Number((p.price * quantity).toFixed(2)); totalAmount += lineTotal;
        orderItems.push({ product: p._id, name: p.name, sku: p.sku, quantity, unitPrice: p.price, lineTotal });
      }
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      [created] = await Order.create([{ orderNumber, customerName, customerEmail, items: orderItems, totalAmount: Number(totalAmount.toFixed(2)) }], { session });
    });
    res.status(201).json({ success: true, message: "Order created and stock updated.", order: created });
  } catch (err) { if (err.code === 11000) return res.status(409).json({ success: false, message: "Order conflict. Please retry." }); next(err); }
  finally { await session.endSession(); }
};
exports.list = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const [orders, total] = await Promise.all([Order.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Order.countDocuments()]);
    res.json({ success: true, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }, orders });
  } catch (err) { next(err); }
};
exports.getOne = async (req, res, next) => {
  try { const order = await Order.findById(req.params.id).lean(); if (!order) return res.status(404).json({ success: false, message: "Order not found." }); res.json({ success: true, order }); }
  catch (err) { next(err); }
};
