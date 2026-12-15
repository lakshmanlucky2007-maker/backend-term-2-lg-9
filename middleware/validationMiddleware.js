/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 5 : Validation, Error Handling, Data Rule, Postman & Documentation
 * Member : Patha Srinidhi
 * Reg No : 252U1R9121
 * File   : middleware/validationMiddleware.js
 * ============================================================================
 */

const mongoose = require('mongoose');
const Item = require('../models/Item');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const badRequest = (res, message) =>
  res.status(400).json({ success: false, message });

/**
 * Validate POST /api/auth/register
 */
const validateRegister = (req, res, next) => {
  const { name, email, password, role } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return badRequest(res, 'Validation error: name is required');
  }
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return badRequest(res, 'Validation error: a valid email is required');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    return badRequest(
      res,
      'Validation error: password must be at least 6 characters long'
    );
  }
  if (role !== undefined && !['staff', 'supervisor'].includes(role)) {
    return badRequest(
      res,
      "Validation error: role must be either 'staff' or 'supervisor'"
    );
  }

  return next();
};

/**
 * Validate POST /api/auth/login
 */
const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return badRequest(res, 'Validation error: a valid email is required');
  }
  if (!password || typeof password !== 'string') {
    return badRequest(res, 'Validation error: password is required');
  }

  return next();
};

/**
 * Validate POST /api/bins
 */
const validateCreateBin = (req, res, next) => {
  const { code, location, capacity } = req.body || {};

  if (!code || typeof code !== 'string' || !code.trim()) {
    return badRequest(res, 'Validation error: bin code is required');
  }
  if (!location || typeof location !== 'string' || !location.trim()) {
    return badRequest(res, 'Validation error: bin location is required');
  }
  if (
    capacity === undefined ||
    typeof Number(capacity) !== 'number' ||
    Number.isNaN(Number(capacity)) ||
    !Number.isFinite(Number(capacity)) ||
    Number(capacity) < 1
  ) {
    return badRequest(
      res,
      'Validation error: bin capacity must be a number of at least 1'
    );
  }

  return next();
};

/**
 * Validate PUT /api/bins/:id
 */
const validateUpdateBin = (req, res, next) => {
  const { code, location, capacity } = req.body || {};

  if (code === undefined && location === undefined && capacity === undefined) {
    return badRequest(
      res,
      'Validation error: provide at least one field (code, location, or capacity) to update'
    );
  }
  if (code !== undefined && (typeof code !== 'string' || !code.trim())) {
    return badRequest(res, 'Validation error: bin code must be a non-empty string');
  }
  if (
    location !== undefined &&
    (typeof location !== 'string' || !location.trim())
  ) {
    return badRequest(
      res,
      'Validation error: bin location must be a non-empty string'
    );
  }
  if (
    capacity !== undefined &&
    (Number.isNaN(Number(capacity)) ||
      !Number.isFinite(Number(capacity)) ||
      Number(capacity) < 1)
  ) {
    return badRequest(
      res,
      'Validation error: bin capacity must be a number of at least 1'
    );
  }

  return next();
};

/**
 * Validate POST /api/items
 * Enforces Data Rule: initial item quantity cannot be negative (< 0)
 */
const validateCreateItem = (req, res, next) => {
  const { sku, name, quantity, bin } = req.body || {};

  if (!sku || typeof sku !== 'string' || !sku.trim()) {
    return badRequest(res, 'Validation error: item sku is required');
  }
  if (!name || typeof name !== 'string' || !name.trim()) {
    return badRequest(res, 'Validation error: item name is required');
  }
  if (!bin || !mongoose.Types.ObjectId.isValid(bin)) {
    return badRequest(res, 'Validation error: a valid bin ObjectId is required');
  }
  if (quantity !== undefined) {
    const qty = Number(quantity);
    if (Number.isNaN(qty) || !Number.isFinite(qty)) {
      return badRequest(res, 'Validation error: quantity must be a valid number');
    }
    if (qty < 0) {
      return badRequest(
        res,
        'Data Rule violation: stock cannot go negative (initial quantity must be >= 0)'
      );
    }
  }

  return next();
};

/**
 * Validate PUT /api/items/:id
 * Enforces Data Rule: updated item quantity cannot be negative (< 0)
 */
const validateUpdateItem = (req, res, next) => {
  const { sku, name, quantity, bin } = req.body || {};

  if (
    sku === undefined &&
    name === undefined &&
    quantity === undefined &&
    bin === undefined
  ) {
    return badRequest(
      res,
      'Validation error: provide at least one field (sku, name, quantity, or bin) to update'
    );
  }
  if (sku !== undefined && (typeof sku !== 'string' || !sku.trim())) {
    return badRequest(res, 'Validation error: sku must be a non-empty string');
  }
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return badRequest(res, 'Validation error: name must be a non-empty string');
  }
  if (bin !== undefined && !mongoose.Types.ObjectId.isValid(bin)) {
    return badRequest(res, 'Validation error: bin must be a valid ObjectId');
  }
  if (quantity !== undefined) {
    const qty = Number(quantity);
    if (Number.isNaN(qty) || !Number.isFinite(qty)) {
      return badRequest(res, 'Validation error: quantity must be a valid number');
    }
    if (qty < 0) {
      return badRequest(
        res,
        'Data Rule violation: stock cannot go negative (quantity must be >= 0)'
      );
    }
  }

  return next();
};

/**
 * Validate PATCH /api/items/:id/add-stock and /remove-stock
 * Enforces Data Rule: stock adjustment amount must be > 0
 */
const validateStockAdjustment = (req, res, next) => {
  const { amount } = req.body || {};
  const numericAmount = Number(amount);

  if (
    amount === undefined ||
    Number.isNaN(numericAmount) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    return badRequest(
      res,
      'Data Rule violation: stock adjustment amount must be a positive number (> 0)'
    );
  }

  return next();
};

/**
 * Enforce Data Rule on PATCH /api/items/:id/remove-stock:
 * Stock cannot go negative (item.quantity - amount < 0 is rejected with 400)
 */
const enforceNoNegativeStock = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return badRequest(res, 'Validation error: invalid item ID format');
    }

    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found',
      });
    }

    const amount = Number(req.body.amount);
    if (item.quantity - amount < 0) {
      return badRequest(
        res,
        `Data Rule violation: stock cannot go negative (available: ${item.quantity}, requested removal: ${amount})`
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  validateRegister,
  validateLogin,
  validateCreateBin,
  validateUpdateBin,
  validateCreateItem,
  validateUpdateItem,
  validateStockAdjustment,
  enforceNoNegativeStock,
};
