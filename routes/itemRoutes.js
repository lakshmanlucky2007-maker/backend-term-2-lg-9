/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : routes/itemRoutes.js
 * ============================================================================
 */

const express = require('express');
const {
  createItem,
  getAllItems,
  getItemById,
  updateItem,
  deleteItem,
  addStock,
  removeStock,
} = require('../controllers/itemController');
const { protect } = require('../middleware/authMiddleware');
const { requireSupervisor } = require('../middleware/accessMiddleware');
const {
  validateCreateItem,
  validateUpdateItem,
  validateStockAdjustment,
  enforceNoNegativeStock,
} = require('../middleware/validationMiddleware');

const router = express.Router();

// All item routes require a valid JWT token (Role 3)
router.use(protect);

router.route('/').post(validateCreateItem, createItem).get(getAllItems);

router
  .route('/:id')
  .get(getItemById)
  .put(validateUpdateItem, updateItem)
  .delete(deleteItem);

// Stock operations
router.patch('/:id/add-stock', validateStockAdjustment, addStock);

// Access Rule (Role 3: requireSupervisor) + Data Rule (Role 5: enforceNoNegativeStock)
router.patch(
  '/:id/remove-stock',
  requireSupervisor,
  validateStockAdjustment,
  enforceNoNegativeStock,
  removeStock
);

module.exports = router;
