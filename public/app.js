/**
 * ============================================================================
 * Group LG9 — Warehouse Inventory Frontend (Connected to Express + MongoDB Atlas)
 * File   : public/app.js
 * ============================================================================
 */

const state = {
  token: localStorage.getItem('lg9_token') || '',
  user: JSON.parse(localStorage.getItem('lg9_user') || 'null'),
  bins: [],
  items: [],
  modalHandler: null,
};

// DOM References
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const apiStatusPill = document.getElementById('api-status-pill');
const userBadge = document.getElementById('user-badge');
const userNameLabel = document.getElementById('user-name-label');
const userRolePill = document.getElementById('user-role-pill');
const logoutBtn = document.getElementById('logout-btn');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabBtns = document.querySelectorAll('.tab-btn');

const createBinForm = document.getElementById('create-bin-form');
const createItemForm = document.getElementById('create-item-form');
const binsList = document.getElementById('bins-list');
const itemsList = document.getElementById('items-list');
const itemBinSelect = document.getElementById('item-bin');

const kpiBins = document.getElementById('kpi-bins');
const kpiItems = document.getElementById('kpi-items');
const kpiCapacity = document.getElementById('kpi-capacity');
const kpiCapacityBar = document.getElementById('kpi-capacity-bar');
const kpiRole = document.getElementById('kpi-role');
const kpiRoleNote = document.getElementById('kpi-role-note');

const apiLog = document.getElementById('api-log');
const toastContainer = document.getElementById('toast-container');

const editModal = document.getElementById('edit-modal');
const modalTitle = document.getElementById('modal-title');
const modalFields = document.getElementById('modal-fields');
const editForm = document.getElementById('edit-form');

// Helpers
const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const showToast = (message, type = 'success') => {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 4200);
};

const addApiLog = (method, endpoint, status, message) => {
  const empty = apiLog.querySelector('.log-empty');
  if (empty) empty.remove();

  const pillClass =
    status >= 200 && status < 300
      ? 'pill-green'
      : status === 401 || status === 403
        ? 'pill-amber'
        : 'pill-red';

  const row = document.createElement('div');
  row.className = 'log-entry';
  row.innerHTML = `
    <span class="log-time">${new Date().toLocaleTimeString()}</span>
    <span class="log-method">${escapeHtml(method)}</span>
    <span class="log-path">${escapeHtml(endpoint)}</span>
    <span class="pill ${pillClass}">HTTP ${status}</span>
    <span class="log-msg">${escapeHtml(message || '')}</span>
  `;
  apiLog.prepend(row);
};

