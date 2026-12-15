/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Backend (Brief 33)
 * Automated Live Verification & HTML Test Report Generator
 * File   : scripts/verify.js
 * ============================================================================
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Bin = require('../models/Bin');
const Item = require('../models/Item');

const PORT = process.env.PORT || 5000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

const results = [];

const escapeHtml = (str) =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const isServerUp = async () => {
  try {
    const res = await fetch(`${BASE_URL}/`);
    return res.ok;
  } catch {
    return false;
  }
};

const apiRequest = async ({ method, endpoint, token, body }) => {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const startedAt = Date.now();
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const durationMs = Date.now() - startedAt;

  let data;
  try {
    data = await response.json();
  } catch {
    data = { raw: await response.text() };
  }

  return {
    status: response.status,
    data,
    durationMs,
  };
};

const recordTest = ({
  id,
  checkpoint,
  section,
  role,
  title,
  method,
  endpoint,
  payload,
  expectedStatus,
  actualStatus,
  response,
  passed,
  note,
  durationMs = 0,
}) => {
  results.push({
    id,
    checkpoint,
    section,
    role,
    title,
    method,
    endpoint,
    payload,
    expectedStatus,
    actualStatus,
    response,
    passed,
    note,
    durationMs,
  });

  const badge = passed ? 'PASS' : 'FAIL';
  console.log(
    `[${badge}] [${checkpoint}] ${title} -> HTTP ${actualStatus} (expected ${expectedStatus})${
      note ? ` | ${note}` : ''
    }`
  );
};

