/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : models/Item.js
 * ============================================================================
 */

const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'Item SKU is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Item quantity cannot be negative'],
    },
    bin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bin',
      required: [true, 'Assigned bin is required'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Item', itemSchema);
