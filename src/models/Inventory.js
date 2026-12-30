const mongoose = require("mongoose");
const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, unique: true },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  reserved: { type: Number, required: true, min: 0, default: 0 }
}, { timestamps: true });
inventorySchema.virtual("available").get(function () { return this.quantity - this.reserved; });
module.exports = mongoose.model("Inventory", inventorySchema);
