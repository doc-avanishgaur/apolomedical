import crypto from "node:crypto";
import path from "node:path";
import ExcelJS from "exceljs";
import mongoose from "mongoose";
import { Item } from "../models/Item.js";
import { OpeningImport } from "../models/OpeningImport.js";
import { StoreSettings } from "../models/StoreSettings.js";
import { parseExpiryMonthYear } from "../utils/dates.js";
import { rupeesToPaise } from "../utils/money.js";
import { toCsvBuffer } from "../utils/csv.js";
import { badRequest } from "../utils/errors.js";
import { postOpeningBalance } from "./stockService.js";
import { recordAudit } from "./auditService.js";

const PACKING_LIST_SHEET_REGEX = /packing\s*list|invoice|purchase|bill/i;
const STOCK_SHEET_REGEX = /^stock|opening|register|balance|inventory/i;

function unwrapCellValue(cell) {
  if (!cell || cell.value === null || cell.value === undefined) return { value: null, isFormula: false };
  const raw = cell.value;
  if (typeof raw === "object" && ("formula" in raw || "sharedFormula" in raw)) {
    return { value: null, isFormula: true };
  }
  if (typeof raw === "object" && "richText" in raw && Array.isArray(raw.richText)) {
    return {
      value: raw.richText.map((r) => r.text).join("").trim(),
      isFormula: false,
    };
  }
  if (typeof raw === "object" && "text" in raw) {
    return { value: String(raw.text).trim(), isFormula: false };
  }
  if (raw instanceof Date) {
    return { value: raw.toISOString().slice(0, 10), isFormula: false };
  }
  return { value: raw, isFormula: false };
}

function isTotalOrEmptyRow(cells) {
  const nonEmpty = cells.filter((c) => c !== null && c !== undefined && String(c).trim() !== "");
  if (nonEmpty.length === 0) return true;
  const firstText = String(nonEmpty[0]).trim().toLowerCase();
  if (/^(grand\s*total|total|sub\s*total|sum|closing\s*total|note:|remarks:)/.test(firstText)) {
    return true;
  }
  return false;
}

export function isPackingListSheetName(sheetName) {
  return PACKING_LIST_SHEET_REGEX.test(String(sheetName || "").trim());
}

/**
 * Inspect sheets and header row from an uploaded CSV or XLSX buffer.
 */
export async function inspectSpreadsheet(buffer, originalFilename) {
  const ext = path.extname(originalFilename || "").toLowerCase();
  const workbook = new ExcelJS.Workbook();

  if (ext === ".csv") {
    const csvText = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const ws = workbook.addWorksheet("Stock");
    const lines = csvText.split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      // Basic RFC-4180 CSV line parser
      const row = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          row.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      row.push(cur.trim());
      ws.addRow(row);
    }
  } else {
    await workbook.xlsx.load(buffer);
  }

  const sheets = workbook.worksheets.map((ws) => {
    const blockedAsPackingList = isPackingListSheetName(ws.name);
    let headerRowIndex = 1;
    let headers = [];
    for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
      const vals = [];
      ws.getRow(r).eachCell({ includeEmpty: false }, (cell, colNumber) => {
        const { value } = unwrapCellValue(cell);
        if (value !== null && String(value).trim() !== "") {
          vals.push({ col: colNumber, text: String(value).trim() });
        }
      });
      if (vals.length >= 2) {
        headerRowIndex = r;
        headers = vals;
        break;
      }
    }
    return {
      name: ws.name,
      rowCount: ws.rowCount,
      headerRowIndex,
      headers,
      blockedAsPackingList,
      recommended: !blockedAsPackingList && STOCK_SHEET_REGEX.test(ws.name),
    };
  });

  const fileHashSha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  // Auto-suggest column mapping for the first recommended (non-blocked) sheet.
  const preferredSheet =
    sheets.find((s) => s.recommended) ||
    sheets.find((s) => !s.blockedAsPackingList) ||
    null;

  const suggestedMapping = preferredSheet
    ? suggestColumnMapping(preferredSheet.headers)
    : {};

  return {
    fileHashSha256,
    filename: originalFilename,
    sheets,
    preferredSheetName: preferredSheet?.name || null,
    suggestedMapping,
  };
}

