/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Role 1 : Server Setup, MongoDB Connection, User Model & Registration
 * Member : Patchigolla Lakshman
 * Reg No : 252U1R9120
 * File   : app.js
 * ============================================================================
 */

const express = require('express');
const cors = require('cors');

// Modular Route Imports (Roles 1, 2, 4)
const registerRoutes = require('./routes/registerRoutes'); // Role 1
const loginRoutes = require('./routes/loginRoutes'); // Role 2
const binRoutes = require('./routes/binRoutes'); // Role 4
const itemRoutes = require('./routes/itemRoutes'); // Role 4

// Centralized Error Handling Middleware (Role 5)
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Core Middleware
app.use(cors());
app.use(express.json());

// Health Check Route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    project: 'LG9 — Warehouse Inventory Backend (Brief 33)',
    status: 'running',
    timestamp: new Date().toISOString(),
  });
});

// Mount Modular Routes
app.use('/api/auth', registerRoutes); // Role 1: POST /api/auth/register
app.use('/api/auth', loginRoutes); // Role 2: POST /api/auth/login
app.use('/api/bins', binRoutes); // Role 4: /api/bins CRUD
app.use('/api/items', itemRoutes); // Role 4: /api/items CRUD & stock operations

// Error Handling Middleware (Role 5)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
