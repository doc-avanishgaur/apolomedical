export const IST_TZ = "Asia/Kolkata";

const istDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Current business date as YYYY-MM-DD in Asia/Kolkata.
 */
export function getIstDateString(date = new Date()) {
  const parts = istDateFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(str) {
  if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Format YYYY-MM-DD as DD/MM/YYYY for UI display.
 */
export function formatDDMMYYYY(dateInput) {
  if (!dateInput) return "";
  const iso =
    typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)
      ? dateInput
      : getIstDateString(new Date(dateInput));
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Parse DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD into YYYY-MM-DD.
 */
export function parseFlexibleDateToIso(raw) {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return getIstDateString(raw);
  }
  const s = String(raw).trim();
  if (isValidIsoDate(s)) return s;
  const dmy = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    const candidate = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return isValidIsoDate(candidate) ? candidate : null;
  }
  return null;
}

/**
 * Parse expiry month/year strings like "08/27", "08/2027", "Aug-27", "2027-08".
 */
const MONTH_NAMES = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

export function parseExpiryMonthYear(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  let match = s.match(/^(\d{1,2})\s*[/-]\s*(\d{2,4})$/);
  if (match) {
    const month = Number(match[1]);
    let year = Number(match[2]);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && year >= 2000 && year <= 2100) {
      return { month, year };
    }
  }
  match = s.match(/^(\d{4})\s*[/-]\s*(\d{1,2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (month >= 1 && month <= 12 && year >= 2000 && year <= 2100) {
      return { month, year };
    }
  }
  match = s.match(/^([A-Za-z]{3,4})[\s/-]*(\d{2,4})$/);
  if (match) {
    const month = MONTH_NAMES[match[1].toLowerCase()];
    let year = Number(match[2]);
    if (year < 100) year += 2000;
    if (month && year >= 2000 && year <= 2100) {
      return { month, year };
    }
  }
  return null;
}

/**
 * Last calendar day of the given expiry month/year as YYYY-MM-DD (or Date at 23:59:59.999 IST).
 */
export function expiryToEndDate(month, year) {
  if (!month || !year) return null;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return new Date(`${iso}T23:59:59.999+05:30`);
}

export function expiryLabel(month, year, notApplicable = false) {
  if (notApplicable) return "N/A";
  if (!month || !year) return "Missing";
  return `${String(month).padStart(2, "0")}/${year}`;
}

export function isBatchExpired(batch, now = new Date()) {
  if (batch?.expiryNotApplicable) return false;
  if (!batch?.expiryMonth || !batch?.expiryYear) return false;
  const end = batch.expiryDate
    ? new Date(batch.expiryDate)
    : expiryToEndDate(batch.expiryMonth, batch.expiryYear);
  if (!end) return false;
  return end.getTime() < now.getTime();
}

export function daysUntilExpiry(batch, now = new Date()) {
  if (batch?.expiryNotApplicable) return null;
  if (!batch?.expiryMonth || !batch?.expiryYear) return null;
  const end = batch.expiryDate
    ? new Date(batch.expiryDate)
    : expiryToEndDate(batch.expiryMonth, batch.expiryYear);
  if (!end) return null;
  return Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
}

export function isOnOrBeforeDate(dateA, dateB) {
  if (!dateA || !dateB) return false;
  return dateA <= dateB;
}

export function normalizeSearchText(text) {
  return String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s-]+/g, "");
}