const apiCall = async (endpoint, { method = 'GET', body, skipAuth = false } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (!skipAuth && state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(endpoint, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = { success: false, message: 'Non-JSON response' };
  }

  addApiLog(
    method,
    endpoint,
    res.status,
    data.message || (data.success ? 'OK' : 'Request failed')
  );

  return { ok: res.ok, status: res.status, data };
};

// Session Management
const saveSession = (token, user) => {
  state.token = token;
  state.user = user;
  localStorage.setItem('lg9_token', token);
  localStorage.setItem('lg9_user', JSON.stringify(user));
};

const clearSession = () => {
  state.token = '';
  state.user = null;
  state.bins = [];
  state.items = [];
  localStorage.removeItem('lg9_token');
  localStorage.removeItem('lg9_user');
};

const updateView = () => {
  if (state.token && state.user) {
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    userBadge.classList.remove('hidden');

    userNameLabel.textContent = `${state.user.name} (${state.user.email})`;
    const isSup = state.user.role === 'supervisor';
    userRolePill.textContent = state.user.role;
    userRolePill.className = `pill ${isSup ? 'pill-purple' : 'pill-amber'}`;

    kpiRole.textContent = isSup ? 'SUPERVISOR' : 'STAFF';
    kpiRoleNote.textContent = isSup
      ? 'Full access: can add & remove stock'
      : 'Restricted: remove-stock blocked (403)';

    loadDashboardData();
  } else {
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    userBadge.classList.add('hidden');
  }
};

// Health Check
const checkHealth = async () => {
  try {
    const res = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (res.ok && data.success) {
      apiStatusPill.textContent = 'API Online (MongoDB Atlas)';
      apiStatusPill.className = 'pill pill-green';
    } else {
      throw new Error('Unhealthy');
    }
  } catch {
    apiStatusPill.textContent = 'API Offline';
    apiStatusPill.className = 'pill pill-red';
  }
};

// Render Dashboard
const renderKPIs = () => {
  kpiBins.textContent = state.bins.length;
  kpiItems.textContent = state.items.length;

  const totalCap = state.bins.reduce((sum, b) => sum + (Number(b.capacity) || 0), 0);
  const totalLoad = state.bins.reduce((sum, b) => sum + (Number(b.currentLoad) || 0), 0);
  const pct = totalCap > 0 ? Math.min(100, Math.round((totalLoad / totalCap) * 100)) : 0;

  kpiCapacity.textContent = `${totalLoad} / ${totalCap}`;
  kpiCapacityBar.style.width = `${pct}%`;
  kpiCapacityBar.className = `progress-fill ${pct >= 85 ? 'warn' : ''}`;
};

const renderBinOptions = () => {
  const currentVal = itemBinSelect.value;
  itemBinSelect.innerHTML = '<option value="">Select Bin...</option>';
  state.bins.forEach((b) => {
    const opt = document.createElement('option');
    opt.value = b._id;
    opt.textContent = `${b.code} — ${b.location} (${b.currentLoad}/${b.capacity})`;
    itemBinSelect.appendChild(opt);
  });
  if (currentVal && state.bins.some((b) => b._id === currentVal)) {
    itemBinSelect.value = currentVal;
  }
};

const renderBins = () => {
  if (!state.bins.length) {
    binsList.innerHTML = '<div class="empty-state">No bins yet. Create one above to get started.</div>';
    return;
  }

  binsList.innerHTML = state.bins
    .map((bin) => {
      const pct = bin.capacity > 0 ? Math.min(100, Math.round((bin.currentLoad / bin.capacity) * 100)) : 0;
      return `
        <div class="record-card">
          <div class="record-top">
            <div>
              <div>
                <span class="record-code">${escapeHtml(bin.code)}</span>
                <span class="record-title">${escapeHtml(bin.location)}</span>
              </div>
              <div class="record-meta">Load: <strong>${bin.currentLoad} / ${bin.capacity}</strong> (${pct}% full)</div>
            </div>
            <div class="record-actions">
              <button class="btn btn-ghost btn-sm" data-action="edit-bin" data-id="${bin._id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete-bin" data-id="${bin._id}">Delete</button>
            </div>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${pct >= 85 ? 'warn' : ''}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
};

const renderItems = () => {
  if (!state.items.length) {
    itemsList.innerHTML = '<div class="empty-state">No items yet. Create a bin first, then add items.</div>';
    return;
  }

  itemsList.innerHTML = state.items
    .map((item) => {
      const binLabel = item.bin
        ? `${item.bin.code} (${item.bin.currentLoad}/${item.bin.capacity})`
        : 'Unassigned';
      return `
        <div class="record-card">
          <div class="record-top">
            <div>
              <div>
                <span class="record-code">${escapeHtml(item.sku)}</span>
                <span class="record-title">${escapeHtml(item.name)}</span>
              </div>
              <div class="record-meta">
                Quantity: <strong>${item.quantity}</strong> &bull; Bin: <strong>${escapeHtml(binLabel)}</strong>
              </div>
            </div>
            <div class="record-actions">
              <button class="btn btn-ghost btn-sm" data-action="edit-item" data-id="${item._id}">Edit</button>
              <button class="btn btn-danger btn-sm" data-action="delete-item" data-id="${item._id}">Delete</button>
            </div>
          </div>
          <div class="stock-controls">
            <input type="number" min="1" value="1" class="stock-input" id="amt-${item._id}" aria-label="Stock amount" />
            <button class="btn btn-success btn-sm" data-action="add-stock" data-id="${item._id}">+ Add Stock</button>
            <button class="btn btn-danger btn-sm" data-action="remove-stock" data-id="${item._id}">− Remove Stock</button>
          </div>
        </div>
      `;
    })
    .join('');
};

const loadDashboardData = async () => {
  const [binsRes, itemsRes] = await Promise.all([
    apiCall('/api/bins'),
    apiCall('/api/items'),
  ]);

  if (binsRes.status === 401 || itemsRes.status === 401) {
    showToast('Session expired. Please log in again.', 'warn');
    clearSession();
    updateView();
    return;
  }

  state.bins = binsRes.data.data || [];
  state.items = itemsRes.data.data || [];

  renderKPIs();
  renderBinOptions();
  renderBins();
  renderItems();
};

// Modal Helpers
const openModal = (title, fieldsHtml, onSubmit) => {
  modalTitle.textContent = title;
  modalFields.innerHTML = fieldsHtml;
  state.modalHandler = onSubmit;
  editModal.classList.remove('hidden');
};

const closeModal = () => {
  editModal.classList.add('hidden');
  state.modalHandler = null;
};

document.getElementById('modal-close').addEventListener('click', closeModal);
document.getElementById('modal-cancel').addEventListener('click', closeModal);
editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state.modalHandler) await state.modalHandler();
});

// Auth Tabs
tabBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    loginForm.classList.toggle('hidden', tab !== 'login');
    registerForm.classList.toggle('hidden', tab !== 'register');
  });
});

// Login Handler
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  const res = await apiCall('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });

  if (res.ok) {
    saveSession(res.data.token, res.data.user);
    showToast(`Welcome back, ${res.data.user.name} (${res.data.user.role})!`, 'success');
    loginForm.reset();
    updateView();
  } else {
    showToast(res.data.message || 'Login failed', 'error');
  }
});

// Register Handler
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;

  const regRes = await apiCall('/api/auth/register', {
    method: 'POST',
    body: { name, email, password, role },
    skipAuth: true,
  });

  if (!regRes.ok) {
    showToast(regRes.data.message || 'Registration failed', 'error');
    return;
  }

  showToast(`Registered ${regRes.data.user.email} as ${role}! Logging in...`, 'success');

  // Auto-login immediately for seamless UX
  const loginRes = await apiCall('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });

  if (loginRes.ok) {
    saveSession(loginRes.data.token, loginRes.data.user);
    registerForm.reset();
    updateView();
  }
});

// Logout
logoutBtn.addEventListener('click', () => {
  clearSession();
  showToast('Logged out cleanly.', 'warn');
  updateView();
});

// Test 401 Without Token
const testUnauth = async () => {
  const res = await apiCall('/api/bins', { skipAuth: true });
  showToast(`HTTP ${res.status}: ${res.data.message}`, res.status === 401 ? 'warn' : 'error');
};
document.getElementById('test-unauth-btn').addEventListener('click', testUnauth);
document.getElementById('dash-test-unauth-btn').addEventListener('click', testUnauth);
document.getElementById('refresh-all-btn').addEventListener('click', loadDashboardData);
document.getElementById('clear-log-btn').addEventListener('click', () => {
  apiLog.innerHTML = '<div class="log-empty">Log cleared.</div>';
});

// Create Bin
createBinForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = document.getElementById('bin-code').value.trim();
  const location = document.getElementById('bin-location').value.trim();
  const capacity = Number(document.getElementById('bin-capacity').value);

  const res = await apiCall('/api/bins', {
    method: 'POST',
    body: { code, location, capacity },
  });

  if (res.ok) {
    showToast(`Bin ${res.data.data.code} created (capacity ${capacity}).`, 'success');
    createBinForm.reset();
    await loadDashboardData();
  } else {
    showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
  }
});

// Create Item
createItemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const sku = document.getElementById('item-sku').value.trim();
  const name = document.getElementById('item-name').value.trim();
  const quantity = Number(document.getElementById('item-qty').value);
  const bin = itemBinSelect.value;

  const res = await apiCall('/api/items', {
    method: 'POST',
    body: { sku, name, quantity, bin },
  });

  if (res.ok) {
    showToast(`Item ${res.data.data.sku} added to bin.`, 'success');
    createItemForm.reset();
    document.getElementById('item-qty').value = '0';
    await loadDashboardData();
  } else {
    showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
  }
});

// Bin Actions (Edit / Delete)
binsList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  const bin = state.bins.find((b) => b._id === id);
  if (!bin) return;

  if (action === 'delete-bin') {
    const res = await apiCall(`/api/bins/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(`Bin ${bin.code} deleted.`, 'success');
      await loadDashboardData();
    } else {
      showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
    }
  } else if (action === 'edit-bin') {
    openModal(
      `Edit Bin ${bin.code}`,
      `
        <div class="field"><label>Code</label><input id="m-code" value="${escapeHtml(bin.code)}" required /></div>
        <div class="field"><label>Location</label><input id="m-loc" value="${escapeHtml(bin.location)}" required /></div>
        <div class="field"><label>Capacity (current load: ${bin.currentLoad})</label><input id="m-cap" type="number" min="1" value="${bin.capacity}" required /></div>
      `,
      async () => {
        const res = await apiCall(`/api/bins/${id}`, {
          method: 'PUT',
          body: {
            code: document.getElementById('m-code').value.trim(),
            location: document.getElementById('m-loc').value.trim(),
            capacity: Number(document.getElementById('m-cap').value),
          },
        });
        if (res.ok) {
          showToast('Bin updated successfully.', 'success');
          closeModal();
          await loadDashboardData();
        } else {
          showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
        }
      }
    );
  }
});

