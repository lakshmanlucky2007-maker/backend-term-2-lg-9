# LG9 — Warehouse Inventory Backend (Brief 33) — Viva Preparation Guide

This guide prepares every member of **Group LG9** for individual viva questions and the **"switch off one module"** evaluation test. Each student's code is strictly isolated in their own files with header comments stating their Role, Name, and Registration Number.

---

## Role 1 — Patchigolla Lakshman (`252U1R9120`)
**Focus:** Server Setup, MongoDB Atlas Connection, `.env`, `User` Model, Registration & Password Hashing

### Exact Files Owned
- `server.js`
- `app.js`
- `config/db.js`
- `models/User.js`
- `controllers/registerController.js`
- `routes/registerRoutes.js`

### How Your Code Works
1. **`server.js`** loads environment variables via `dotenv`, calls `connectDB()`, and starts Express listening on `process.env.PORT` (`5000`).
2. **`config/db.js`** connects Mongoose to `process.env.MONGO_URI` and logs the connected Atlas host and database name (`warehouse_inventory`).
3. **`app.js`** configures `cors()` and `express.json()`, exposes the `GET /` health check, mounts each role's router (`/api/auth`, `/api/bins`, `/api/items`), and attaches Role 5's `notFound` and `errorHandler` middleware at the end.
4. **`models/User.js`** defines `name`, `email` (unique, lowercase), `password` (hashed string), `role` (`enum: ['staff', 'supervisor']`, default `'staff'`), and `timestamps`.
5. **`controllers/registerController.js`** normalizes the email, checks if it already exists (`409 Conflict`), hashes the plaintext password using `bcryptjs.genSalt(10)` + `bcryptjs.hash(password, salt)`, saves the user, and returns `201 Created` **without** the `password` field.

### "Switch Off One Module" Test
- **How to switch off:** Comment out `app.use('/api/auth', registerRoutes);` in `app.js`.
- **What happens:** `POST /api/auth/register` immediately returns `404 Route not found`. Existing users can still log in (Role 2) and access inventory (Roles 3–5), proving Registration is cleanly decoupled.
- **If `config/db.js` is disabled:** The server fails to connect to MongoDB Atlas and exits cleanly with a database connection error.

### Likely Viva Questions
- **Q: Why do we use salt rounds = 10 in `bcryptjs`?**
  - *A:* Salting ensures identical passwords produce different hashes (preventing rainbow table attacks), and cost factor `10` (2^10 iterations) balances brute-force resistance with fast API latency.
- **Q: Why is `password` excluded from the registration JSON response?**
  - *A:* Even a hashed password should never be leaked over the network; returning only `{ id, name, email, role, createdAt }` follows least-privilege security design.

---

## Role 2 — Neeradi Pranitha (`252U1R9110`)
**Focus:** User Login & Signed JWT Token Generation

### Exact Files Owned
- `controllers/loginController.js`
- `routes/loginRoutes.js`

### How Your Code Works
1. **`routes/loginRoutes.js`** exposes `POST /api/auth/login` with Role 5's `validateLogin` middleware before calling `loginUser`.
2. **`controllers/loginController.js`** looks up the user by normalized email from Role 1's `User` model.
3. Compares the submitted password against the stored bcrypt hash using `bcryptjs.compare(password, user.password)`. If either user or password is invalid, returns a generic `401 Invalid email or password` (preventing email enumeration).
4. Signs a JWT with `jsonwebtoken.sign({ id, role, email }, process.env.JWT_SECRET, { expiresIn: '1d' })` and returns `{ success: true, token, user }` (without password).

### "Switch Off One Module" Test
- **How to switch off:** Comment out `app.use('/api/auth', loginRoutes);` in `app.js`.
- **What happens:** `POST /api/auth/login` returns `404 Route not found`. Users can still register (Role 1), but nobody can obtain new JWT tokens to authenticate against protected routes.

