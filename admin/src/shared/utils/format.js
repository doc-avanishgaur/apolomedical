export const IST_TZ = "Asia/Kolkata";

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

export function rupeesToPaise(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === "") return null;
  const cleaned = String(raw)
    .trim()
    .replace(/[₹,\s]/g, "")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 2406));
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const [rs, frac = ""] = cleaned.split(".");
  return Number(rs) * 100 + Number(frac.padEnd(2, "0"));
}

export function paiseToInput(paise) {
  if (paise === null || paise === undefined) return "";
  return (paise / 100).toFixed(paise % 100 === 0 ? 0 : 2);
}

export function getIstDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value;
  const m = parts.find((p) => p.type === "month")?.value;
  const d = parts.find((p) => p.type === "day")?.value;
  return `${y}-${m}-${d}`;
}

export function formatDDMMYYYY(input) {
  if (!input) return "—";
  const iso =
    typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)
      ? input
      : getIstDateString(new Date(input));
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTimeIST(input) {
  if (!input) return "—";
  const dt = new Date(input);
  const datePart = formatDDMMYYYY(dt);
  const timePart = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(dt);
  return `${datePart}, ${timePart}`;
}

export function expiryLabel(month, year, notApplicable = false) {
  if (notApplicable) return "N/A";
  if (!month || !year) return "Missing";
  return `${String(month).padStart(2, "0")}/${year}`;
}
