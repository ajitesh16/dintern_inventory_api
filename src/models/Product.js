const mongoose = require("mongoose");
const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
  description: { type: String, default: "", maxlength: 1000 },
  category: { type: String, default: "General", trim: true },
  price: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
productSchema.index({ name: "text", description: "text", sku: "text" });
module.exports = mongoose.model("Product", productSchema);
