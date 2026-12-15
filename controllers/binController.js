/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : controllers/binController.js
 * ============================================================================
 */

const Bin = require('../models/Bin');
const Item = require('../models/Item');

/**
 * @desc    Create a new warehouse bin
 * @route   POST /api/bins
 * @access  Protected
 */
const createBin = async (req, res, next) => {
  try {
    const { code, location, capacity } = req.body;

    const bin = await Bin.create({
      code: code.trim().toUpperCase(),
      location: location.trim(),
      capacity: Number(capacity),
      currentLoad: 0,
    });

    return res.status(201).json({
      success: true,
      message: 'Bin created successfully',
      data: bin,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all warehouse bins
 * @route   GET /api/bins
 * @access  Protected
 */
const getAllBins = async (req, res, next) => {
  try {
    const bins = await Bin.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: bins.length,
      data: bins,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single bin by ID
 * @route   GET /api/bins/:id
 * @access  Protected
 */
const getBinById = async (req, res, next) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({
        success: false,
        message: 'Bin not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: bin,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update a bin's code, location, or capacity
 * @route   PUT /api/bins/:id
 * @access  Protected
 */
const updateBin = async (req, res, next) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({
        success: false,
        message: 'Bin not found',
      });
    }

    const { code, location, capacity } = req.body;

    if (capacity !== undefined) {
      const newCapacity = Number(capacity);
      if (newCapacity < bin.currentLoad) {
        return res.status(400).json({
          success: false,
          message: `Limit Rule violation: new capacity (${newCapacity}) cannot be less than current bin load (${bin.currentLoad})`,
        });
      }
      bin.capacity = newCapacity;
    }

    if (code !== undefined) bin.code = code.trim().toUpperCase();
    if (location !== undefined) bin.location = location.trim();

    const updatedBin = await bin.save();

    return res.status(200).json({
      success: true,
      message: 'Bin updated successfully',
      data: updatedBin,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete a bin (only if no items are currently assigned to it)
 * @route   DELETE /api/bins/:id
 * @access  Protected
 */
const deleteBin = async (req, res, next) => {
  try {
    const bin = await Bin.findById(req.params.id);
    if (!bin) {
      return res.status(404).json({
        success: false,
        message: 'Bin not found',
      });
    }

    const assignedItemsCount = await Item.countDocuments({ bin: bin._id });
    if (assignedItemsCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete bin ${bin.code}: ${assignedItemsCount} item(s) are still assigned to it`,
      });
    }

    await bin.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Bin deleted successfully',
      data: { id: bin._id, code: bin.code },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBin,
  getAllBins,
  getBinById,
  updateBin,
  deleteBin,
};