function suggestColumnMapping(headers) {
  const map = {};
  for (const h of headers) {
    const lower = h.text.toLowerCase();
    if (!map.code && /\b(code|sku|item\s*code)\b/.test(lower)) map.code = h.col;
    else if (!map.name && /\b(item|medicine|name|product|description)\b/.test(lower)) map.name = h.col;
    else if (!map.unit && /\b(unit|pack|uom|strip|form)\b/.test(lower)) map.unit = h.col;
    else if (!map.openingQty && /\b(opening|qty|quantity|balance|count|closing)\b/.test(lower)) map.openingQty = h.col;
    else if (!map.batchNumber && /\b(batch|lot)\b/.test(lower)) map.batchNumber = h.col;
    else if (!map.expiry && /\b(exp|expiry)\b/.test(lower)) map.expiry = h.col;
    else if (!map.mrp && /\b(mrp)\b/.test(lower)) map.mrp = h.col;
    else if (!map.category && /\b(category|cat|group)\b/.test(lower)) map.category = h.col;
    else if (!map.unitsPerPack && /\b(units?\s*per\s*pack|conversion|per\s*strip)\b/.test(lower)) map.unitsPerPack = h.col;
    else if (!map.strength && /\b(strength|mg|ml)\b/.test(lower)) map.strength = h.col;
    else if (!map.nameHi && /\b(hindi|name_hi)\b/.test(lower)) map.nameHi = h.col;
  }
  return map;
}

/**
 * Parse a specific sheet with explicit column mapping into preview rows & row-level errors.
 * - Explicitly refuses Packing list / Invoice sheets!
 * - Ignores formula cells, total rows, and empty rows.
 * - Missing opening quantity -> null ("unknown"), NOT zero!
 * - Zero -> 0 ("counted out of stock").
 */
