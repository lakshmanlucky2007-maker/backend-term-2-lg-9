/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 3 : Auth Middleware & Access Rule Enforcement
 * Member : Parimishetti Sri Sai Ram
 * Reg No : 252U1R9119
 * File   : middleware/accessMiddleware.js
 * ============================================================================
 */

/**
 * @desc    Access Rule: Only supervisors can remove stock.
 *          Blocks any authenticated user whose role is not 'supervisor' with 403.
 */
const requireSupervisor = (req, res, next) => {
  if (!req.user || req.user.role !== 'supervisor') {
    return res.status(403).json({
      success: false,
      message:
        'Access denied: only supervisors are permitted to remove stock (Access Rule)',
    });
  }

  return next();
};

module.exports = { requireSupervisor };
