/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : controllers/itemController.js
 * ============================================================================
 */

const Item = require('../models/Item');
const Bin = require('../models/Bin');

/**
 * Helper to enforce the Limit Rule:
 * A bin has a capacity limit -> bin.currentLoad + addedQuantity <= bin.capacity
 */
const checkBinCapacity = (bin, addedQuantity) => {
  if (bin.currentLoad + addedQuantity > bin.capacity) {
    return {
      allowed: false,
      message: `Limit Rule violation: bin ${bin.code} capacity exceeded (currentLoad: ${bin.currentLoad}, adding: ${addedQuantity}, capacity: ${bin.capacity})`,
    };
  }
  return { allowed: true };
};

/**
 * @desc    Create a new inventory item and update target bin currentLoad
 * @route   POST /api/items
 * @access  Protected
 */
const createItem = async (req, res, next) => {
  try {
    const { sku, name, quantity = 0, bin: binId } = req.body;
    const qty = Number(quantity);

    const targetBin = await Bin.findById(binId);
    if (!targetBin) {
      return res.status(404).json({
        success: false,
        message: 'Assigned bin not found',
      });
    }

    // Enforce Limit Rule
    const capacityCheck = checkBinCapacity(targetBin, qty);
    if (!capacityCheck.allowed) {
      return res.status(400).json({
        success: false,
        message: capacityCheck.message,
      });
    }

    const item = await Item.create({
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      quantity: qty,
      bin: targetBin._id,
    });

    targetBin.currentLoad += qty;
    await targetBin.save();

    const populatedItem = await Item.findById(item._id).populate(
      'bin',
      'code location capacity currentLoad'
    );

    return res.status(201).json({
      success: true,
      message: 'Item created successfully',
      data: populatedItem,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get all inventory items with populated bin info
 * @route   GET /api/items
 * @access  Protected
 */
const getAllItems = async (req, res, next) => {
  try {
    const items = await Item.find()
      .populate('bin', 'code location capacity currentLoad')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Get a single item by ID
 * @route   GET /api/items/:id
 * @access  Protected
 */
const getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      'bin',
      'code location capacity currentLoad'
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: item,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Update item details (sku, name, quantity, or bin reassignment)
 *          Enforces Limit Rule and keeps bin.currentLoad synchronized
 * @route   PUT /api/items/:id
 * @access  Protected
 */
const updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    const { sku, name, quantity, bin: newBinId } = req.body;
    const oldQuantity = item.quantity;
    const nextQuantity = quantity !== undefined ? Number(quantity) : oldQuantity;
    const oldBinId = item.bin.toString();
    const targetBinId = newBinId ? newBinId.toString() : oldBinId;

    if (targetBinId !== oldBinId) {
      // Moving item to a different bin
      const oldBin = await Bin.findById(oldBinId);
      const newBin = await Bin.findById(targetBinId);

      if (!newBin) {
        return res.status(404).json({
          success: false,
          message: 'Target bin not found',
        });
      }

      // Enforce Limit Rule on destination bin
      const capacityCheck = checkBinCapacity(newBin, nextQuantity);
      if (!capacityCheck.allowed) {
        return res.status(400).json({
          success: false,
          message: capacityCheck.message,
        });
      }

      if (oldBin) {
        oldBin.currentLoad = Math.max(0, oldBin.currentLoad - oldQuantity);
        await oldBin.save();
      }

      newBin.currentLoad += nextQuantity;
      await newBin.save();
      item.bin = newBin._id;
    } else if (nextQuantity !== oldQuantity) {
      // Staying in the same bin, quantity changed
      const delta = nextQuantity - oldQuantity;
      const currentBin = await Bin.findById(oldBinId);
      if (!currentBin) {
        return res.status(404).json({
          success: false,
          message: 'Assigned bin not found',
        });
      }

      if (delta > 0) {
        const capacityCheck = checkBinCapacity(currentBin, delta);
        if (!capacityCheck.allowed) {
          return res.status(400).json({
            success: false,
            message: capacityCheck.message,
          });
        }
      }

      currentBin.currentLoad = Math.max(0, currentBin.currentLoad + delta);
      await currentBin.save();
    }

    if (sku !== undefined) item.sku = sku.trim().toUpperCase();
    if (name !== undefined) item.name = name.trim();
    item.quantity = nextQuantity;

    await item.save();

    const populatedItem = await Item.findById(item._id).populate(
      'bin',
      'code location capacity currentLoad'
    );

    return res.status(200).json({
      success: true,
      message: 'Item updated successfully',
      data: populatedItem,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Delete an item and release its quantity from bin.currentLoad
 * @route   DELETE /api/items/:id
 * @access  Protected
 */
const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    const bin = await Bin.findById(item.bin);
    if (bin) {
      bin.currentLoad = Math.max(0, bin.currentLoad - item.quantity);
      await bin.save();
    }

    await item.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Item deleted successfully',
      data: { id: item._id, sku: item.sku },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Add stock to an item (any logged-in user), enforcing Bin Capacity Limit Rule
 * @route   PATCH /api/items/:id/add-stock
 * @access  Protected (staff & supervisor)
 */
const addStock = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    const bin = await Bin.findById(item.bin);
    if (!bin) {
      return res.status(404).json({
        success: false,
        message: 'Assigned bin not found',
      });
    }

    // Enforce Limit Rule
    const capacityCheck = checkBinCapacity(bin, amount);
    if (!capacityCheck.allowed) {
      return res.status(400).json({
        success: false,
        message: capacityCheck.message,
      });
    }

    item.quantity += amount;
    bin.currentLoad += amount;

    await item.save();
    await bin.save();

    const populatedItem = await Item.findById(item._id).populate(
      'bin',
      'code location capacity currentLoad'
    );

    return res.status(200).json({
      success: true,
      message: `Added ${amount} unit(s) to item ${item.sku}`,
      data: populatedItem,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Remove stock from an item (supervisor only via Role 3, non-negative via Role 5)
 * @route   PATCH /api/items/:id/remove-stock
 * @access  Protected (supervisor only)
 */
const removeStock = async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    // Defensive check aligned with Role 5 Data Rule
    if (item.quantity - amount < 0) {
      return res.status(400).json({
        success: false,
        message: `Data Rule violation: stock cannot go negative (available: ${item.quantity}, requested removal: ${amount})`,
      });
    }

    const bin = await Bin.findById(item.bin);

    item.quantity -= amount;
    await item.save();

    if (bin) {
      bin.currentLoad = Math.max(0, bin.currentLoad - amount);
      await bin.save();
    }

    const populatedItem = await Item.findById(item._id).populate(
      'bin',
      'code location capacity currentLoad'
    );

    return res.status(200).json({
      success: true,
      message: `Removed ${amount} unit(s) from item ${item.sku}`,
      data: populatedItem,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createItem,
  getAllItems,
  getItemById,
  updateItem,
  deleteItem,
  addStock,
  removeStock,
};