export async function parseOpeningSheetRows({
  buffer,
  originalFilename,
  sheetName,
  columnMapping,
  headerRowIndex = 1,
}) {
  if (isPackingListSheetName(sheetName)) {
    throw badRequest(
      `Sheet "${sheetName}" looks like a Packing List / Purchase sheet and cannot be imported as an opening balance.`,
      "PACKING_LIST_SHEET_BLOCKED",
    );
  }

  const ext = path.extname(originalFilename || "").toLowerCase();
  const workbook = new ExcelJS.Workbook();
  if (ext === ".csv") {
    const csvText = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const ws = workbook.addWorksheet(sheetName || "Stock");
    for (const line of csvText.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const row = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') inQuotes = !inQuotes;
        else if (ch === "," && !inQuotes) {
          row.push(cur.trim());
          cur = "";
        } else cur += ch;
      }
      row.push(cur.trim());
      ws.addRow(row);
    }
  } else {
    await workbook.xlsx.load(buffer);
  }

  const ws = sheetName ? workbook.getWorksheet(sheetName) : workbook.worksheets[0];
  if (!ws) throw badRequest(`Sheet "${sheetName}" not found.`, "SHEET_NOT_FOUND");

  const rows = [];
  const errors = [];
  let skippedTotals = 0;
  let skippedFormulas = 0;

  for (let r = headerRowIndex + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const rawValues = [];
    let rowHasFormula = false;
    row.eachCell({ includeEmpty: false }, (cell) => {
      const { value, isFormula } = unwrapCellValue(cell);
      if (isFormula) rowHasFormula = true;
      else rawValues.push(value);
    });

    if (isTotalOrEmptyRow(rawValues)) {
      if (rawValues.length > 0) skippedTotals++;
      continue;
    }

    const readCol = (col) => {
      if (!col) return { value: null, isFormula: false };
      return unwrapCellValue(row.getCell(Number(col)));
    };

    const codeCell = readCol(columnMapping.code);
    const nameCell = readCol(columnMapping.name);
    const unitCell = readCol(columnMapping.unit);
    const qtyCell = readCol(columnMapping.openingQty);
    const batchCell = readCol(columnMapping.batchNumber);
    const expCell = readCol(columnMapping.expiry);
    const mrpCell = readCol(columnMapping.mrp);
    const catCell = readCol(columnMapping.category);
    const uppCell = readCol(columnMapping.unitsPerPack);
    const nameHiCell = readCol(columnMapping.nameHi);
    const strengthCell = readCol(columnMapping.strength);

    if (qtyCell.isFormula) {
      skippedFormulas++;
      errors.push({
        rowNumber: r,
        field: "openingQty",
        message: "Formula cell ignored. Enter the physical counted balance directly.",
      });
      continue;
    }

    const code = codeCell.value !== null ? String(codeCell.value).trim().toUpperCase() : "";
    const name = nameCell.value !== null ? String(nameCell.value).trim() : "";

    if (!code && !name) {
      if (rowHasFormula) skippedFormulas++;
      continue;
    }
    if (!code || !name) {
      errors.push({
        rowNumber: r,
        field: !code ? "code" : "name",
        message: "Both item code and item name are required.",
      });
      continue;
    }

    // Parse opening quantity carefully: blank => null (unknown), 0 => 0 (counted out of stock)
    let openingQty = null;
    if (qtyCell.value !== null && String(qtyCell.value).trim() !== "") {
      const cleaned = String(qtyCell.value).trim().replace(/,/g, "");
      if (!/^\d+$/.test(cleaned)) {
        errors.push({
          rowNumber: r,
          field: "openingQty",
          message: `Invalid opening quantity "${qtyCell.value}". Must be a whole number >= 0.`,
        });
        continue;
      }
      openingQty = Number(cleaned);
    }

    const expiryParsed = expCell.value ? parseExpiryMonthYear(String(expCell.value)) : null;
    const rawCat = catCell.value ? String(catCell.value).trim().toLowerCase() : "tablets";
    const category = ["tablets", "liquids", "first-aid", "devices"].includes(rawCat)
      ? rawCat
      : "tablets";

    const unitsPerPackRaw =
      uppCell.value !== null && String(uppCell.value).trim() !== ""
        ? Number(uppCell.value)
        : 1;
    const unitsPerPack =
      Number.isInteger(unitsPerPackRaw) && unitsPerPackRaw >= 1 ? unitsPerPackRaw : 1;

    rows.push({
      rowNumber: r,
      code,
      name,
      nameHi: nameHiCell.value ? String(nameHiCell.value).trim() : "",
      strength: strengthCell.value ? String(strengthCell.value).trim() : "",
      unitLabel: unitCell.value ? String(unitCell.value).trim().toLowerCase() : "pack",
      unitsPerPack,
      openingQty, // null = unknown, 0 = counted out of stock
      batchNumber: batchCell.value ? String(batchCell.value).trim().toUpperCase() : "",
      expiryMonth: expiryParsed?.month ?? null,
      expiryYear: expiryParsed?.year ?? null,
      mrpPaise: mrpCell.value !== null ? rupeesToPaise(mrpCell.value) : null,
      category,
      flags: [
        ...(openingQty === null ? ["unknown_balance"] : []),
        ...(!batchCell.value ? ["missing_batch"] : []),
        ...(expCell.value && !expiryParsed ? ["invalid_expiry"] : []),
        ...(!expCell.value ? ["missing_expiry"] : []),
      ],
    });
  }

  return {
    rows,
    errors,
    skippedTotals,
    skippedFormulas,
    totalParsed: rows.length,
  };
}

/**
 * Commit validated opening stock rows inside a MongoDB transaction.
 */
