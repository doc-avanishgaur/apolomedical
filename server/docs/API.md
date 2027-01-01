# Bloom Pharmacy API v1 Reference

Base URL: `/api/v1`

Authentication uses persisted HTTP-only cookies (`bloom_session`) paired with a session-bound `X-CSRF-Token` header on all state-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) except `/api/v1/auth/login`.

## Error Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message",
    "details": {}
  }
}
```

## Endpoints & Permissions

### Public (read-only, no cookies required)
- `GET /health` — Minimal status check (`{ status: "ok", time }`).
- `GET /public/catalogue` — Explicit allowlist of published, verified items (excludes costs, supplier discounts, trade rates, GST, suppliers, staff, invoices, expired/quarantined/review batches).

### Auth & Users
- `POST /auth/login` — Body: `{ email, password }`. Rate-limited (15 attempts / 15 min) + 5-failure lockout. Returns `{ user, csrfToken }`.
- `POST /auth/logout` — Authenticated + CSRF. Deletes persisted session.
- `GET /auth/me` — Authenticated. Returns `{ user, csrfToken }`.
- `GET /auth/users` — `owner`.
- `POST /auth/users` — `owner`. Body: `{ name, email, password, roles }`.
- `PATCH /auth/users/:id` — `owner`. Update name, roles, active flag, password.

### Health (authenticated)
- `GET /health/ready` — Verifies MongoDB connection and replica-set transaction capability.

### Dashboard & Alerts
- `GET /dashboard` — Authenticated. Real counts for stock items, low stock, out of stock, upcoming expiry (30/60/90), sales today (IST), bills awaiting review, and recent movements.
- `GET /alerts` — Authenticated. Lists low stock, out of stock, unverified Rx, expiry 30/60/90, expired, review lots, quarantined lots.

### Items & Batches
- `GET /items?q=&category=&filter=&page=&limit=` — Authenticated. Paginated (max `limit=100`).
- `POST /items` — `owner`, `pharmacist`, `staff`. Creates item unverified (`status: "review"`).
- `GET /items/:id` — Authenticated. Item details, batches, FEFO order, movement history.
- `PATCH /items/:id` — `owner` for pricing rules/overrides; `owner`/`pharmacist` for `expiryNotApplicable`; publishing requires prior pharmacist verification.
- `POST /items/:id/rx-verify` — **`pharmacist` only**. Sets `schedule` (`"" | "H" | "H1"`), `nrx`, `rxVerified`, `verified`, `published`.
- `PATCH /items/batches/:batchId` — `pharmacist`/`owner` (releasing a `review` lot requires `pharmacist`; editing MRP/selling override requires `owner`).

### Opening Stock
- `GET /opening/template?format=xlsx|csv` — Authenticated. Downloads opening balance template.
- `POST /opening/inspect` — Multipart `file` (CSV/XLSX). Lists sheets, headers, blocks Packing list sheets, suggests mapping.
- `POST /opening/preview` — Multipart `file` + `sheetName`, `headerRowIndex`, `columnMapping` JSON. Ignores formulas, totals, empty rows; blank qty -> `null` (unknown), `0` -> out of stock.
- `POST /opening/commit` — Transactional commit. Blocks duplicate opening per `(item, batch)`.
- `POST /opening/manual` — Single manual opening balance entry.
- `GET /opening/history` — Import history log.

### Purchases & OCR
- `GET /purchases?status=` — List purchase drafts and posted/historical records.
- `POST /purchases` — Create manual draft.
- `POST /purchases/upload` — Multipart `file` (JPG/PNG/WebP, magic-byte & `sharp` validated, stored privately outside public dirs) + `documentType`, `rotateDeg`. Runs local Tesseract.js OCR (or opt-in vision provider when explicitly approved).
- `GET /purchases/:id` — Draft details including private `ocrRawText`, lines, match candidates, printed totals discrepancies.
- `GET /purchases/:id/image` — Authenticated private image stream.
- `PATCH /purchases/:id` — Save reviewed edits/confirmations as draft.
- `POST /purchases/:id/confirm` — Idempotent transactional confirmation. Purchases dated on or before `openingClosingCountDate` are saved as `historical_recorded` (zero stock movement).

### Sales & Movement Ledger
- `POST /sales` — `{ itemId, batchId, quantity, unitMode: "pack"|"base", mode: "individual"|"daily_total", idempotencyKey? }`. Transactional conditional stock decrement (prevents negative stock & concurrent last-pack races).
- `GET /sales/today?date=YYYY-MM-DD` — Today's sales + paise total.
- `GET /sales/day-total/:itemId?date=YYYY-MM-DD` — Already recorded sales qty for double-entry warning.
- `GET /movements?itemId=&type=&date=&page=&limit=` — Append-only movement ledger.
- `POST /movements/:id/reverse` — Linked append-only reversal movement (`reversesMovementId`).
- `POST /adjustments` — `return_in`, `damage`, `expiry_removal`, `adjustment_in`, `adjustment_out` with required reason.

### Reports, Settings & Audit
- `GET /reports/summary?days=30` — Sales by date + MRP valuation (cost valuation `owner` only).
- `GET /reports/reconcile` — `owner`, `pharmacist`. Compares cached balances vs ledger sum.
- `GET /reports/export?type=stock|movements` — Formula-injection-safe CSV download.
- `GET /settings` / `PATCH /settings` (`owner` only; enabling discounts requires `confirmApproval: true`).
- `GET /audit?page=&limit=` — `owner` only private append-only audit log.