### Likely Viva Questions
- **Q: What claims are stored inside the JWT payload and why?**
  - *A:* `{ id, role, email }` — `id` identifies the user, `role` allows Role 3's `requireSupervisor` middleware to enforce the Access Rule without an extra database query on every request, and `expiresIn: '1d'` limits token lifetime.
- **Q: Why do we return the same error message for wrong email and wrong password?**
  - *A:* To prevent account enumeration attacks where an attacker probes which email addresses are registered.

---

## Role 3 — Parimishetti Sri Sai Ram (`252U1R9119`)
**Focus:** Auth Middleware (`protect`) & Access Rule (`requireSupervisor`)

### Exact Files Owned
- `middleware/authMiddleware.js`
- `middleware/accessMiddleware.js`

### How Your Code Works
1. **`middleware/authMiddleware.js` (`protect`):**
   - Reads `req.headers.authorization` and checks that it starts with `'Bearer '`.
   - Extracts the token and verifies its signature & expiration using `jwt.verify(token, process.env.JWT_SECRET)`.
   - Attaches `{ id, role, email }` to `req.user` and calls `next()`.
   - Returns `401 Unauthorized` if the header is missing, malformed, tampered with, or expired.
2. **`middleware/accessMiddleware.js` (`requireSupervisor`):**
   - Enforces the **Access Rule:** *Only supervisors can remove stock.*
   - Checks `req.user && req.user.role === 'supervisor'`.
   - If a `staff` user calls `PATCH /api/items/:id/remove-stock`, immediately blocks the request with `403 Forbidden`.

### "Switch Off One Module" Test
- **How to switch off `authMiddleware.js`:** Remove `router.use(protect)` in `routes/binRoutes.js` or `routes/itemRoutes.js`.
  - **What happens:** Unauthenticated requests to `/api/bins` or `/api/items` no longer return `401`, exposing inventory endpoints publicly.
- **How to switch off `accessMiddleware.js`:** Remove `requireSupervisor` from `router.patch('/:id/remove-stock', ...)` in `routes/itemRoutes.js`.
  - **What happens:** A `staff` user can now remove stock (returning `200` instead of `403`), proving the Access Rule lives strictly in Role 3's module.

### Likely Viva Questions
- **Q: What is the difference between `401 Unauthorized` and `403 Forbidden`?**
  - *A:* `401` means the client is not authenticated (missing/invalid JWT). `403` means the client *is* authenticated (valid JWT), but their role (`staff`) lacks permission to perform the action (`remove-stock`).

---

## Role 4 — Pappireddy Charan Reddy (`252U1R9118`)
**Focus:** Full CRUD on `Bin` & `Item` Records + Bin Capacity **Limit Rule**

### Exact Files Owned
- `models/Bin.js`
- `models/Item.js`
- `controllers/binController.js`
- `routes/binRoutes.js`
- `controllers/itemController.js`
- `routes/itemRoutes.js`

### How Your Code Works
1. **`models/Bin.js`** tracks `code` (unique, uppercase), `location`, `capacity` (min 1), and `currentLoad` (default 0).
2. **`models/Item.js`** tracks `sku` (unique, uppercase), `name`, `quantity` (default 0), and `bin` (`ObjectId` referencing `Bin`).
3. **`controllers/binController.js`** provides full CRUD (`POST`, `GET`, `GET/:id`, `PUT/:id`, `DELETE/:id`). Updating capacity verifies `newCapacity >= bin.currentLoad`, and deleting a bin is blocked if items are still assigned to it.
4. **`controllers/itemController.js`** provides full CRUD plus `PATCH /api/items/:id/add-stock` and `PATCH /api/items/:id/remove-stock`.
5. **Limit Rule (`checkBinCapacity`):** Before creating an item, increasing quantity, reassigning to another bin, or adding stock, verifies `bin.currentLoad + addedQuantity <= bin.capacity`. If exceeded, rejects with `400 Bad Request`. Every create, update, add-stock, remove-stock, and delete keeps `bin.currentLoad` synchronized.

