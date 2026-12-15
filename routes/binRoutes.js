/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 4 : CRUD on Main Records (Bins & Items) + Bin Capacity Limit Rule
 * Member : Pappireddy Charan Reddy
 * Reg No : 252U1R9118
 * File   : routes/binRoutes.js
 * ============================================================================
 */

const express = require('express');
const {
  createBin,
  getAllBins,
  getBinById,
  updateBin,
  deleteBin,
} = require('../controllers/binController');
const { protect } = require('../middleware/authMiddleware');
const {
  validateCreateBin,
  validateUpdateBin,
} = require('../middleware/validationMiddleware');

const router = express.Router();

// All bin routes require a valid JWT token (Role 3)
router.use(protect);

router.route('/').post(validateCreateBin, createBin).get(getAllBins);

router
  .route('/:id')
  .get(getBinById)
  .put(validateUpdateBin, updateBin)
  .delete(deleteBin);

module.exports = router;
