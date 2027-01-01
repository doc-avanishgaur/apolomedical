import type { PharmacyConfig } from "@/data/store";
import type { CategoryId, InventoryRow, RateType, ScheduleType } from "@/data/stock";

export interface PublicApiItem {
  code: string;
  name: string;
  nameHi: string;
  strength?: string;
  dosageForm?: string;
  category: CategoryId;
  packSize: string;
  packSizeHi: string;
  inStock: boolean;
  availablePacks?: number;
  availableBaseQty?: number;
  mrpPaise: number | null;
  sellingPricePaise: number | null;
  priceGroup: RateType | null;
  discountPercent: number | null;
  prescription: {
    schedule: ScheduleType;
    h1: boolean;
    nrx: boolean;
    marking: string;
    verified: boolean;
  };
}

export interface PublicApiPayload {
  store: {
    name: { en: string; hi: string };
    locality: { en: string; hi: string };
    address: { en: string; hi: string };
    state: string;
    phone: string;
    mapsUrl: string;
    opening: string;
    closing: string;
    pharmacist: { en: string; hi: string };
    registration: string;
    qualification?: string;
    holder: { en: string; hi: string };
    constitution?: { en: string; hi: string };
    form20: string;
    form21: string;
    issueDate?: string;
    validUpto?: string;
    fileNo?: string;
    siteId?: string;
    authority?: { en: string; hi: string };
    demo: boolean;
    exactPublicQuantity: boolean;
    discounts: {
      enabled: boolean;
      branded: number;
      generic: number;
    };
  };
  stockUpdatedAt: string;
  stockDate: string;
  items: PublicApiItem[];
}

export const PUBLIC_API_BASE = (
  process.env.NEXT_PUBLIC_BLOOM_API_URL || ""
).replace(/\/$/, "");

export function mapPublicStoreToConfig(payload: PublicApiPayload): PharmacyConfig {
  const s = payload.store;
  return {
    demo: Boolean(s.demo),
    discounts: {
      enabled: Boolean(s.discounts?.enabled),
      branded: s.discounts?.branded ?? 10,
      generic: s.discounts?.generic ?? 40,
    },
    name: [s.name?.en || "A POLO PHARMACY", s.name?.hi || s.name?.en || "ए पोलो फ़ार्मेसी"],
    locality: [s.locality?.en || s.state || "", s.locality?.hi || s.locality?.en || ""],
    address: [s.address?.en || "", s.address?.hi || s.address?.en || ""],
    phone: s.phone || "",
    mapsUrl: s.mapsUrl || "",
    opening: s.opening || "08:00",
    closing: s.closing || "22:00",
    pharmacist: [s.pharmacist?.en || "", s.pharmacist?.hi || s.pharmacist?.en || ""],
    registration: s.registration || "",
    ...(s.qualification ? { qualification: s.qualification } : {}),
    holder: [s.holder?.en || "", s.holder?.hi || s.holder?.en || ""],
    ...(s.constitution?.en
      ? { constitution: [s.constitution.en, s.constitution.hi || s.constitution.en] as const }
      : {}),
    form20: s.form20 || "",
    form21: s.form21 || "",
    ...(s.issueDate ? { issueDate: s.issueDate } : {}),
    ...(s.validUpto ? { validUpto: s.validUpto } : {}),
    ...(s.fileNo ? { fileNo: s.fileNo } : {}),
    ...(s.siteId ? { siteId: s.siteId } : {}),
    ...(s.authority?.en
      ? { authority: [s.authority.en, s.authority.hi || s.authority.en] as const }
      : {}),
    stockDate: payload.stockDate,
  };
}

export function mapPublicItemsToRows(items: PublicApiItem[]): InventoryRow[] {
  return items.map((item) => {
    const packs =
      typeof item.availablePacks === "number"
        ? item.availablePacks
        : item.inStock
          ? 1
          : 0;
    const mrp = item.mrpPaise !== null && item.mrpPaise !== undefined ? item.mrpPaise / 100 : null;
    const price =
      item.sellingPricePaise !== null && item.sellingPricePaise !== undefined
        ? item.sellingPricePaise / 100
        : null;
    return [
      item.name,
      item.nameHi || item.name,
      item.packSize || "1 unit",
      item.packSizeHi || item.packSize || "1 unit",
      packs,
      item.category,
      {
        mrp,
        price,
        schedule: item.prescription?.schedule || "",
        nrx: Boolean(item.prescription?.nrx),
        ...(item.priceGroup ? { rate: item.priceGroup } : {}),
      },
    ];
  });
}

const CACHE_KEY = "bloom_public_catalogue_cache_v1";

export function readCachedCatalogue(): { fetchedAt: number; payload: PublicApiPayload } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeCachedCatalogue(payload: PublicApiPayload) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ fetchedAt: Date.now(), payload }),
    );
  } catch {
    // Ignore quota errors
  }
}

export async function fetchPublicCatalogue(): Promise<PublicApiPayload> {
  if (!PUBLIC_API_BASE) {
    throw new Error("API base URL not configured");
  }
  const res = await fetch(`${PUBLIC_API_BASE}/api/v1/public/catalogue`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API returned HTTP ${res.status}`);
  }
  return res.json();
}
