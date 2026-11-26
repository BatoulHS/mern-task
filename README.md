# Item Management App (MERN + Phone Validation Microservice)

Handover documentation for the Item Management full-stack application (MongoDB, Express, React, Node.js) and its accompanying phone number validation microservice.

---

## 1. Overview

This application manages a list of items (name, description, and an optional mobile phone number). When a mobile number is provided, the main backend calls a separate validation microservice to verify the number and enrich it with country, dialing code, and telecom operator details.

```text
[ Browser: React Frontend ]  --->  [ Main Backend API ]  --->  [ MongoDB Database ]
   (frontend, port 5173)             (backend, port 3000)
                                            |
                                            v
                               [ Validation Microservice ] ---> [ Numverify External API ]
                                 (validation-service, 3001)
```

| Folder | Role | Tech Stack | Default Port |
| --- | --- | --- | --- |
| `frontend/` | Web UI (form + items table) | React 19, Vite, Axios | `5173` |
| `backend/` | Main REST API & database layer | Node.js, Express 5, Mongoose 9 | `3000` |
| `validation-service/` | Phone validation microservice | Node.js, Express 5, Axios, `country-codes-list` | `3001` |

---

## 2. How to Run the Project

### Prerequisites
1. **Install Node.js** (which includes the `npm` package manager) from [nodejs.org](https://nodejs.org/). Verify installation in a terminal:
   ```bash
   node -v
   npm -v
   ```
2. **MongoDB connection string:** A local MongoDB instance or a MongoDB Atlas connection URI.
3. **Numverify API key:** Required to validate mobile numbers via APILayer/Numverify. Items without a mobile number work without it.

> **Windows PowerShell Note:** If `npm` fails with *"running scripts is disabled on this system"*, use `npm.cmd` (e.g., `npm.cmd install`) or run commands in Command Prompt (`cmd`).

---

### Step 1: Configure Environment Variables (`.env`)

Create a `.env` file inside both server folders:

1. **`validation-service/.env`**
   ```env
   PORT=3001
   NUMVERIFY_API_KEY=your_numverify_api_key_here
   ```

2. **`backend/.env`**
   ```env
   PORT=3000
   MONGO_URI=mongodb://localhost:27017/mern-task
   PHONE_SERVICE_URL=http://localhost:3001/validate
   ```

---

### Step 2: Install Dependencies

Run `npm install` inside each of the three folders to download their required libraries:

```bash
cd validation-service
npm install
cd ..

cd backend
npm install
cd ..

cd frontend
npm install
cd ..
```

---

### Step 3: Start All Three Services

Open **3 separate terminal windows** and start each service:

**Terminal 1 — Validation Microservice**
*(Runs `index.js` directly with `node`, as `validation-service/package.json` has no `start` script.)*
```bash
cd validation-service
node index.js
```
Expected output: `Phone Validation Micro-Service running on port 3001`

**Terminal 2 — Main Backend API**
*(Runs `server.js` directly with `node`, as `backend/package.json` has no `start` script.)*
```bash
cd backend
node server.js
```
Expected output:
`Connected to MongoDB`
`Main API running on port 3000`

**Terminal 3 — React Frontend**
```bash
cd frontend
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

---

### Step 4: Running Tests & Linter

Backend and validation-service tests use **Jest** and **Supertest** with mocked dependencies (no live database or Numverify API key required):

```bash
# Backend unit tests (backend/tests/item.test.js)
cd backend
npm test

# Validation service unit tests (validation-service/tests/validate.test.js)
cd validation-service
npm test

# Frontend linter and production build check
cd frontend
npm run lint
npm run build
```

---

## 3. API Documentation

### A. Main Backend API (`http://localhost:3000/api/items`)

Defined in `backend/routes/itemRoutes.js` and mounted at `/api/items` in `backend/server.js`.

#### Item Data Schema (`backend/models/Item.js`)

```json
{
  "_id": "6650a1b2c3d4e5f6a7b8c9d0",
  "name": "Work Phone",
  "description": "Company device",
  "mobileNumber": "14158586273",
  "mobileDetails": {
    "countryCode": "US",
    "dialingCode": "+1",
    "countryName": "United States of America",
    "operatorName": "AT&T Mobility LLC"
  },
  "createdAt": "2026-11-26T01:00:00.000Z",
  "updatedAt": "2026-11-26T01:00:00.000Z"
}
```

- `name` (`string`, **required**, trimmed)
- `description` (`string`, optional, trimmed, defaults to `""`)
- `mobileNumber` (`string`, optional, trimmed)
- `mobileDetails` (`object`, populated automatically when a valid `mobileNumber` is provided; omitted otherwise)

---

#### 1. Get All Items
- **Endpoint:** `GET /api/items`
- **Description:** Returns all items sorted newest-first (`createdAt: -1`).
- **Success Response (`200 OK`):** JSON array of Item objects.
- **Error Response (`500`):**
  ```json
  { "message": "Server error while fetching items." }
  ```

#### 2. Create an Item
- **Endpoint:** `POST /api/items`
- **Request Body (`application/json`):**
  ```json
  {
    "name": "Work Phone",
    "description": "Company device",
    "mobileNumber": "14158586273"
  }
  ```
  *(Only `name` is required. If `mobileNumber` is omitted or empty, validation is skipped.)*
- **Success Response (`201 Created`):** The created Item JSON object.
- **Error Responses:**
  - `400 Bad Request` (missing `name`):
    ```json
    { "message": "Name is required." }
    ```
  - `400 Bad Request` (invalid number):
    ```json
    { "message": "Invalid mobile number", "details": "Invalid mobile number." }
    ```
  - `500 Internal Server Error` (validation service unavailable/errored, or DB error):
    ```json
    { "message": "Phone validation service unavailable" }
    ```
    *(Or the upstream error `message`, or `"Server error while adding item."`.)*

#### 3. Update an Item
- **Endpoint:** `PUT /api/items/:id`
- **URL Parameter:** `id` — MongoDB `_id` of the item.
- **Request Body (`application/json`):**
  ```json
  {
    "name": "Updated Name",
    "description": "Updated description",
    "mobileNumber": "14158586273"
  }
  ```
- **Behavior:**
  - Only calls the validation service if `mobileNumber` is non-empty **and** differs from the saved `item.mobileNumber`.
  - If `mobileNumber` is empty/omitted, `mobileDetails` is cleared (`undefined`).
- **Success Response (`200 OK`):** The updated Item JSON object.
- **Error Responses:**
  - `404 Not Found`: `{ "message": "Item not found" }`
  - `400 Bad Request`: `{ "message": "Invalid mobile number", "details": "..." }`
  - `500 Internal Server Error`: validation service error or `{ "message": "Server error while updating item." }`

#### 4. Delete an Item
- **Endpoint:** `DELETE /api/items/:id`
- **URL Parameter:** `id` — MongoDB `_id` of the item.
- **Success Response (`200 OK`):**
  ```json
  {
    "message": "Item deleted successfully",
    "deletedItem": { "...": "..." }
  }
  ```
- **Error Responses:**
  - `404 Not Found`: `{ "message": "Item not found" }`
  - `500 Internal Server Error`: `{ "message": "Server error while deleting item." }`

---

### B. Phone Validation Microservice (`http://localhost:3001`)

Defined in `validation-service/index.js`.

#### 1. Validate a Phone Number
- **Endpoint:** `GET /validate`
- **Query Parameter:** `number` (required) — e.g., `/validate?number=14158586273`
- **Success Response (`200 OK`):**
  ```json
  {
    "valid": true,
    "countryCode": "US",
    "dialingCode": "+1",
    "countryName": "United States of America",
    "operatorName": "AT&T Mobility LLC"
  }
  ```
  *(Missing Numverify fields fall back to `null`.)*
- **Error Responses:**
  - `400 Bad Request` (missing `number` query param):
    ```json
    { "valid": false, "message": "Mobile number is required." }
    ```
  - `400 Bad Request` (Numverify returned `valid: false`):
    ```json
    { "valid": false, "message": "Invalid mobile number." }
    ```
  - `500 Internal Server Error`:
    - External API error: `{ "valid": false, "message": "External validation service error: <info>" }`
    - Unexpected error: `{ "valid": false, "message": "Internal server error during validation." }`

#### 2. Health Check
- **Endpoint:** `GET /health`
- **Success Response (`200 OK`):** Plain text `OK`

---

## 4. Codebase Tour & Engineering Review (What's Efficient vs. What to Improve)

### Parts That Are Already Efficient

1. **O(1) Precomputed Dialing Code Lookup (`validation-service/index.js`)**
   - `dialingCodeMap` is built **once** when the server starts (`countryCodes.customList(...)`), instead of scanning a country list on every `/validate` request. Every lookup is a constant-time property access (`dialingCodeMap[isoCode]`).
2. **Skipping Unnecessary External API Calls (`backend/routes/itemRoutes.js`)**
   - `POST /api/items` skips calling `validation-service` when `mobileNumber` is omitted.
   - `PUT /api/items/:id` checks `if (mobileNumber && mobileNumber !== item.mobileNumber)` before calling `validation-service`. Editing an item's `name` or `description` without changing its phone number saves latency and third-party API quota.
3. **Database-Level Sorting (`backend/routes/itemRoutes.js`)**
   - `Item.find().sort({ createdAt: -1 })` delegates sorting to MongoDB rather than loading records and sorting them in Node.js memory.
4. **Automatic Input Trimming & Timestamps (`backend/models/Item.js`)**
   - Mongoose schema options (`trim: true`, `{ timestamps: true }`) keep whitespace clean and maintain `createdAt`/`updatedAt` automatically.
5. **Fast, Isolated Unit Tests (`backend/tests/item.test.js`, `validation-service/tests/validate.test.js`)**
   - Mocking `Item` and `axios` keeps tests fast, deterministic, and runnable without a live database or Numverify credits.

---

### Parts That Should Be Improved With More Time

#### High Priority (Correctness & Reliability)
1. **Unsafe URL Query Construction for Phone Numbers (`backend/routes/itemRoutes.js`)**
   - Both `POST` and `PUT` construct the URL via string interpolation: `` `${process.env.PHONE_SERVICE_URL}?number=${mobileNumber}` ``.
   - **Why it matters:** In URL query strings, `+` (common in international numbers like `+14158586273`) is decoded as a space (`" "`), and characters like `&` or `#` can break query parsing.
   - **Fix:** Pass query parameters via Axios's `params` option (as `validation-service/index.js` already does):
     ```js
     await axios.get(process.env.PHONE_SERVICE_URL, { params: { number: mobileNumber } });
     ```
2. **No Timeouts on HTTP Calls (`backend/routes/itemRoutes.js`, `validation-service/index.js`)**
   - Neither `axios.get` call sets a `timeout`. If Numverify or `validation-service` hangs, the request can hang indefinitely.
   - **Fix:** Add `{ timeout: 5000 }` (or similar) to Axios requests.
3. **Duplicate Validation Logic (`backend/routes/itemRoutes.js`)**
   - The `axios.get` call, `valid` check, and `mobileDetails` mapping are duplicated between `POST /` and `PUT /:id`.
   - **Fix:** Extract a shared helper function (e.g., `fetchMobileDetails(mobileNumber)`).
4. **Invalid MongoDB IDs Return `500` Instead of `400` (`backend/routes/itemRoutes.js`)**
   - `PUT /:id` and `DELETE /:id` pass `req.params.id` straight to Mongoose. Passing a malformed ID causes a `CastError`, which falls into the `500` catch block.
   - **Fix:** Validate `mongoose.Types.ObjectId.isValid(id)` (or handle `CastError` / `ValidationError`) and return `400 Bad Request`. Also add an explicit `if (!name)` check in `PUT /:id` to match `POST /`.

#### Medium Priority (Testing & Maintainability)
5. **Validation Service Tests Recreate the Route Instead of Importing It (`validation-service/tests/validate.test.js`)**
   - `validation-service/tests/validate.test.js` now covers `dialingCode` and `500` error cases, but it still defines a local copy of `/validate` because `validation-service/index.js` immediately calls `app.listen(PORT)`. If `index.js` changes, the tests won't catch regressions.
   - **Fix:** Export `app` separately from `app.listen(...)` in both `validation-service` and `backend` so tests import and exercise the real Express app.
6. **Edge-Case Test Coverage (`backend/tests/item.test.js`)**
   - `GET`, `POST`, `PUT`, and `DELETE` happy paths are covered, but `404` (item not found), `500` (validation service unavailable), and `PUT` when keeping/clearing an existing number still lack tests.
7. **Hardcoded Backend URL & Missing UI Feedback (`frontend/src/App.jsx`)**
   - `API_URL` is hardcoded to `'http://localhost:3000/api/items'`. Use `import.meta.env.VITE_API_URL || 'http://localhost:3000/api/items'`.
   - `fetchItems` and `handleDelete` only log errors with `console.error` instead of showing feedback to the user.
   - `handleEditClick` does not clear an existing `error` banner from a previous action.
   - There is no loading state or disabled submit button while a request is in flight (allowing accidental duplicate submissions).
8. **Developer Ergonomics (`package.json` & `.env.example`)**
   - Add `"start": "node server.js"` to `backend/package.json` and `"start": "node index.js"` to `validation-service/package.json`.
   - Add `.env.example` files in `backend/` and `validation-service/` documenting required environment variables.

#### Lower Priority (Scaling & Security)
9. **No Pagination or Explicit DB Index (`backend/routes/itemRoutes.js`, `backend/models/Item.js`)**
   - `Item.find().sort({ createdAt: -1 })` loads the entire collection at once. Add pagination (`?page=1&limit=20`) and an index on `createdAt` as data grows.
10. **Open CORS & No Caching / Rate Limiting**
    - Both Express apps use `app.use(cors())` without origin restrictions, and repeated lookups of the same phone number call Numverify every time. In production, restrict CORS origins, add rate limiting, and consider caching validation responses.
