import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import ExcelJS from "exceljs";
import mongoose from "mongoose";

process.env.NODE_ENV = "test";
process.env.COOKIE_SECRET = "test-secret-key-at-least-32-chars-long-123456";
process.env.TEST_MONGODB_URI =
  process.env.TEST_MONGODB_URI ||
  "mongodb://127.0.0.1:27018/bloom_pharmacy_test?replicaSet=rs0";

const { connectDB, disconnectDB, checkReplicaSetStatus } = await import("../src/config/db.js");
const { createApp } = await import("../src/app.js");
const { User } = await import("../src/models/User.js");
const { Session } = await import("../src/models/Session.js");
const { Item } = await import("../src/models/Item.js");
const { Batch } = await import("../src/models/Batch.js");
const { StockMovement } = await import("../src/models/StockMovement.js");
const { PurchaseDraft } = await import("../src/models/PurchaseDraft.js");
const { StoreSettings } = await import("../src/models/StoreSettings.js");
const { OpeningImport } = await import("../src/models/OpeningImport.js");
const { AuditLog } = await import("../src/models/AuditLog.js");
const { hashPassword } = await import("../src/utils/password.js");
const { parseDocumentText } = await import("../src/ocr/parser.js");
const { reconcileLedger } = await import("../src/services/stockService.js");
const { getOrCreateSettings } = await import("../src/services/settingsService.js");
const { escapeCsvCell } = await import("../src/utils/csv.js");

let app;
let ownerAgent;
let ownerCsrf;
let staffAgent;
let staffCsrf;
let pharmacistAgent;
let pharmacistCsrf;

async function loginAs(email, password) {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/login").send({ email, password });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.body)}`);
  assert.ok(res.body.csrfToken);
  return { agent, csrf: res.body.csrfToken, user: res.body.user };
}

before(async () => {
  await connectDB(process.env.TEST_MONGODB_URI);
  const rs = await checkReplicaSetStatus();
  assert.equal(
    rs.transactionsSupported,
    true,
    "Test MongoDB MUST run as a replica set to verify ACID transactions!",
  );
  app = createApp();
});

after(async () => {
  await disconnectDB();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Session.deleteMany({}),
    Item.deleteMany({}),
    Batch.deleteMany({}),
    StockMovement.collection.deleteMany({}), // Direct collection drop inside isolated test DB
    PurchaseDraft.deleteMany({}),
    StoreSettings.deleteMany({}),
    OpeningImport.deleteMany({}),
    AuditLog.collection.deleteMany({}),
  ]);

  await getOrCreateSettings();

  const pwHash = await hashPassword("TestPass#2027");
  await User.create([
    { name: "Test Owner", email: "owner@test.local", passwordHash: pwHash, roles: ["owner"] },
    { name: "Test Pharmacist", email: "pharma@test.local", passwordHash: pwHash, roles: ["pharmacist"] },
    { name: "Test Staff", email: "staff@test.local", passwordHash: pwHash, roles: ["staff"] },
  ]);

  ({ agent: ownerAgent, csrf: ownerCsrf } = await loginAs("owner@test.local", "TestPass#2027"));
  ({ agent: pharmacistAgent, csrf: pharmacistCsrf } = await loginAs("pharma@test.local", "TestPass#2027"));
  ({ agent: staffAgent, csrf: staffCsrf } = await loginAs("staff@test.local", "TestPass#2027"));
});