const generateHtmlReport = (allResults, generatedAt) => {
  const total = allResults.length;
  const passedCount = allResults.filter((r) => r.passed).length;
  const failedCount = total - passedCount;

  const checkpoints = [
    {
      key: 'Checkpoint 1',
      role: 'Role 1 — Patchigolla Lakshman (252U1R9120)',
      desc: 'Server, MongoDB Atlas, Register & bcrypt Password Hashing',
    },
    {
      key: 'Checkpoint 2',
      role: 'Role 2 — Neeradi Pranitha (252U1R9110)',
      desc: 'User Login & Signed JWT Token Generation',
    },
    {
      key: 'Checkpoint 3',
      role: 'Role 3 — Parimishetti Sri Sai Ram (252U1R9119)',
      desc: 'Auth Middleware (401) & Access Rule (403 for Staff)',
    },
    {
      key: 'Checkpoint 4',
      role: 'Role 4 — Pappireddy Charan Reddy (252U1R9118)',
      desc: 'Bins & Items CRUD + Bin Capacity Limit Rule (400)',
    },
    {
      key: 'Checkpoint 5',
      role: 'Role 5 — Patha Srinidhi (252U1R9121)',
      desc: 'Validation, Error Handling & Non-Negative Stock Data Rule (400)',
    },
  ];

  const checkpointSummaryHtml = checkpoints
    .map((cp) => {
      const cpTests = allResults.filter((r) => r.checkpoint === cp.key);
      const cpPass = cpTests.filter((r) => r.passed).length;
      const ok = cpTests.length > 0 && cpPass === cpTests.length;
      return `
        <div class="cp-card ${ok ? 'cp-pass' : 'cp-fail'}">
          <div class="cp-top">
            <span class="cp-badge">${cp.key}</span>
            <span class="status-pill ${ok ? 'pill-pass' : 'pill-fail'}">${
              ok ? 'PASSED' : 'FAILED'
            } (${cpPass}/${cpTests.length})</span>
          </div>
          <div class="cp-role">${escapeHtml(cp.role)}</div>
          <div class="cp-desc">${escapeHtml(cp.desc)}</div>
        </div>
      `;
    })
    .join('');

  const renderCards = (items) =>
    items
      .map(
        (r) => `
      <div class="test-card ${r.passed ? 'border-pass' : 'border-fail'}">
        <div class="test-header">
          <div class="test-title-group">
            <span class="method-badge method-${r.method.toLowerCase()}">${r.method}</span>
            <code class="endpoint">${escapeHtml(r.endpoint)}</code>
            <span class="test-title">${escapeHtml(r.title)}</span>
          </div>
          <div class="test-meta">
            <span class="cp-tag">${escapeHtml(r.checkpoint)}</span>
            <span class="http-badge ${r.passed ? 'http-pass' : 'http-fail'}">HTTP ${r.actualStatus}</span>
            <span class="status-pill ${r.passed ? 'pill-pass' : 'pill-fail'}">${
              r.passed ? 'PASS' : 'FAIL'
            }</span>
          </div>
        </div>
        ${r.note ? `<div class="test-note">${escapeHtml(r.note)}</div>` : ''}
        <div class="payload-grid">
          <div class="code-box">
            <div class="code-label">Request Payload</div>
            <pre>${escapeHtml(
              r.payload !== undefined ? JSON.stringify(r.payload, null, 2) : '(No request body)'
            )}</pre>
          </div>
          <div class="code-box">
            <div class="code-label">Response JSON (${r.durationMs} ms)</div>
            <pre>${escapeHtml(JSON.stringify(r.response, null, 2))}</pre>
          </div>
        </div>
      </div>
    `
      )
      .join('');

  const authAccessTests = allResults.filter((r) => r.section === 'auth-access');
  const crudRulesTests = allResults.filter((r) => r.section === 'crud-rules');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LG9 Warehouse Inventory — Live Verification Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      line-height: 1.5;
    }
    .container {
      max-width: 1240px;
      margin: 0 auto;
      padding: 28px 24px 60px;
    }
    .hero {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 28px 32px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
    }
    .hero h1 {
      margin: 0 0 6px;
      font-size: 26px;
      color: #f8fafc;
      letter-spacing: -0.3px;
    }
    .hero p {
      margin: 0;
      color: #94a3b8;
      font-size: 14px;
    }
    .stats {
      display: flex;
      gap: 14px;
    }
    .stat-box {
      background: #0b1220;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 12px 20px;
      text-align: center;
      min-width: 110px;
    }
    .stat-num {
      font-size: 24px;
      font-weight: 700;
      color: #38bdf8;
    }
    .stat-num.green { color: #22c55e; }
    .stat-num.red { color: #ef4444; }
    .stat-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      color: #94a3b8;
    }
    .section-heading {
      margin: 34px 0 14px;
      padding-bottom: 8px;
      border-bottom: 1px solid #334155;
      font-size: 20px;
      color: #f8fafc;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .section-sub {
      font-size: 13px;
      color: #94a3b8;
      font-weight: 400;
    }
    .cp-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 14px;
    }
    .cp-card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 16px;
    }
    .cp-card.cp-pass { border-top: 3px solid #22c55e; }
    .cp-card.cp-fail { border-top: 3px solid #ef4444; }
    .cp-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .cp-badge {
      font-weight: 700;
      font-size: 13px;
      color: #38bdf8;
    }
    .cp-role {
      font-size: 13px;
      font-weight: 600;
      color: #f1f5f9;
      margin-bottom: 4px;
    }
    .cp-desc {
      font-size: 12px;
      color: #94a3b8;
    }
    .status-pill {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      letter-spacing: 0.5px;
    }
    .pill-pass { background: rgba(34,197,94,0.16); color: #4ade80; border: 1px solid rgba(34,197,94,0.35); }
    .pill-fail { background: rgba(239,68,68,0.16); color: #f87171; border: 1px solid rgba(239,68,68,0.35); }
    .test-card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 12px;
      padding: 14px 16px;
      margin-bottom: 14px;
    }
    .border-pass { border-left: 4px solid #22c55e; }
    .border-fail { border-left: 4px solid #ef4444; }
    .test-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 8px;
    }
    .test-title-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .test-meta {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .method-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      letter-spacing: 0.5px;
    }
    .method-get { background: #0369a1; color: #e0f2fe; }
    .method-post { background: #15803d; color: #dcfce7; }
    .method-put { background: #b45309; color: #fef3c7; }
    .method-patch { background: #6d28d9; color: #ede9fe; }
    .method-delete { background: #b91c1c; color: #fee2e2; }
    .method-db { background: #0f766e; color: #ccfbf1; }
    .endpoint {
      background: #0f172a;
      color: #7dd3fc;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 12px;
    }
    .test-title {
      font-weight: 600;
      color: #f8fafc;
      font-size: 14px;
    }
    .cp-tag {
      font-size: 11px;
      color: #cbd5e1;
      background: #0f172a;
      padding: 3px 8px;
      border-radius: 6px;
      border: 1px solid #334155;
    }
    .http-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .http-pass { background: #14532d; color: #86efac; }
    .http-fail { background: #7f1d1d; color: #fecaca; }
    .test-note {
      font-size: 12px;
      color: #93c5fd;
      margin-bottom: 8px;
    }
    .payload-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .code-box {
      background: #0b1220;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 10px 12px;
      overflow: hidden;
    }
    .code-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #64748b;
      margin-bottom: 6px;
      font-weight: 700;
    }
    pre {
      margin: 0;
      font-family: 'Cascadia Code', Consolas, monospace;
      font-size: 11.5px;
      color: #cbd5e1;
      white-space: pre-wrap;
      word-break: break-word;
      max-height: 190px;
      overflow: auto;
    }
  </style>
</head>
<body>
  <div class="container">
    <section id="summary-section">
      <div class="hero">
        <div>
          <h1>LG9 — Warehouse Inventory Backend (Brief 33)</h1>
          <p>Live End-to-End Verification against MongoDB Atlas &bull; Generated: ${escapeHtml(generatedAt)}</p>
        </div>
        <div class="stats">
          <div class="stat-box">
            <div class="stat-num">${total}</div>
            <div class="stat-label">Total Checks</div>
          </div>
          <div class="stat-box">
            <div class="stat-num green">${passedCount}</div>
            <div class="stat-label">Passed</div>
          </div>
          <div class="stat-box">
            <div class="stat-num ${failedCount === 0 ? 'green' : 'red'}">${failedCount}</div>
            <div class="stat-label">Failed</div>
          </div>
        </div>
      </div>

      <h2 class="section-heading">
        <span>All 5 Checkpoints Summary</span>
        <span class="section-sub">Node.js + Express + MongoDB Atlas (Mongoose)</span>
      </h2>
      <div class="cp-grid">
        ${checkpointSummaryHtml}
      </div>
    </section>

    <section id="auth-access-section">
      <h2 class="section-heading">
        <span>Authentication, Password Hashing, JWT &amp; Access Rule</span>
        <span class="section-sub">Checkpoints 1, 2 &amp; 3 (Roles 1, 2 &amp; 3)</span>
      </h2>
      ${renderCards(authAccessTests)}
    </section>

    <section id="crud-rules-section">
      <h2 class="section-heading">
        <span>Bins &amp; Items CRUD, Limit Rule &amp; Data Rule</span>
        <span class="section-sub">Checkpoints 4 &amp; 5 (Roles 4 &amp; 5)</span>
      </h2>
      ${renderCards(crudRulesTests)}
    </section>
  </div>
  <script>
    (function () {
      const view = new URLSearchParams(window.location.search).get('view');
      if (!view) return;
      const summary = document.getElementById('summary-section');
      const auth = document.getElementById('auth-access-section');
      const crud = document.getElementById('crud-rules-section');
      if (view === 'summary') {
        auth.style.display = 'none';
        crud.style.display = 'none';
      } else if (view === 'auth') {
        summary.style.display = 'none';
        crud.style.display = 'none';
      } else if (view === 'crud') {
        summary.style.display = 'none';
        auth.style.display = 'none';
      }
    })();
  </script>
</body>
</html>`;
};

const runVerification = async () => {
  let localServer = null;

  await connectDB();

  const alreadyRunning = await isServerUp();
  if (!alreadyRunning) {
    localServer = http.createServer(app);
    await new Promise((resolve) => localServer.listen(PORT, resolve));
    console.log(`[Verify] Started local server on ${BASE_URL}`);
  } else {
    console.log(`[Verify] Connected to running server on ${BASE_URL}`);
  }

  const runId = Date.now().toString().slice(-6);
  const staffEmail = `staff.verify.${runId}@lg9warehouse.com`;
  const supervisorEmail = `supervisor.verify.${runId}@lg9warehouse.com`;
  const binCode = `BIN-V${runId}`;
  const itemSku = `SKU-V${runId}`;

  let staffToken = '';
  let supervisorToken = '';
  let binId = '';
  let itemId = '';

  try {
    // ------------------------------------------------------------------------
    // CHECKPOINT 1: Server Health, Register & Bcrypt Password Hashing (Role 1)
    // ------------------------------------------------------------------------
    const health = await apiRequest({ method: 'GET', endpoint: '/' });
    recordTest({
      id: 'CP1-0',
      checkpoint: 'Checkpoint 1',
      section: 'auth-access',
      role: 'Role 1',
      title: 'Health Check (GET /)',
      method: 'GET',
      endpoint: '/',
      expectedStatus: 200,
      actualStatus: health.status,
      response: health.data,
      passed: health.status === 200 && health.data.success === true,
      durationMs: health.durationMs,
    });

    const staffRegPayload = {
      name: 'Verify Staff',
      email: staffEmail,
      password: 'StaffPassword@123',
      role: 'staff',
    };
    const staffReg = await apiRequest({
      method: 'POST',
      endpoint: '/api/auth/register',
      body: staffRegPayload,
    });
    recordTest({
      id: 'CP1-1',
      checkpoint: 'Checkpoint 1',
      section: 'auth-access',
      role: 'Role 1',
      title: 'Register Staff User',
      method: 'POST',
      endpoint: '/api/auth/register',
      payload: staffRegPayload,
      expectedStatus: 201,
      actualStatus: staffReg.status,
      response: staffReg.data,
      passed:
        staffReg.status === 201 &&
        staffReg.data.success === true &&
        staffReg.data.user &&
        staffReg.data.user.password === undefined,
      note: 'Response omits password field',
      durationMs: staffReg.durationMs,
    });

    const supRegPayload = {
      name: 'Verify Supervisor',
      email: supervisorEmail,
      password: 'SuperPassword@123',
      role: 'supervisor',
    };
    const supReg = await apiRequest({
      method: 'POST',
      endpoint: '/api/auth/register',
      body: supRegPayload,
    });
    recordTest({
      id: 'CP1-2',
      checkpoint: 'Checkpoint 1',
      section: 'auth-access',
      role: 'Role 1',
      title: 'Register Supervisor User',
      method: 'POST',
      endpoint: '/api/auth/register',
      payload: supRegPayload,
      expectedStatus: 201,
      actualStatus: supReg.status,
      response: supReg.data,
      passed:
        supReg.status === 201 &&
        supReg.data.user &&
        supReg.data.user.role === 'supervisor',
      durationMs: supReg.durationMs,
    });

    const dupReg = await apiRequest({
      method: 'POST',
      endpoint: '/api/auth/register',
      body: staffRegPayload,
    });
    recordTest({
      id: 'CP1-3',
      checkpoint: 'Checkpoint 1',
      section: 'auth-access',
      role: 'Role 1',
      title: 'Reject Duplicate Email Registration',
      method: 'POST',
      endpoint: '/api/auth/register',
      payload: staffRegPayload,
      expectedStatus: 409,
      actualStatus: dupReg.status,
      response: dupReg.data,
      passed: dupReg.status === 409 && dupReg.data.success === false,
      durationMs: dupReg.durationMs,
    });

    // Direct MongoDB Atlas verification for bcrypt hash
    const dbStaffUser = await User.findOne({ email: staffEmail });
    const isBcryptHash =
      Boolean(dbStaffUser) &&
      /^\$2[aby]\$10\$/.test(dbStaffUser.password) &&
      dbStaffUser.password !== staffRegPayload.password &&
      (await bcrypt.compare(staffRegPayload.password, dbStaffUser.password));
    recordTest({
      id: 'CP1-4',
      checkpoint: 'Checkpoint 1',
      section: 'auth-access',
      role: 'Role 1',
      title: 'Verify Password Stored as Bcrypt Hash in MongoDB Atlas',
      method: 'DB',
      endpoint: 'mongodb://warehouse_inventory.users',
      payload: { email: staffEmail },
      expectedStatus: 200,
      actualStatus: isBcryptHash ? 200 : 500,
      response: {
        email: dbStaffUser ? dbStaffUser.email : null,
        storedPasswordPrefix: dbStaffUser ? dbStaffUser.password.slice(0, 29) + '...' : null,
        bcryptHashValid: isBcryptHash,
      },
      passed: isBcryptHash,
      note: 'Confirmed salt rounds = 10 ($2a$10$ / $2b$10$) and bcrypt.compare() === true',
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 2: Login & JWT Generation (Role 2)
    // ------------------------------------------------------------------------
    const staffLoginPayload = {
      email: staffEmail,
      password: staffRegPayload.password,
    };
    const staffLogin = await apiRequest({
      method: 'POST',
      endpoint: '/api/auth/login',
      body: staffLoginPayload,
    });
    staffToken = staffLogin.data.token || '';
    const decodedStaff = staffToken ? jwt.verify(staffToken, process.env.JWT_SECRET) : null;
    recordTest({
      id: 'CP2-1',
      checkpoint: 'Checkpoint 2',
      section: 'auth-access',
      role: 'Role 2',
      title: 'Login Staff & Verify Signed JWT',
      method: 'POST',
      endpoint: '/api/auth/login',
      payload: staffLoginPayload,
      expectedStatus: 200,
      actualStatus: staffLogin.status,
      response: {
        ...staffLogin.data,
        token: staffToken ? `${staffToken.slice(0, 32)}...` : null,
        decodedJwtPayload: decodedStaff
          ? { id: decodedStaff.id, role: decodedStaff.role, email: decodedStaff.email }
          : null,
      },
      passed:
        staffLogin.status === 200 &&
        Boolean(decodedStaff) &&
        decodedStaff.role === 'staff' &&
        decodedStaff.email === staffEmail,
      durationMs: staffLogin.durationMs,
    });

    const supLoginPayload = {
      email: supervisorEmail,
      password: supRegPayload.password,
    };
    const supLogin = await apiRequest({
      method: 'POST',
      endpoint: '/api/auth/login',
      body: supLoginPayload,
    });
    supervisorToken = supLogin.data.token || '';
    const decodedSup = supervisorToken
      ? jwt.verify(supervisorToken, process.env.JWT_SECRET)
      : null;
    recordTest({
      id: 'CP2-2',
      checkpoint: 'Checkpoint 2',
      section: 'auth-access',
      role: 'Role 2',
      title: 'Login Supervisor & Verify Signed JWT',
      method: 'POST',
      endpoint: '/api/auth/login',
      payload: supLoginPayload,
      expectedStatus: 200,
      actualStatus: supLogin.status,
      response: {
        ...supLogin.data,
        token: supervisorToken ? `${supervisorToken.slice(0, 32)}...` : null,
        decodedJwtPayload: decodedSup
          ? { id: decodedSup.id, role: decodedSup.role, email: decodedSup.email }
          : null,
      },
      passed:
        supLogin.status === 200 &&
        Boolean(decodedSup) &&
        decodedSup.role === 'supervisor',
      durationMs: supLogin.durationMs,
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 3 (Part A): Auth Middleware (Role 3)
    // ------------------------------------------------------------------------
    const noTokenRes = await apiRequest({ method: 'GET', endpoint: '/api/bins' });
    recordTest({
      id: 'CP3-1',
      checkpoint: 'Checkpoint 3',
      section: 'auth-access',
      role: 'Role 3',
      title: 'Protected Route Without Token Returns 401',
      method: 'GET',
      endpoint: '/api/bins',
      expectedStatus: 401,
      actualStatus: noTokenRes.status,
      response: noTokenRes.data,
      passed: noTokenRes.status === 401 && noTokenRes.data.success === false,
      durationMs: noTokenRes.durationMs,
    });

    const withTokenRes = await apiRequest({
      method: 'GET',
      endpoint: '/api/bins',
      token: staffToken,
    });
    recordTest({
      id: 'CP3-2',
      checkpoint: 'Checkpoint 3',
      section: 'auth-access',
      role: 'Role 3',
      title: 'Protected Route With Valid Bearer Token Returns 200',
      method: 'GET',
      endpoint: '/api/bins',
      expectedStatus: 200,
      actualStatus: withTokenRes.status,
      response: { success: withTokenRes.data.success, count: withTokenRes.data.count },
      passed: withTokenRes.status === 200 && withTokenRes.data.success === true,
      durationMs: withTokenRes.durationMs,
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 4: CRUD on Bins & Items + Limit Rule (Role 4)
    // ------------------------------------------------------------------------
    const createBinPayload = {
      code: binCode,
      location: 'Aisle 3, Rack B',
      capacity: 10,
    };
    const createBinRes = await apiRequest({
      method: 'POST',
      endpoint: '/api/bins',
      token: supervisorToken,
      body: createBinPayload,
    });
    binId = createBinRes.data.data ? createBinRes.data.data._id : '';
    recordTest({
      id: 'CP4-1',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Create Bin (Capacity = 10)',
      method: 'POST',
      endpoint: '/api/bins',
      payload: createBinPayload,
      expectedStatus: 201,
      actualStatus: createBinRes.status,
      response: createBinRes.data,
      passed:
        createBinRes.status === 201 &&
        Boolean(binId) &&
        createBinRes.data.data.capacity === 10 &&
        createBinRes.data.data.currentLoad === 0,
      durationMs: createBinRes.durationMs,
    });

    const createItemPayload = {
      sku: itemSku,
      name: 'Hydraulic Pallet Jack',
      quantity: 4,
      bin: binId,
    };
    const createItemRes = await apiRequest({
      method: 'POST',
      endpoint: '/api/items',
      token: staffToken,
      body: createItemPayload,
    });
    itemId = createItemRes.data.data ? createItemRes.data.data._id : '';
    recordTest({
      id: 'CP4-2',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Create Item in Bin (Qty = 4 -> Bin Load = 4/10)',
      method: 'POST',
      endpoint: '/api/items',
      payload: createItemPayload,
      expectedStatus: 201,
      actualStatus: createItemRes.status,
      response: createItemRes.data,
      passed:
        createItemRes.status === 201 &&
        Boolean(itemId) &&
        createItemRes.data.data.quantity === 4 &&
        createItemRes.data.data.bin.currentLoad === 4,
      durationMs: createItemRes.durationMs,
    });

    const addStockValidRes = await apiRequest({
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/add-stock`,
      token: staffToken,
      body: { amount: 4 },
    });
    recordTest({
      id: 'CP4-3',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Add Stock Within Capacity (+4 -> Bin Load = 8/10)',
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/add-stock`,
      payload: { amount: 4 },
      expectedStatus: 200,
      actualStatus: addStockValidRes.status,
      response: addStockValidRes.data,
      passed:
        addStockValidRes.status === 200 &&
        addStockValidRes.data.data.quantity === 8 &&
        addStockValidRes.data.data.bin.currentLoad === 8,
      durationMs: addStockValidRes.durationMs,
    });

    const addStockOverflowRes = await apiRequest({
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/add-stock`,
      token: staffToken,
      body: { amount: 5 },
    });
    recordTest({
      id: 'CP4-4',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Limit Rule Blocks Overflow (+5 Exceeds Capacity 10 -> 400)',
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/add-stock`,
      payload: { amount: 5 },
      expectedStatus: 400,
      actualStatus: addStockOverflowRes.status,
      response: addStockOverflowRes.data,
      passed:
        addStockOverflowRes.status === 400 &&
        addStockOverflowRes.data.success === false &&
        /capacity/i.test(addStockOverflowRes.data.message || ''),
      note: 'Limit Rule verified: bin.currentLoad (8) + 5 > capacity (10) rejected',
      durationMs: addStockOverflowRes.durationMs,
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 3 (Part B): Access Rule — Only Supervisors Can Remove Stock
    // ------------------------------------------------------------------------
    const staffRemoveRes = await apiRequest({
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      token: staffToken,
      body: { amount: 2 },
    });
    recordTest({
      id: 'CP3-3',
      checkpoint: 'Checkpoint 3',
      section: 'auth-access',
      role: 'Role 3',
      title: 'Access Rule Blocks Staff From Removing Stock (403 Forbidden)',
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      payload: { amount: 2 },
      expectedStatus: 403,
      actualStatus: staffRemoveRes.status,
      response: staffRemoveRes.data,
      passed:
        staffRemoveRes.status === 403 &&
        staffRemoveRes.data.success === false &&
        /supervisor/i.test(staffRemoveRes.data.message || ''),
      note: 'Access Rule verified: staff role blocked with 403 Forbidden',
      durationMs: staffRemoveRes.durationMs,
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 5: Validation, Error Handling & Data Rule (Role 5)
    // ------------------------------------------------------------------------
    const supRemoveValidRes = await apiRequest({
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      token: supervisorToken,
      body: { amount: 3 },
    });
    recordTest({
      id: 'CP5-1',
      checkpoint: 'Checkpoint 5',
      section: 'crud-rules',
      role: 'Role 5',
      title: 'Supervisor Removes Valid Stock (-3 -> Qty = 5, Bin Load = 5)',
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      payload: { amount: 3 },
      expectedStatus: 200,
      actualStatus: supRemoveValidRes.status,
      response: supRemoveValidRes.data,
      passed:
        supRemoveValidRes.status === 200 &&
        supRemoveValidRes.data.data.quantity === 5 &&
        supRemoveValidRes.data.data.bin.currentLoad === 5,
      durationMs: supRemoveValidRes.durationMs,
    });

    const supRemoveTooMuchRes = await apiRequest({
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      token: supervisorToken,
      body: { amount: 10 },
    });
    recordTest({
      id: 'CP5-2',
      checkpoint: 'Checkpoint 5',
      section: 'crud-rules',
      role: 'Role 5',
      title: 'Data Rule Blocks Negative Stock (Remove 10 When Qty = 5 -> 400)',
      method: 'PATCH',
      endpoint: `/api/items/${itemId}/remove-stock`,
      payload: { amount: 10 },
      expectedStatus: 400,
      actualStatus: supRemoveTooMuchRes.status,
      response: supRemoveTooMuchRes.data,
      passed:
        supRemoveTooMuchRes.status === 400 &&
        supRemoveTooMuchRes.data.success === false &&
        /negative/i.test(supRemoveTooMuchRes.data.message || ''),
      note: 'Data Rule verified: stock cannot go negative',
      durationMs: supRemoveTooMuchRes.durationMs,
    });

    const negInitItemRes = await apiRequest({
      method: 'POST',
      endpoint: '/api/items',
      token: staffToken,
      body: {
        sku: `NEG-${runId}`,
        name: 'Invalid Negative Item',
        quantity: -5,
        bin: binId,
      },
    });
    recordTest({
      id: 'CP5-3',
      checkpoint: 'Checkpoint 5',
      section: 'crud-rules',
      role: 'Role 5',
      title: 'Data Rule Blocks Negative Initial Quantity (-5 -> 400)',
      method: 'POST',
      endpoint: '/api/items',
      payload: { sku: `NEG-${runId}`, name: 'Invalid Negative Item', quantity: -5, bin: binId },
      expectedStatus: 400,
      actualStatus: negInitItemRes.status,
      response: negInitItemRes.data,
      passed: negInitItemRes.status === 400 && negInitItemRes.data.success === false,
      durationMs: negInitItemRes.durationMs,
    });

    const invalidIdRes = await apiRequest({
      method: 'GET',
      endpoint: '/api/items/not-a-valid-object-id',
      token: staffToken,
    });
    recordTest({
      id: 'CP5-4',
      checkpoint: 'Checkpoint 5',
      section: 'crud-rules',
      role: 'Role 5',
      title: 'Error Handler Handles Invalid ObjectId CastError Cleanly (400)',
      method: 'GET',
      endpoint: '/api/items/not-a-valid-object-id',
      expectedStatus: 400,
      actualStatus: invalidIdRes.status,
      response: invalidIdRes.data,
      passed: invalidIdRes.status === 400 && invalidIdRes.data.success === false,
      durationMs: invalidIdRes.durationMs,
    });

    // ------------------------------------------------------------------------
    // CHECKPOINT 4 (Part B): Full CRUD Update & Delete Synchronization
    // ------------------------------------------------------------------------
    const updateItemRes = await apiRequest({
      method: 'PUT',
      endpoint: `/api/items/${itemId}`,
      token: supervisorToken,
      body: { name: 'Hydraulic Pallet Jack Mk2', quantity: 6 },
    });
    recordTest({
      id: 'CP4-5',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Update Item (PUT) Synchronizes Bin Load (6/10)',
      method: 'PUT',
      endpoint: `/api/items/${itemId}`,
      payload: { name: 'Hydraulic Pallet Jack Mk2', quantity: 6 },
      expectedStatus: 200,
      actualStatus: updateItemRes.status,
      response: updateItemRes.data,
      passed:
        updateItemRes.status === 200 &&
        updateItemRes.data.data.quantity === 6 &&
        updateItemRes.data.data.bin.currentLoad === 6,
      durationMs: updateItemRes.durationMs,
    });

    const deleteItemRes = await apiRequest({
      method: 'DELETE',
      endpoint: `/api/items/${itemId}`,
      token: supervisorToken,
    });
    const binAfterDeleteRes = await apiRequest({
      method: 'GET',
      endpoint: `/api/bins/${binId}`,
      token: supervisorToken,
    });
    recordTest({
      id: 'CP4-6',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Delete Item Releases Bin Load Back to 0',
      method: 'DELETE',
      endpoint: `/api/items/${itemId}`,
      expectedStatus: 200,
      actualStatus: deleteItemRes.status,
      response: {
        deleteResult: deleteItemRes.data,
        binCurrentLoadAfterDelete: binAfterDeleteRes.data.data
          ? binAfterDeleteRes.data.data.currentLoad
          : null,
      },
      passed:
        deleteItemRes.status === 200 &&
        binAfterDeleteRes.data.data &&
        binAfterDeleteRes.data.data.currentLoad === 0,
      durationMs: deleteItemRes.durationMs,
    });

    const deleteBinRes = await apiRequest({
      method: 'DELETE',
      endpoint: `/api/bins/${binId}`,
      token: supervisorToken,
    });
    recordTest({
      id: 'CP4-7',
      checkpoint: 'Checkpoint 4',
      section: 'crud-rules',
      role: 'Role 4',
      title: 'Delete Empty Bin Succeeds (200)',
      method: 'DELETE',
      endpoint: `/api/bins/${binId}`,
      expectedStatus: 200,
      actualStatus: deleteBinRes.status,
      response: deleteBinRes.data,
      passed: deleteBinRes.status === 200 && deleteBinRes.data.success === true,
      durationMs: deleteBinRes.durationMs,
    });
  } finally {
    // Cleanup temporary verification users so Atlas stays tidy
    await User.deleteMany({ email: { $in: [staffEmail, supervisorEmail] } });
    if (itemId) await Item.deleteOne({ _id: itemId }).catch(() => {});
    if (binId) await Bin.deleteOne({ _id: binId }).catch(() => {});

    if (localServer) {
      await new Promise((resolve) => localServer.close(resolve));
    }
    await mongoose.connection.close();
  }

  // Write HTML test report
  const docsDir = path.join(__dirname, '..', 'docs');
  fs.mkdirSync(docsDir, { recursive: true });
  const reportPath = path.join(docsDir, 'test-report.html');
  const html = generateHtmlReport(results, new Date().toISOString());
  fs.writeFileSync(reportPath, html, 'utf8');

  const passedCount = results.filter((r) => r.passed).length;
  console.log('\n============================================================');
  console.log(`Verification Complete: ${passedCount}/${results.length} checks PASSED`);
  console.log(`HTML Report saved to: ${reportPath}`);
  console.log('============================================================\n');

  if (passedCount !== results.length) {
    process.exit(1);
  }
};

runVerification().catch((err) => {
  console.error('[Verify] Fatal error:', err);
  process.exit(1);
});
