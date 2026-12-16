# LG9 — Warehouse Inventory Full-Stack App (Brief 33)

> **Live Web App & API:** https://lg9-warehouse-inventory-3irm.onrender.com  
> **API Health JSON:** https://lg9-warehouse-inventory-3irm.onrender.com/api/health  
> **GitHub Repository:** https://github.com/lakshmanlucky2007-maker/backend-term-2-lg-9

A complete full-stack **Warehouse Inventory Management** web application and modular REST API built with **Node.js**, **Express**, **MongoDB (Mongoose)**, and a responsive **HTML5/CSS3/Vanilla JS** dashboard (`public/`). Designed strictly around a **5-Role Modular Architecture** where every team member owns isolated files, middleware, controllers, and verification checkpoints.

---

## Team & 5-Role Modular Architecture (Group LG9)

| Role | Member Name | Reg. No. | Responsibilities | Primary Files Owned | Checkpoint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Role 1** | Patchigolla Lakshman | `252U1R9120` | Express server setup, MongoDB Atlas connection, `.env`, `User` model, registration & `bcryptjs` password hashing | `server.js`, `app.js`, `config/db.js`, `models/User.js`, `controllers/registerController.js`, `routes/registerRoutes.js` | **Checkpoint 1:** Register works & password is stored hashed in MongoDB |
| **Role 2** | Neeradi Pranitha | `252U1R9110` | User authentication (`POST /api/auth/login`), password comparison, and signed JWT generation (`expiresIn: '1d'`) | `controllers/loginController.js`, `routes/loginRoutes.js` | **Checkpoint 2:** Login returns a valid signed JWT token |
| **Role 3** | Parimishetti Sri Sai Ram | `252U1R9119` | Bearer JWT auth middleware (`protect`) and **Access Rule** (`requireSupervisor`) | `middleware/authMiddleware.js`, `middleware/accessMiddleware.js` | **Checkpoint 3:** Protected routes return `401` without token, `200` with token, and `403` when staff tries to remove stock |
| **Role 4** | Pappireddy Charan Reddy | `252U1R9118` | Full CRUD on `Bin` & `Item` models, stock add/remove endpoints, synchronized `bin.currentLoad`, and **Limit Rule** | `models/Bin.js`, `models/Item.js`, `controllers/binController.js`, `routes/binRoutes.js`, `controllers/itemController.js`, `routes/itemRoutes.js` | **Checkpoint 4:** CRUD works only when logged in & bin capacity Limit Rule blocks overflow (`400`) |
| **Role 5** | Patha Srinidhi | `252U1R9121` | Input validation, centralized error handling (`404`, `CastError`, `11000`), **Data Rule**, Postman collection & `README.md` | `middleware/validationMiddleware.js`, `middleware/errorMiddleware.js`, `postman/LG9_Warehouse_Inventory.postman_collection.json`, `README.md` | **Checkpoint 5:** Validation, error handling & non-negative stock Data Rule (`400`) |

---

## Business Rules Enforced

1. **Access Rule (Role 3 — `middleware/accessMiddleware.js`):** *Only supervisors can remove stock.* Authenticated `staff` users attempting `PATCH /api/items/:id/remove-stock` are rejected with `403 Forbidden`.
2. **Limit Rule (Role 4 — `controllers/itemController.js`):** *A bin has a capacity limit.* On item creation, bin reassignment, quantity update, or adding stock, the API verifies `bin.currentLoad + addedQuantity <= bin.capacity`. Overflow is rejected with `400 Bad Request`, and `bin.currentLoad` is kept accurately synchronized on every create, update, add-stock, remove-stock, and delete.
3. **Data Rule (Role 5 — `middleware/validationMiddleware.js`):** *Stock cannot go negative.* Negative initial quantities (`< 0`), non-positive stock adjustments (`<= 0`), or removals exceeding available stock (`item.quantity - amount < 0`) are rejected with `400 Bad Request`.

---

## Folder Structure