### "Switch Off One Module" Test
- **How to switch off:** Comment out `app.use('/api/bins', binRoutes);` and/or `app.use('/api/items', itemRoutes);` in `app.js`.
- **What happens:** All `/api/bins` and `/api/items` endpoints return `404`, while authentication (Roles 1–2) still works normally.
- **If `checkBinCapacity` is bypassed:** Adding stock beyond `bin.capacity` would succeed instead of returning `400`, proving the Limit Rule is enforced in Role 4's controller.

### Likely Viva Questions
- **Q: How is `bin.currentLoad` kept accurate when an item is moved from Bin A to Bin B via `PUT /api/items/:id`?**
  - *A:* First we verify Bin B has capacity (`newBin.currentLoad + nextQuantity <= newBin.capacity`). Only if that passes do we subtract `oldQuantity` from Bin A and add `nextQuantity` to Bin B.

---

## Role 5 — Patha Srinidhi (`252U1R9121`)
**Focus:** Input Validation, Centralized Error Handling, **Data Rule**, Postman Collection & `README.md`

### Exact Files Owned
- `middleware/validationMiddleware.js`
- `middleware/errorMiddleware.js`
- `postman/LG9_Warehouse_Inventory.postman_collection.json`
- `README.md`

### How Your Code Works
1. **`middleware/validationMiddleware.js`:**
   - Validates payloads for register, login, bin create/update, item create/update, and stock adjustments before controllers run.
   - Enforces the **Data Rule (*Stock cannot go negative*):**
     - `validateCreateItem` / `validateUpdateItem`: rejects `quantity < 0` with `400`.
     - `validateStockAdjustment`: rejects `amount <= 0` with `400`.
     - `enforceNoNegativeStock`: checks `item.quantity - amount < 0` on `PATCH /api/items/:id/remove-stock` and rejects with `400 Bad Request`.
2. **`middleware/errorMiddleware.js`:**
   - `notFound`: returns clean `404` JSON for unknown routes.
   - `errorHandler`: catches Mongoose `CastError` (invalid ObjectId -> `400`), duplicate key `11000` (`409`), Mongoose `ValidationError` (`400`), and malformed JSON (`400`), always returning `{ success: false, message }`.
3. **`postman/LG9_Warehouse_Inventory.postman_collection.json`:**
   - Postman v2.1 collection with collection variables (`baseUrl`, `staffToken`, `supervisorToken`, `binId`, `itemId`) and automated `pm.test(...)` scripts for all 5 checkpoints.

### "Switch Off One Module" Test
- **How to switch off `validationMiddleware.js`:** Remove `validate*` and `enforceNoNegativeStock` from routes.
  - **What happens:** Invalid payloads reach controllers/Mongoose directly instead of being stopped with clean `400` validation messages.
- **How to switch off `errorMiddleware.js`:** Comment out `app.use(notFound)` and `app.use(errorHandler)` in `app.js`.
  - **What happens:** Unknown routes and Mongoose `CastError` / `11000` errors fall back to Express's default HTML stack trace instead of clean JSON `{ success: false, message }`.

### Likely Viva Questions
- **Q: Why does Express require 4 parameters `(err, req, res, next)` for `errorHandler`?**
  - *A:* Express inspects the function arity (`fn.length === 4`) to distinguish error-handling middleware from normal middleware. Without all 4 parameters, Express will not route errors to it.
- **Q: How does your Postman collection avoid manual copy-pasting of tokens and IDs?**
  - *A:* Each login/create request has a `pm.test(...)` script that extracts the token or `_id` from `pm.response.json()` and stores it via `pm.collectionVariables.set(...)`, which subsequent requests reference with `{{staffToken}}`, `{{supervisorToken}}`, `{{binId}}`, and `{{itemId}}`.
