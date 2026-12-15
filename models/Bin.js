/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : models/Bin.js
 * ============================================================================
 */

const mongoose = require('mongoose');

const binSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Bin code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    location: {
      type: String,
      required: [true, 'Bin location is required'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Bin capacity is required'],
      min: [1, 'Bin capacity must be at least 1'],
    },
    currentLoad: {
      type: Number,
      default: 0,
      min: [0, 'Current load cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Bin', binSchema);
