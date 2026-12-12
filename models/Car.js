const mongoose = require("mongoose");

const carSchema = new mongoose.Schema({
  make: { type: String, required: true, trim: true },
  model: { type: String, required: true, trim: true },
  year: { type: Number, required: true, min: 1886, max: 2100 },
  price: { type: Number, required: true, min: 0 },
  mileage: { type: Number, required: true, min: 0 },
  condition: { type: String, enum: ["New", "Used", "Certified Pre-Owned"], default: "Used" },
  description: { type: String, trim: true, maxlength: 600, default: "" },
  favorite: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model("Car", carSchema);