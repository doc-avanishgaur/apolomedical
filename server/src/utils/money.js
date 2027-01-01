/**
 * Integer-paise monetary helpers.
 * All money values stored in MongoDB and transferred internally use integer paise.
 */
export function rupeesToPaise(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.round(value * 100);
  }
  const normalized = String(value)
    .trim()
    .replace(/[₹,\s]/g, "")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 2406));
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, frac = ""] = normalized.split(".");
  return Number(rupees) * 100 + Number(frac.padEnd(2, "0"));
}

export function paiseToRupees(paise) {
  if (paise === null || paise === undefined) return null;
  return paise / 100;
}

export function formatINRPaise(paise) {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

/**
 * Round once to nearest integer paisa after applying MRP discount percentage.
 */
export function applyDiscountPaise(mrpPaise, discountPercent) {
  if (
    !Number.isInteger(mrpPaise) ||
    mrpPaise < 0 ||
    !Number.isInteger(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100
  ) {
    return null;
  }
  return Math.round((mrpPaise * (100 - discountPercent)) / 100);
}

export function assertValidPaise(value, label = "amount") {
  if (value === null || value === undefined) return null;
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer in paise.`);
  }
  return value;
}
