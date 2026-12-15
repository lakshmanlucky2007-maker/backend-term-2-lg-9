/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 1 : Server Setup, MongoDB Connection, User Model & Registration
 * Member : Patchigolla Lakshman
 * Reg No : 252U1R9120
 * File   : routes/registerRoutes.js
 * ============================================================================
 */

const express = require('express');
const { registerUser } = require('../controllers/registerController');
const { validateRegister } = require('../middleware/validationMiddleware');

const router = express.Router();

// POST /api/auth/register
router.post('/register', validateRegister, registerUser);

module.exports = router;