```text
lg9-warehouse-inventory/
├── config/
│   └── db.js                                     # Role 1: MongoDB Atlas connection
├── controllers/
│   ├── registerController.js                     # Role 1: User registration & bcrypt hashing
│   ├── loginController.js                        # Role 2: Login & JWT signing
│   ├── binController.js                          # Role 4: Bin CRUD
│   └── itemController.js                         # Role 4: Item CRUD, stock ops & Limit Rule
├── middleware/
│   ├── authMiddleware.js                         # Role 3: JWT Bearer verification (protect)
│   ├── accessMiddleware.js                       # Role 3: Supervisor-only Access Rule
│   ├── validationMiddleware.js                   # Role 5: Payload validation & Data Rule
│   └── errorMiddleware.js                        # Role 5: 404 & centralized error handler
├── models/
│   ├── User.js                                   # Role 1: User schema (staff / supervisor)
│   ├── Bin.js                                    # Role 4: Bin schema (capacity & currentLoad)
│   └── Item.js                                   # Role 4: Item schema (sku, quantity, bin ref)
├── routes/
│   ├── registerRoutes.js                         # Role 1: POST /api/auth/register
│   ├── loginRoutes.js                            # Role 2: POST /api/auth/login
│   ├── binRoutes.js                              # Role 4: /api/bins CRUD routes
│   └── itemRoutes.js                             # Role 4: /api/items CRUD & stock routes
├── postman/
│   └── LG9_Warehouse_Inventory.postman_collection.json  # Role 5: Postman v2.1 test suite
├── scripts/
│   └── verify.js                                 # Automated live verification + HTML report
├── docs/
│   ├── test-report.html                          # Generated live verification report
│   └── screenshots/
│       ├── 01-all-checkpoints-passed.png
│       ├── 02-auth-and-access-rule.png
│       └── 03-crud-limit-and-data-rules.png
├── app.js                                        # Role 1: Express app & modular route mounting
├── server.js                                     # Role 1: Server bootstrap
├── .env.example                                  # Environment template (safe for Git)
├── .gitignore                                    # Ignores .env and node_modules/
├── package.json
├── README.md
└── VIVA_GUIDE.md
```

---

## Setup & Environment Configuration

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure `.env`
Copy `.env.example` to `.env` and fill in your MongoDB Atlas connection string and a strong random JWT secret:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/warehouse_inventory?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_jwt_secret
```

> **Security Note:** `.env` is listed in `.gitignore` and is never committed to GitHub.

### 3. Run the Server
```bash
# Production start
npm start

# Development with auto-reload
npm run dev
```

### 4. Run Automated Live Verification
```bash
npm run verify
```
This tests all 5 checkpoints against the live server and MongoDB Atlas (including verifying the bcrypt password hash directly in MongoDB) and generates `docs/test-report.html`.

---

## Live Cloud Deployment (Render)

- **Live Base URL:** https://lg9-warehouse-inventory-3irm.onrender.com
- **Health Check:** https://lg9-warehouse-inventory-3irm.onrender.com/

This repository also includes a [`render.yaml`](render.yaml) Blueprint for one-click deployment on **Render**:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/lakshmanlucky2007-maker/backend-term-2-lg-9)

1. Click **Deploy to Render** (or connect `lakshmanlucky2007-maker/backend-term-2-lg-9` as a Web Service on [Render Dashboard](https://dashboard.render.com)).
2. Set the `MONGO_URI` environment variable (`JWT_SECRET` is auto-generated by `render.yaml`).
3. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` so Render can connect.

---

## Complete API Reference