describe("Bloom Pharmacy Acceptance Tests", () => {
  it("1. Opening 12 strips, purchase 4, sale 3 leaves 13; repeated confirm leaves 13; historical purchase changes nothing", async () => {
    const createRes = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "STR-12",
        name: "Strip Test Med",
        category: "tablets",
        packSizeLabel: "10 tablets",
        baseUnit: "strip",
        packUnitLabel: "strip",
        unitsPerPack: 1,
        mrpPaise: 10000,
      });
    assert.equal(createRes.status, 201);
    const itemId = createRes.body.item.id;

    // Opening count: 12 strips on 2026-12-20
    const openRes = await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-20",
        batchNumber: "B001",
        expiryMonth: 12,
        expiryYear: 2028,
        mrpPaise: 10000,
        quantity: 12,
        unitMode: "pack",
      });
    assert.equal(openRes.status, 201);
    const batchId = openRes.body.batch._id;

    // Duplicate opening blocked
    const dupOpen = await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-20",
        batchNumber: "B001",
        expiryMonth: 12,
        expiryYear: 2028,
        quantity: 5,
        unitMode: "pack",
      });
    assert.equal(dupOpen.status, 409);

    // Save closing count date
    await ownerAgent
      .patch("/api/v1/settings")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ openingClosingCountDate: "2026-12-20" });

    // Purchase 4 strips AFTER closing count (2026-12-22)
    const draftRes = await staffAgent
      .post("/api/v1/purchases")
      .set("X-CSRF-Token", staffCsrf)
      .send({
        supplier: "Test Supplier",
        documentNumber: "INV-1001",
        documentDate: "2026-12-22",
        lines: [
          {
            lineIndex: 0,
            description: "Strip Test Med",
            matchedItemId: itemId,
            matchConfirmed: true,
            quantity: 4,
            unitMode: "pack",
            unitsPerPack: 1,
            batchNumber: "B001",
            expiryMonth: 12,
            expiryYear: 2028,
            mrpPaise: 10000,
          },
        ],
      });
    assert.equal(draftRes.status, 201);
    const draftId = draftRes.body.draft.id;

    const confirm1 = await staffAgent
      .post(`/api/v1/purchases/${draftId}/confirm`)
      .set("X-CSRF-Token", staffCsrf)
      .send({ idempotencyKey: "confirm-inv-1001" });
    assert.equal(confirm1.status, 200);
    assert.equal(confirm1.body.status, "posted");

    // Repeated confirm MUST be idempotent (still 16)
    const confirm2 = await staffAgent
      .post(`/api/v1/purchases/${draftId}/confirm`)
      .set("X-CSRF-Token", staffCsrf)
      .send({ idempotencyKey: "confirm-inv-1001" });
    assert.equal(confirm2.status, 200);
    assert.equal(confirm2.body.alreadyPosted, true);

    // Sale 3 strips -> leaves 13
    const saleRes = await staffAgent
      .post("/api/v1/sales")
      .set("X-CSRF-Token", staffCsrf)
      .send({
        itemId,
        batchId,
        quantity: 3,
        unitMode: "pack",
      });
    assert.equal(saleRes.status, 201);
    assert.equal(saleRes.body.batch.qtyBase, 13);

    // Historical purchase dated ON OR BEFORE closing count (2026-12-19) -> zero stock movement!
    const histDraft = await staffAgent
      .post("/api/v1/purchases")
      .set("X-CSRF-Token", staffCsrf)
      .send({
        supplier: "Old Supplier",
        documentNumber: "ES00006",
        documentDate: "2026-12-19",
        lines: [
          {
            lineIndex: 0,
            description: "Strip Test Med",
            matchedItemId: itemId,
            matchConfirmed: true,
            quantity: 75,
            unitMode: "pack",
            unitsPerPack: 1,
            batchNumber: "B001",
            allowReviewLot: true,
          },
        ],
      });
    const histConfirm = await staffAgent
      .post(`/api/v1/purchases/${histDraft.body.draft.id}/confirm`)
      .set("X-CSRF-Token", staffCsrf)
      .send({});
    assert.equal(histConfirm.status, 200);
    assert.equal(histConfirm.body.status, "historical_recorded");
    assert.equal(histConfirm.body.movementsCreated, 0);

    const detail = await ownerAgent.get(`/api/v1/items/${itemId}`);
    assert.equal(detail.body.item.cachedQtyBase, 13);

    // Ledger reconciliation must be exact
    const rec = await reconcileLedger();
    assert.equal(rec.ok, true);
  });

  it("2. Two strips of ten, then three tablets sold leaves 17; two simultaneous sales for the last pack cannot both succeed", async () => {
    const createRes = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "TAB-10",
        name: "Tablet Conversion Med",
        category: "tablets",
        packSizeLabel: "10 tablets",
        baseUnit: "tablet",
        packUnitLabel: "strip",
        unitsPerPack: 10,
        mrpPaise: 5000,
      });
    const itemId = createRes.body.item.id;

    // Opening 2 strips (= 20 tablets)
    const openRes = await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-20",
        batchNumber: "T10",
        expiryMonth: 6,
        expiryYear: 2028,
        mrpPaise: 5000,
        quantity: 2,
        unitMode: "pack",
      });
    const batchId = openRes.body.batch._id;
    assert.equal(openRes.body.batch.qtyBase, 20);

    // Sell 3 tablets (base unit) -> leaves 17 tablets!
    const sale1 = await staffAgent
      .post("/api/v1/sales")
      .set("X-CSRF-Token", staffCsrf)
      .send({ itemId, batchId, quantity: 3, unitMode: "base" });
    assert.equal(sale1.status, 201);
    assert.equal(sale1.body.batch.qtyBase, 17);

    // Create a second item with strictly 1 pack left and fire 2 simultaneous sales
    const raceItem = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "LAST-1",
        name: "Last Pack Race",
        category: "devices",
        packSizeLabel: "1 unit",
        baseUnit: "unit",
        packUnitLabel: "unit",
        unitsPerPack: 1,
        mrpPaise: 10000,
      });
    const raceOpen = await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId: raceItem.body.item.id,
        closingCountDate: "2026-12-20",
        batchNumber: "RACE1",
        expiryNotApplicable: true,
        quantity: 1,
        unitMode: "pack",
      });

    const [r1, r2] = await Promise.all([
      staffAgent
        .post("/api/v1/sales")
        .set("X-CSRF-Token", staffCsrf)
        .send({
          itemId: raceItem.body.item.id,
          batchId: raceOpen.body.batch._id,
          quantity: 1,
          unitMode: "pack",
        }),
      ownerAgent
        .post("/api/v1/sales")
        .set("X-CSRF-Token", ownerCsrf)
        .send({
          itemId: raceItem.body.item.id,
          batchId: raceOpen.body.batch._id,
          quantity: 1,
          unitMode: "pack",
        }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.equal(statuses.filter((s) => s === 201).length, 1, `Expected exactly 1 success, got ${statuses}`);
    assert.equal(statuses.filter((s) => s !== 201).length, 1);

    const afterRace = await ownerAgent.get(`/api/v1/items/${raceItem.body.item.id}`);
    assert.equal(afterRace.body.item.cachedQtyBase, 0);
  });

  it("3. OCR draft with missing batch does not alter stock; failed multi-line purchase makes zero partial changes; spreadsheet blocks Packing list tab", async () => {
    const itemRes = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "OCR-1",
        name: "OCR Safe Item",
        category: "tablets",
        packSizeLabel: "10 tablets",
        baseUnit: "tablet",
        packUnitLabel: "strip",
        unitsPerPack: 10,
      });
    const itemId = itemRes.body.item.id;

    // Draft with missing batch does NOT alter stock
    await staffAgent
      .post("/api/v1/purchases")
      .set("X-CSRF-Token", staffCsrf)
      .send({
        supplier: "Dist",
        documentNumber: "DR-MISS",
        documentDate: "2026-12-25",
        lines: [
          {
            lineIndex: 0,
            description: "OCR Safe Item",
            matchedItemId: itemId,
            matchConfirmed: false,
            quantity: 5,
            batchNumber: "",
            allowReviewLot: true,
          },
        ],
      });
    let check = await ownerAgent.get(`/api/v1/items/${itemId}`);
    assert.equal(check.body.item.cachedQtyBase, 0);

    // Multi-line purchase where line 1 is valid & line 2 is unconfirmed -> MUST rollback completely!
    const badMulti = await staffAgent
      .post("/api/v1/purchases")
      .set("X-CSRF-Token", staffCsrf)
      .send({
        supplier: "Dist",
        documentNumber: "DR-MULTI",
        documentDate: "2026-12-26",
        lines: [
          {
            lineIndex: 0,
            description: "Line 1 ok",
            matchedItemId: itemId,
            matchConfirmed: true,
            quantity: 5,
            batchNumber: "B99",
            expiryMonth: 12,
            expiryYear: 2028,
          },
          {
            lineIndex: 1,
            description: "Line 2 unconfirmed",
            matchedItemId: itemId,
            matchConfirmed: false,
            quantity: 3,
            batchNumber: "B100",
            expiryMonth: 12,
            expiryYear: 2028,
          },
        ],
      });
    const badConfirm = await staffAgent
      .post(`/api/v1/purchases/${badMulti.body.draft.id}/confirm`)
      .set("X-CSRF-Token", staffCsrf)
      .send({});
    assert.equal(badConfirm.status, 400);

    check = await ownerAgent.get(`/api/v1/items/${itemId}`);
    assert.equal(check.body.item.cachedQtyBase, 0, "Failed multi-line purchase must NOT commit line 1!");

    // Build an XLSX workbook containing BOTH Stock and Packing list sheets
    const wb = new ExcelJS.Workbook();
    const stockSheet = wb.addWorksheet("Stock");
    stockSheet.addRow(["Code", "Item", "Unit", "Opening Qty"]);
    stockSheet.addRow(["XLS-1", "Excel Med", "strip", 7]);
    stockSheet.addRow(["Total", "", "", { formula: "SUM(D2:D2)" }]);
    const packSheet = wb.addWorksheet("Packing list");
    packSheet.addRow(["Code", "Item", "Unit", "Qty"]);
    packSheet.addRow(["XLS-1", "Excel Med", "strip", 75]);
    const xlsxBuf = Buffer.from(await wb.xlsx.writeBuffer());

    // Inspect marks Packing list sheet as blocked
    const inspectRes = await ownerAgent
      .post("/api/v1/opening/inspect")
      .set("X-CSRF-Token", ownerCsrf)
      .attach("file", xlsxBuf, "register.xlsx");
    assert.equal(inspectRes.status, 200);
    const packingMeta = inspectRes.body.sheets.find((s) => s.name === "Packing list");
    assert.equal(packingMeta.blockedAsPackingList, true);

    // Attempting to preview/import Packing list sheet is rejected with 400
    const blockedRes = await ownerAgent
      .post("/api/v1/opening/preview")
      .set("X-CSRF-Token", ownerCsrf)
      .field("sheetName", "Packing list")
      .field("columnMapping", JSON.stringify({ code: 1, name: 2, unit: 3, openingQty: 4 }))
      .attach("file", xlsxBuf, "register.xlsx");
    assert.equal(blockedRes.status, 400);
    assert.equal(blockedRes.body.error.code, "PACKING_LIST_SHEET_BLOCKED");

    // Verify Stock sheet parses row 2 and ignores Total formula row
    const stockPreview = await ownerAgent
      .post("/api/v1/opening/preview")
      .set("X-CSRF-Token", ownerCsrf)
      .field("sheetName", "Stock")
      .field("columnMapping", JSON.stringify({ code: 1, name: 2, unit: 3, openingQty: 4 }))
      .attach("file", xlsxBuf, "register.xlsx");
    assert.equal(stockPreview.status, 200);
    assert.equal(stockPreview.body.rows.length, 1);
    assert.equal(stockPreview.body.rows[0].openingQty, 7);

    // Pure OCR parser check (synthetic packing list text, zero hardcoded prod data)
    const parsed = parseDocumentText(
      "Sample Distributors\nPacking List No: PL99\nDate: 19/12/2026\n1. Paracetamol 500mg 10 20.00 14.00 140.00\nTotal Amount: 140.00",
    );
    assert.equal(parsed.documentNumber, "PL99");
    assert.equal(parsed.documentDate, "2026-12-19");
    assert.equal(parsed.lines.length, 1);
    assert.ok(parsed.lines[0].flags.includes("missing_batch"));
  });

  it("4. ₹100 MRP gives ₹90 or ₹60 only when enabled; manual override takes precedence; blocks > MRP; supplier discounts never leak", async () => {
    const branded = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "BR-100",
        name: "Branded 100",
        category: "tablets",
        packSizeLabel: "10 tabs",
        baseUnit: "strip",
        packUnitLabel: "strip",
        unitsPerPack: 1,
        priceGroup: "branded",
        mrpPaise: 10000,
      });
    const generic = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "GN-100",
        name: "Generic 100",
        category: "tablets",
        packSizeLabel: "10 tabs",
        baseUnit: "strip",
        packUnitLabel: "strip",
        unitsPerPack: 1,
        priceGroup: "generic",
        mrpPaise: 10000,
      });

    // Disabled by default -> sellingPricePaise is null (manual unset)
    let brDetail = await ownerAgent.get(`/api/v1/items/${branded.body.item.id}`);
    assert.equal(brDetail.body.item.pricing.sellingPricePaise, null);

    // Enable discounts WITHOUT confirmation must fail
    const noConfirm = await ownerAgent
      .patch("/api/v1/settings")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ discounts: { enabled: true, brandedPercent: 10, genericPercent: 40, confirmApproval: false } });
    assert.equal(noConfirm.status, 400);

    // Enable WITH owner approval -> ₹90 (9000p) and ₹60 (6000p)
    const enableRes = await ownerAgent
      .patch("/api/v1/settings")
      .set("X-CSRF-Token", ownerCsrf)
      .send({ discounts: { enabled: true, brandedPercent: 10, genericPercent: 40, confirmApproval: true } });
    assert.equal(enableRes.status, 200);

    brDetail = await ownerAgent.get(`/api/v1/items/${branded.body.item.id}`);
    const gnDetail = await ownerAgent.get(`/api/v1/items/${generic.body.item.id}`);
    assert.equal(brDetail.body.item.pricing.sellingPricePaise, 9000);
    assert.equal(gnDetail.body.item.pricing.sellingPricePaise, 6000);

    // Manual override > MRP blocked
    const aboveMrp = await ownerAgent
      .patch(`/api/v1/items/${branded.body.item.id}`)
      .set("X-CSRF-Token", ownerCsrf)
      .send({ manualPricePaise: 11000 });
    assert.equal(aboveMrp.status, 400);

    // Valid manual override takes precedence over 10% branded discount
    await ownerAgent
      .patch(`/api/v1/items/${branded.body.item.id}`)
      .set("X-CSRF-Token", ownerCsrf)
      .send({ manualPricePaise: 8500, manualPriceOverrideReason: "Counter special" });
    brDetail = await ownerAgent.get(`/api/v1/items/${branded.body.item.id}`);
    assert.equal(brDetail.body.item.pricing.sellingPricePaise, 8500);
    assert.equal(brDetail.body.item.pricing.priceSource, "manual_override");

    // CSV formula injection sanitization
    assert.equal(escapeCsvCell("=SUM(A1:A5)"), `"'=SUM(A1:A5)"`);
  });

  it("5. H1 + NRx verification requires pharmacist; expired lot excluded; public API leaks no private fields", async () => {
    const itemRes = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "RX-BOTH",
        name: "Combined Notice Med",
        nameHi: "संयुक्त सूचना दवा",
        category: "tablets",
        packSizeLabel: "10 tablets",
        baseUnit: "strip",
        packUnitLabel: "strip",
        unitsPerPack: 1,
        mrpPaise: 18000,
        manualPricePaise: 16500,
      });
    const itemId = itemRes.body.item.id;

    // Owner/staff CANNOT run pharmacist-only rx-verify
    const denied = await ownerAgent
      .post(`/api/v1/items/${itemId}/rx-verify`)
      .set("X-CSRF-Token", ownerCsrf)
      .send({ schedule: "H1", nrx: true, verified: true, published: true });
    assert.equal(denied.status, 403);

    // Pharmacist verifies H1 + NRx and publishes
    const verified = await pharmacistAgent
      .post(`/api/v1/items/${itemId}/rx-verify`)
      .set("X-CSRF-Token", pharmacistCsrf)
      .send({ schedule: "H1", nrx: true, verified: true, published: true });
    assert.equal(verified.status, 200);

    // Add one EXPIRED lot (with purchaseCostPaise & supplier) and one ACTIVE lot
    await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-01",
        batchNumber: "EXP-OLD",
        expiryMonth: 1,
        expiryYear: 2024,
        quantity: 5,
        purchaseCostPaise: 9900,
        supplier: "Secret Distributor Pvt Ltd",
      });
    await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-01",
        batchNumber: "ACT-NEW",
        expiryMonth: 12,
        expiryYear: 2028,
        quantity: 3,
        purchaseCostPaise: 10500,
        supplier: "Secret Distributor Pvt Ltd",
      });

    // Public catalogue allowlist check (no auth cookie!)
    const pub = await request(app).get("/api/v1/public/catalogue");
    assert.equal(pub.status, 200);
    assert.equal(pub.body.items.length, 1);
    const pubItem = pub.body.items[0];
    assert.equal(pubItem.prescription.h1, true);
    assert.equal(pubItem.prescription.nrx, true);
    assert.equal(pubItem.prescription.marking, "H1 + NRx");
    assert.equal(pubItem.inStock, true);
    // Private fields MUST NOT exist anywhere in public response
    const rawJson = JSON.stringify(pub.body);
    assert.ok(!rawJson.includes("purchaseCostPaise"));
    assert.ok(!rawJson.includes("Secret Distributor"));
    assert.ok(!rawJson.includes("tradeRatePaise"));

    // Unauthenticated requests to private endpoints return 401
    assert.equal((await request(app).get("/api/v1/dashboard")).status, 401);
    assert.equal((await request(app).get("/api/v1/items")).status, 401);
    assert.equal((await request(app).get("/api/v1/purchases")).status, 401);
    assert.equal((await request(app).get("/api/v1/audit")).status, 401);

    // Selling from expired batch is blocked
    const batches = (await ownerAgent.get(`/api/v1/items/${itemId}`)).body.batches;
    const expiredBatch = batches.find((b) => b.batchNumber === "EXP-OLD");
    const sellExpired = await staffAgent
      .post("/api/v1/sales")
      .set("X-CSRF-Token", staffCsrf)
      .send({ itemId, batchId: expiredBatch.id, quantity: 1 });
    assert.equal(sellExpired.status, 400);
    assert.equal(sellExpired.body.error.code, "BATCH_EXPIRED");
  });

  it("6. End-to-end flow: opening -> purchase -> sale -> dashboard totals -> public stock page + CSRF protection", async () => {
    // Missing CSRF header rejected on state-changing call
    const noCsrf = await ownerAgent
      .post("/api/v1/items")
      .send({ code: "CSRF-1", name: "CSRF Test" });
    assert.equal(noCsrf.status, 403);

    const itemRes = await ownerAgent
      .post("/api/v1/items")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        code: "E2E-1",
        name: "E2E Medicine",
        nameHi: "ई2ई दवा",
        category: "first-aid",
        packSizeLabel: "1 sachet",
        baseUnit: "sachet",
        packUnitLabel: "sachet",
        unitsPerPack: 1,
        mrpPaise: 2400,
        manualPricePaise: 2200,
      });
    const itemId = itemRes.body.item.id;

    await pharmacistAgent
      .post(`/api/v1/items/${itemId}/rx-verify`)
      .set("X-CSRF-Token", pharmacistCsrf)
      .send({ schedule: "", nrx: false, verified: true, published: true });

    const openRes = await ownerAgent
      .post("/api/v1/opening/manual")
      .set("X-CSRF-Token", ownerCsrf)
      .send({
        itemId,
        closingCountDate: "2026-12-20",
        batchNumber: "E2E-B1",
        expiryMonth: 10,
        expiryYear: 2028,
        mrpPaise: 2400,
        quantity: 10,
      });
    const batchId = openRes.body.batch._id;

    await staffAgent
      .post("/api/v1/sales")
      .set("X-CSRF-Token", staffCsrf)
      .send({ itemId, batchId, quantity: 2 });

    const dash = await ownerAgent.get("/api/v1/dashboard");
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stockItems, 1);
    assert.equal(dash.body.salesToday.count, 1);
    assert.equal(dash.body.salesToday.totalPaise, 4400);

    const pub = await request(app).get("/api/v1/public/catalogue");
    assert.equal(pub.status, 200);
    assert.equal(pub.body.items.length, 1);
    assert.equal(pub.body.items[0].sellingPricePaise, 2200);
  });
});
