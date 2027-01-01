import { parseExpiryMonthYear, parseFlexibleDateToIso } from "../utils/dates.js";
import { rupeesToPaise } from "../utils/money.js";

/**
 * Pure parser for packing lists, tax invoices, and handwritten/printed register OCR text.
 * Never infers prescription schedules (H/H1/NRx) or customer selling prices from text.
 */
export function parseDocumentText(rawText, fallbackDocType = "packing_list") {
  const text = String(rawText || "");
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  let documentType = fallbackDocType;
  if (/tax\s*invoice/i.test(text)) documentType = "tax_invoice";
  else if (/packing\s*list/i.test(text)) documentType = "packing_list";

  let supplier = "";
  let documentNumber = "";
  let documentDate = null;
  const printedTotals = {
    lineCount: null,
    totalQty: null,
    totalAmountPaise: null,
  };

  for (const line of lines.slice(0, 12)) {
    if (!supplier && /(medical|pharma|distribut|agency|agencies|enterpris|traders|drug)/i.test(line) && !/invoice|packing/i.test(line)) {
      supplier = line.slice(0, 140);
    }
    if (!documentNumber) {
      const m = line.match(
        /(?:packing\s*list\s*(?:no\.?|#)|inv(?:oice)?\s*(?:no\.?|#)?|bill\s*(?:no\.?|#)?|doc(?:ument)?\s*(?:no\.?|#)?|\bno\.?|#)\s*[:.-]?\s*([A-Z]{0,6}\d[\w/-]{1,20})/i,
      );
      if (m) documentNumber = m[1].trim().toUpperCase();
    }
    if (!documentDate) {
      const dm = line.match(/(?:date|dt\.?)?\s*[:.-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i);
      if (dm) documentDate = parseFlexibleDateToIso(dm[1]);
    }
  }

  const parsedLines = [];
  const headerSkip =
    /^(s\.?\s*no|sr\.?|sl\.?|item|description|product|particular|qty|mrp|rate|batch|exp|gst|gstin|date|dt\.?|invoice|inv\s*no|bill\s*no|doc\s*no|packing\s*list|supplier|phone|mob|tel|email|address|total|sub\s*total|grand\s*total|net\s*amount|thank|subject|terms|authorised|signature)/i;

  for (const line of lines) {
    // Capture printed totals separately (never import totals as medicine line items).
    const grandTotalMatch = line.match(/(?:grand\s*total|net\s*amount|total\s*amount|bill\s*total)\s*[:₹Rs.]*\s*([\d,]+\.\d{1,2}|[\d,]+)/i);
    if (grandTotalMatch) {
      printedTotals.totalAmountPaise = rupeesToPaise(grandTotalMatch[1]);
      continue;
    }
    const qtyTotalMatch = line.match(/(?:total\s*qty|total\s*quantity|items?\s*qty)\s*[:.-]?\s*(\d+)/i);
    if (qtyTotalMatch) {
      printedTotals.totalQty = Number(qtyTotalMatch[1]);
      continue;
    }
    const countMatch = line.match(/(?:total\s*(?:items?|lines?))\s*[:.-]?\s*(\d+)/i);
    if (countMatch) {
      printedTotals.lineCount = Number(countMatch[1]);
      continue;
    }
    if (/^total\b/i.test(line)) {
      const nums = line.match(/\d[\d,]*(?:\.\d{1,2})?/g) || [];
      if (nums.length >= 2) {
        const last = rupeesToPaise(nums[nums.length - 1]);
        const maybeQty = Number(nums[0].replace(/,/g, ""));
        if (printedTotals.totalAmountPaise === null && last !== null) {
          printedTotals.totalAmountPaise = last;
        }
        if (printedTotals.totalQty === null && Number.isInteger(maybeQty) && maybeQty > 0 && maybeQty < 100000) {
          printedTotals.totalQty = maybeQty;
        }
      }
      continue;
    }

    if (headerSkip.test(line) || line.length < 5) continue;

    // Look for lines containing at least one numeric column (qty / price / amount).
    const hasNumbers = /\d/.test(line);
    if (!hasNumbers) continue;

    // Strip leading serial index ("1.", "02 ", etc.)
    const body = line.replace(/^\d{1,3}[.)\s]+\s*/, "").trim();
    if (!/[A-Za-z]{2,}/.test(body)) continue;

    // Extract expiry if present (e.g. 08/27, Aug-26, 2027-08)
    const expMatch = body.match(/\b(\d{1,2}\/\d{2,4}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[\s/-]*\d{2,4})\b/i);
    const expiryRaw = expMatch ? expMatch[1] : "";
    const expiryParsed = parseExpiryMonthYear(expiryRaw);

    // Extract batch token (preceded by B/Batch or uppercase alphanumeric code >=4 chars with digits)
    const batchMatch =
      body.match(/\b(?:batch|b\.?\s*no\.?)\s*[:.-]?\s*([A-Z0-9-]{3,20})\b/i) ||
      null;
    const batchNumber = batchMatch ? batchMatch[1].toUpperCase() : "";

    // Extract pack size label (e.g. "10's", "10T", "100ML", "15 tab", "200 ml")
    const packMatch = body.match(/\b(\d+\s*(?:tabs?|tablets?|caps?|capsules?|ml|gm|g|s|strip|pcs|unit|bottle|sachet)s?|\d+'s)\b/i);
    const packSizeLabel = packMatch ? packMatch[1].trim() : "";

    // Extract decimal/integer monetary & qty tokens at the trailing portion of the line.
    const cleanForNums = body
      .replace(expMatch?.[0] || "", " ")
      .replace(batchMatch?.[0] || "", " ");

    const numberTokens = cleanForNums.match(/\b\d+(?:\.\d{1,2})?\b/g) || [];
    const trailingDecimals = cleanForNums.match(/\b\d+\.\d{1,2}\b/g) || [];

    // Description is text up to the first price/quantity cluster after the product strength.
    let description = body;
    const splitMatch = body.match(/^([A-Za-z][A-Za-z0-9\s./+()%-]{2,65}?)(?:\s{2,}|\s+(?:\d+\s+(?:\d+\.\d{1,2})))/);
    if (splitMatch) {
      description = splitMatch[1].trim();
    } else {
      description = body.replace(/\s+\d+(?:\.\d{1,2})?(?:\s+\d+(?:\.\d{1,2})?)*\s*$/, "").trim() || body.slice(0, 80);
    }

    let quantity = null;
    let mrpPaise = null;
    let tradeRatePaise = null;
    let supplierDiscountPercent = null;
    let gstPercent = null;
    let lineAmountPaise = null;

    // Heuristic column extraction — all values remain flagged for human review.
    const intCandidates = numberTokens
      .filter((n) => !n.includes("."))
      .map(Number)
      .filter((n) => n > 0 && n < 5000);
    if (intCandidates.length > 0) {
      quantity = intCandidates[intCandidates.length - 1];
    }

    if (trailingDecimals.length >= 1) {
      lineAmountPaise = rupeesToPaise(trailingDecimals[trailingDecimals.length - 1]);
    }
    if (trailingDecimals.length >= 2) {
      mrpPaise = rupeesToPaise(trailingDecimals[0]);
    }
    if (trailingDecimals.length >= 3) {
      tradeRatePaise = rupeesToPaise(trailingDecimals[1]);
    }
    const gstMatch = body.match(/\b(5|12|18|28)\s*%/);
    if (gstMatch) gstPercent = Number(gstMatch[1]);
    const discMatch = body.match(/\b(?:disc|dis|d\.?)\s*[:.-]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*%?/i);
    if (discMatch) supplierDiscountPercent = Number(discMatch[1]);

    const flags = [];
    if (!batchNumber) flags.push("missing_batch");
    if (!expiryParsed) flags.push("missing_expiry");
    if (quantity === null) flags.push("missing_qty");
    if (mrpPaise === null) flags.push("missing_mrp");
    flags.push("needs_match_confirmation");

    parsedLines.push({
      lineIndex: parsedLines.length,
      description: description.slice(0, 200),
      packSizeLabel,
      unitMode: "pack",
      quantity,
      unitsPerPack: 1,
      batchNumber,
      expiryMonth: expiryParsed?.month ?? null,
      expiryYear: expiryParsed?.year ?? null,
      expiryRaw,
      expiryNotApplicable: false,
      mrpPaise,
      supplierDiscountPercent,
      tradeRatePaise,
      gstPercent,
      lineAmountPaise,
      flags,
      matchConfirmed: false,
      createNewItem: false,
      allowReviewLot: !batchNumber || !expiryParsed,
    });
  }

  const discrepancies = computeDiscrepancies(parsedLines, printedTotals);

  return {
    documentType,
    supplier,
    documentNumber,
    documentDate,
    printedTotals,
    lines: parsedLines,
    discrepancies,
  };
}

export function computeDiscrepancies(lines, printedTotals = {}) {
  const discrepancies = [];
  const extractedCount = lines.length;
  const extractedQty = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
  const extractedAmount = lines.reduce(
    (sum, l) => sum + (Number(l.lineAmountPaise) || 0),
    0,
  );

  if (
    printedTotals.lineCount !== null &&
    printedTotals.lineCount !== undefined &&
    printedTotals.lineCount !== extractedCount
  ) {
    discrepancies.push(
      `Line count mismatch: extracted ${extractedCount} vs printed ${printedTotals.lineCount}.`,
    );
  }
  if (
    printedTotals.totalQty !== null &&
    printedTotals.totalQty !== undefined &&
    printedTotals.totalQty !== extractedQty
  ) {
    discrepancies.push(
      `Quantity mismatch: extracted ${extractedQty} vs printed ${printedTotals.totalQty}.`,
    );
  }
  if (
    printedTotals.totalAmountPaise !== null &&
    printedTotals.totalAmountPaise !== undefined &&
    Math.abs(printedTotals.totalAmountPaise - extractedAmount) > 100
  ) {
    discrepancies.push(
      `Total amount mismatch: extracted ₹${(extractedAmount / 100).toFixed(2)} vs printed ₹${(printedTotals.totalAmountPaise / 100).toFixed(2)}.`,
    );
  }
  return discrepancies;
}