| Method | Endpoint | Auth / Role | Description | Rules Enforced |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Server health check | — |
| `POST` | `/api/auth/register` | Public | Register `staff` or `supervisor` (hashes password with bcrypt, 10 rounds) | Input validation, unique email (`409`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return signed JWT (`1d` expiry) | Input validation, bcrypt compare |
| `POST` | `/api/bins` | Protected (JWT) | Create a new warehouse bin (`capacity >= 1`, `currentLoad = 0`) | `protect`, unique bin code |
| `GET` | `/api/bins` | Protected (JWT) | List all warehouse bins | `protect` |
| `GET` | `/api/bins/:id` | Protected (JWT) | Get a single bin by ObjectId | `protect`, `CastError` -> `400` |
| `PUT` | `/api/bins/:id` | Protected (JWT) | Update bin `code`, `location`, or `capacity` | `protect`, `capacity >= currentLoad` |
| `DELETE` | `/api/bins/:id` | Protected (JWT) | Delete an empty bin | `protect`, blocks if items assigned |
| `POST` | `/api/items` | Protected (JWT) | Create an item assigned to a bin | `protect`, **Limit Rule**, **Data Rule** |
| `GET` | `/api/items` | Protected (JWT) | List all items (populated with bin details) | `protect` |
| `GET` | `/api/items/:id` | Protected (JWT) | Get a single item by ObjectId | `protect` |
| `PUT` | `/api/items/:id` | Protected (JWT) | Update item details / quantity / bin reassignment | `protect`, **Limit Rule**, **Data Rule** |
| `DELETE` | `/api/items/:id` | Protected (JWT) | Delete item and subtract its quantity from `bin.currentLoad` | `protect` |
| `PATCH` | `/api/items/:id/add-stock` | Protected (Staff & Supervisor) | Increase item stock & `bin.currentLoad` | `protect`, **Limit Rule**, `amount > 0` |
| `PATCH` | `/api/items/:id/remove-stock` | Protected (**Supervisor Only**) | Decrease item stock & `bin.currentLoad` | `protect`, **Access Rule (`403`)**, **Data Rule (`400`)** |

### Sample JSON Payloads

**Register (`POST /api/auth/register`)**
```json
{
  "name": "Warehouse Supervisor",
  "email": "supervisor@warehouse.com",
  "password": "SuperPassword@123",
  "role": "supervisor"
}
```

**Login (`POST /api/auth/login`)**
```json
{
  "email": "supervisor@warehouse.com",
  "password": "SuperPassword@123"
}
```

**Create Bin (`POST /api/bins`)**
```json
{
  "code": "BIN-A1",
  "location": "Aisle 1, Shelf 2",
  "capacity": 10
}
```

**Create Item (`POST /api/items`)**
```json
{
  "sku": "SKU-1001",
  "name": "Industrial Barcode Scanner",
  "quantity": 4,
  "bin": "<binObjectId>"
}
```

**Add / Remove Stock (`PATCH /api/items/:id/add-stock` or `/remove-stock`)**
```json
{
  "amount": 3
}
```

---

## Postman Collection Guide (Role 5)

1. Open **Postman** and click **Import**.
2. Select `postman/LG9_Warehouse_Inventory.postman_collection.json`.
3. The `baseUrl` collection variable is pre-configured to the live Render API (`https://lg9-warehouse-inventory-3irm.onrender.com`). You can switch it to `http://localhost:5000` for local testing.
4. Click **Run collection** in Postman Collection Runner:
   - Tokens (`staffToken`, `supervisorToken`) and IDs (`binId`, `itemId`) are automatically captured by `pm.test(...)` scripts.
   - All 5 checkpoints, including `401` (no token), `403` (Access Rule), `400` (Limit Rule), `400` (Data Rule), and full CRUD are verified automatically.

---

## Live Verification Screenshots (Real Windows PowerShell + Postman Newman CLI)

### 1. All 5 Checkpoints Passed (`npm run verify` 21/21 + Postman Newman CLI 35/35 Assertions)
![All 5 Checkpoints Passed](docs/screenshots/01-all-checkpoints-passed.png)

### 2. Authentication, MongoDB Atlas Bcrypt Hash, JWT & Access Rule (Roles 1–3)
![Auth and Access Rule](docs/screenshots/02-auth-and-access-rule.png)

### 3. Bins & Items CRUD, Limit Rule (`400`) & Data Rule (`400`) (Roles 4–5)
![CRUD, Limit Rule, and Data Rule](docs/screenshots/03-crud-limit-and-data-rules.png)
