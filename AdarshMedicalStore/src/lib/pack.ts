import { pharmacy, type TextPair } from "@/data/store";
import type { CategoryId, InventoryRow, RateType } from "@/data/stock";

export type LangIndex = 0 | 1;

export const formatINR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const rates = pharmacy.discounts;
export const rateTypes: readonly RateType[] = ["branded", "generic"];

export const ratesOn =
  Boolean(rates) &&
  (pharmacy.demo || rates.enabled === true) &&
  rateTypes.every(
    (k) => Number.isInteger(rates[k]) && rates[k] >= 0 && rates[k] <= 100,
  );

export function t(lang: LangIndex, en: string, hi: string): string {
  return lang === 1 ? hi : en;
}

export function readText(value: TextPair | string, lang: LangIndex): string {
  return typeof value === "string" ? value : value[lang];
}

export function getItemName(row: InventoryRow, lang: LangIndex): string {
  return lang === 1 ? row[1] : row[0];
}

export function getPackSize(row: InventoryRow, lang: LangIndex): string {
  return lang === 1 ? row[3] : row[2];
}

export function rateName(key: RateType, lang: LangIndex): string {
  return key === "generic" ? t(lang, "Generic", "जेनेरिक") : t(lang, "Branded", "ब्रांडेड");
}

export function discountLabel(key: RateType, lang: LangIndex): string {
  return `${rates[key]}${t(lang, "% off", "% छूट")}`;
}

/** Round the final selling price to the nearest paisa. */
export function afterDiscount(mrp: number, key: RateType): number {
  return Math.round((Math.round(mrp * 100) * (100 - rates[key])) / 100) / 100;
}

export interface ComputedPackInfo {
  h1: boolean;
  nrx: boolean;
  marking: string;
  group: RateType | null;
  mrp: number | null;
  price: number | null;
}

function isValidNonNegativeNumber(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

export function packInfo(row: InventoryRow): ComputedPackInfo {
  const { mrp, price: manual, schedule, nrx, rate } = row[6] || {};
  const validMrp = isValidNonNegativeNumber(mrp) ? mrp : null;
  const group: RateType | null =
    ratesOn && validMrp !== null && rate && rateTypes.includes(rate) ? rate : null;
  const price =
    group && validMrp !== null ? afterDiscount(validMrp, group) : manual;
  const validPrice =
    isValidNonNegativeNumber(price) && (validMrp === null || price <= validMrp)
      ? price
      : null;
  const h1 = schedule === "H1";
  const marking =
    [h1 ? "H1" : "", nrx ? "NRx" : ""].filter(Boolean).join(" + ") ||
    (schedule === "H" ? "Rx" : "");

  return {
    h1,
    nrx: Boolean(nrx),
    marking,
    group,
    mrp: validMrp,
    price: validPrice,
  };
}

export function normalizeSearch(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/[\s-]+/g, "");
}

export function matchesItem(row: InventoryRow, term: string): boolean {
  const info = packInfo(row);
  return [
    row[0],
    row[1],
    info.marking,
    info.group || "",
    info.group ? rateName(info.group, 0) : "",
    info.group ? rateName(info.group, 1) : "",
    row[0].startsWith("Sample ") ? "demo" : "",
  ].some((x) => normalizeSearch(x).includes(term));
}

export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? " am" : " pm"}`;
}

export function getStoreHoursText(lang: LangIndex): string {
  return lang === 1
    ? `${pharmacy.opening} – ${pharmacy.closing}`
    : `${formatTime(pharmacy.opening)} – ${formatTime(pharmacy.closing)}`;
}

export function isStoreOpenNow(nowDate: Date = new Date()): boolean {
  const now = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(nowDate);
  const { opening, closing } = pharmacy;
  return opening < closing
    ? now >= opening && now < closing
    : now >= opening || now < closing;
}

export function getStockDateLabel(lang: LangIndex): string {
  const date = new Date(`${pharmacy.stockDate}T00:00:00+05:30`);
  return date.toLocaleDateString(t(lang, "en-IN", "hi-IN"), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export function isValidPhone(phone: string): boolean {
  return /^\+?[0-9]{7,15}$/.test(phone);
}

export function isValidMapsUrl(url: string): boolean {
  return url.startsWith("https://");
}

export function countByCategory(
  rows: readonly InventoryRow[],
  category: CategoryId,
): number {
  return rows.filter((row) => row[5] === category).length;
}

export function withLang(href: string, lang: LangIndex): string {
  if (lang === 0) return href;
  const hashIndex = href.indexOf("#");
  const base = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
  const hash = hashIndex >= 0 ? href.slice(hashIndex) : "";
  const queryIndex = base.indexOf("?");
  const path = queryIndex >= 0 ? base.slice(0, queryIndex) : base;
  const params = new URLSearchParams(queryIndex >= 0 ? base.slice(queryIndex + 1) : "");
  params.set("lang", "hi");
  return `${path}?${params.toString()}${hash}`;
}