// Item Actions (Add Stock, Remove Stock, Edit, Delete)
itemsList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  const item = state.items.find((it) => it._id === id);
  if (!item) return;

  if (action === 'add-stock' || action === 'remove-stock') {
    const amountInput = document.getElementById(`amt-${id}`);
    const amount = Number(amountInput ? amountInput.value : 1);
    const endpoint = `/api/items/${id}/${action}`;
    const res = await apiCall(endpoint, {
      method: 'PATCH',
      body: { amount },
    });

    if (res.ok) {
      showToast(res.data.message, 'success');
      await loadDashboardData();
    } else {
      showToast(`HTTP ${res.status}: ${res.data.message}`, res.status === 403 ? 'warn' : 'error');
    }
  } else if (action === 'delete-item') {
    const res = await apiCall(`/api/items/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(`Item ${item.sku} deleted and bin load released.`, 'success');
      await loadDashboardData();
    } else {
      showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
    }
  } else if (action === 'edit-item') {
    const currentBinId = item.bin ? item.bin._id : '';
    const binOptions = state.bins
      .map(
        (b) =>
          `<option value="${b._id}" ${b._id === currentBinId ? 'selected' : ''}>${escapeHtml(b.code)} (${b.currentLoad}/${b.capacity})</option>`
      )
      .join('');

    openModal(
      `Edit Item ${item.sku}`,
      `
        <div class="field"><label>Name</label><input id="m-name" value="${escapeHtml(item.name)}" required /></div>
        <div class="field"><label>Quantity</label><input id="m-qty" type="number" min="0" value="${item.quantity}" required /></div>
        <div class="field"><label>Assigned Bin</label><select id="m-bin">${binOptions}</select></div>
      `,
      async () => {
        const res = await apiCall(`/api/items/${id}`, {
          method: 'PUT',
          body: {
            name: document.getElementById('m-name').value.trim(),
            quantity: Number(document.getElementById('m-qty').value),
            bin: document.getElementById('m-bin').value,
          },
        });
        if (res.ok) {
          showToast('Item updated successfully.', 'success');
          closeModal();
          await loadDashboardData();
        } else {
          showToast(`HTTP ${res.status}: ${res.data.message}`, 'error');
        }
      }
    );
  }
});

// Boot
checkHealth();
updateView();