export async function commitOpeningRows({
  closingCountDate,
  rows,
  sourceType = "manual",
  filename = "",
  fileHashSha256 = null,
  sheetName = "",
  columnMapping = {},
  actor,
}) {
  if (!closingCountDate || !/^\d{4}-\d{2}-\d{2}$/.test(closingCountDate)) {
    throw badRequest("Valid closingCountDate (YYYY-MM-DD) is required.");
  }

  const session = await mongoose.startSession();
  let importedCount = 0;
  let skippedCount = 0;
  const unresolvedRows = [];
  const errors = [];

  try {
    await session.withTransaction(async () => {
      await StoreSettings.updateOne(
        { slug: "default" },
        { $set: { openingClosingCountDate: closingCountDate } },
        { upsert: true, session },
      );

      for (const row of rows) {
        if (row.openingQty === null || row.openingQty === undefined) {
          skippedCount++;
          unresolvedRows.push({
            code: row.code,
            name: row.name,
            reason: "Blank opening balance (unknown — skipped pending reconciliation).",
          });
          continue;
        }

        let item = await Item.findOne({ code: row.code.toUpperCase() }).session(session);
        if (!item) {
          [item] = await Item.create(
            [
              {
                code: row.code.toUpperCase(),
                name: row.name,
                nameHi: row.nameHi || "",
                strength: row.strength || "",
                category: row.category || "tablets",
                baseUnit: row.unitLabel || "unit",
                packUnitLabel: row.unitLabel || "pack",
                unitsPerPack: row.unitsPerPack || 1,
                packSizeLabel: row.unitLabel || "1 unit",
                mrpPaise: row.mrpPaise ?? null,
                verified: false,
                published: false,
                status: "review",
                cachedQtyBase: 0,
              },
            ],
            { session },
          );
        }

        try {
          const res = await postOpeningBalance({
            itemId: item._id,
            batchNumber: row.batchNumber || "",
            expiryMonth: row.expiryMonth ?? null,
            expiryYear: row.expiryYear ?? null,
            mrpPaise: row.mrpPaise ?? null,
            quantity: row.openingQty,
            unitMode: row.unitMode || "pack",
            closingCountDate,
            actor,
            externalSession: session,
          });
          if (res.status === "recorded_for_review") {
            unresolvedRows.push({
              code: row.code,
              name: row.name,
              reason: "Missing batch or expiry — saved to review lot.",
            });
          }
          importedCount++;
        } catch (err) {
          if (err?.code === "DUPLICATE_OPENING") {
            errors.push({
              code: row.code,
              message: err.message,
            });
          } else {
            throw err;
          }
        }
      }

      const [importRecord] = await OpeningImport.create(
        [
          {
            closingCountDate,
            sourceType,
            filename,
            fileHashSha256,
            sheetName,
            columnMapping,
            totalRows: rows.length,
            importedCount,
            skippedCount,
            errorCount: errors.length,
            errors,
            unresolvedRows,
            status:
              unresolvedRows.length > 0 || errors.length > 0
                ? "partial_with_unresolved"
                : "committed",
            createdBy: actor._id,
            committedAt: new Date(),
          },
        ],
        { session },
      );

      await recordAudit({
        actor,
        action: "opening.import_committed",
        entityType: "opening_import",
        entityId: importRecord._id,
        summary: `Opening import (${sourceType}) on ${closingCountDate}: ${importedCount} imported, ${skippedCount} unknown/skipped, ${errors.length} errors.`,
        session,
      });
    });

    return { importedCount, skippedCount, unresolvedRows, errors };
  } finally {
    await session.endSession();
  }
}

export async function generateOpeningTemplate(format = "xlsx") {
  const headers = [
    "Code",
    "Item",
    "Unit",
    "Opening Qty",
    "Batch",
    "Expiry (MM/YYYY)",
    "MRP (INR)",
    "Category",
    "Units Per Pack",
  ];
  const sampleRows = [
    ["MED-001", "Paracetamol 500 mg", "strip", 12, "B101", "08/2028", 20, "tablets", 10],
    ["MED-002", "ORS Sachet", "sachet", 0, "ORS202", "12/2027", 24, "first-aid", 1],
    ["MED-003", "Calamine Lotion 100ml", "bottle", "", "", "", 96, "liquids", 1],
  ];

  if (format === "csv") {
    return {
      mime: "text/csv;charset=utf-8",
      filename: "bloom-opening-stock-template.csv",
      buffer: toCsvBuffer(headers, sampleRows),
    };
  }

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet("Stock");
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true };
  for (const r of sampleRows) ws.addRow(r);
  ws.columns.forEach((col) => {
    col.width = 18;
  });

  const notes = workbook.addWorksheet("Instructions");
  notes.addRow(["Bloom Opening Stock Template"]);
  notes.addRow(["1. Fill physical counted stock ONLY on the 'Stock' sheet."]);
  notes.addRow(["2. Leave 'Opening Qty' blank if not yet counted (unknown). Enter 0 if counted and out of stock."]);
  notes.addRow(["3. Do NOT enter formulas or total rows on the Stock sheet."]);
  notes.addRow(["4. Categories allowed: tablets, liquids, first-aid, devices."]);

  const buffer = await workbook.xlsx.writeBuffer();
  return {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    filename: "bloom-opening-stock-template.xlsx",
    buffer: Buffer.from(buffer),
  };
}
