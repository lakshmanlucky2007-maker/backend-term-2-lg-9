/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 3 : Auth Middleware & Access Rule Enforcement
 * Member : Parimishetti Sri Sai Ram
 * Reg No : 252U1R9119
 * File   : middleware/authMiddleware.js
 * ============================================================================
 */

const jwt = require('jsonwebtoken');

/**
 * @desc    Verify Bearer JWT token and attach decoded payload to req.user
 */
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: missing or malformed Bearer token',
    });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: token not provided',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role,
      email: decoded.email,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: invalid or expired token',
    });
  }
};

module.exports = { protect };
