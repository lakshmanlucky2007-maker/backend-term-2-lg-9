/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 2 : User Login & JWT Token Generation
 * Member : Neeradi Pranitha
 * Reg No : 252U1R9110
 * File   : routes/loginRoutes.js
 * ============================================================================
 */

const express = require('express');
const { loginUser } = require('../controllers/loginController');
const { validateLogin } = require('../middleware/validationMiddleware');

const router = express.Router();

// POST /api/auth/login
router.post('/login', validateLogin, loginUser);

module.exports = router;
