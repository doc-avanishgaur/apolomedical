import { Item } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { getIstDateString, isBatchExpired } from "../utils/dates.js";
import { getOrCreateSettings } from "./settingsService.js";
import { buildPrescriptionMarking, resolvePackPricing } from "./pricingService.js";

/**
 * STRICT read-only allowlist serializer for the public Bloom website API.
 * ONLY published, verified, active items are returned.
 * Expired, quarantined, and review batches are excluded from public availability.
 * Private fields (purchaseCost, tradeRate, supplierDiscount, supplier, GST, margins,
 * invoices, staff, audit records) are NEVER returned.
 */
export async function getPublicCatalogue(now = new Date()) {
  const settings = await getOrCreateSettings();

  const [items, batches] = await Promise.all([
    Item.find({
      active: true,
      published: true,
      verified: true,
      status: "active",
    })
      .select(
        "code name nameHi strength dosageForm category packSizeLabel packSizeLabelHi baseUnit packUnitLabel unitsPerPack priceGroup mrpPaise manualPricePaise schedule nrx rxVerified",
      )
      .sort({ name: 1 })
      .lean(),
    Batch.find({ status: "active", qtyBase: { $gt: 0 } })
      .select("itemId qtyBase mrpPaise sellingPricePaise expiryMonth expiryYear expiryDate expiryNotApplicable")
      .lean(),
  ]);

  const batchesByItem = new Map();
  for (const b of batches) {
    if (isBatchExpired(b, now)) continue;
    const key = String(b.itemId);
    const list = batchesByItem.get(key) || [];
    list.push(b);
    batchesByItem.set(key, list);
  }

  const publicItems = items.map((item) => {
    const validBatches = (batchesByItem.get(String(item._id)) || []).sort((a, b) => {
      if (a.expiryNotApplicable && b.expiryNotApplicable) return 0;
      if (a.expiryNotApplicable) return 1;
      if (b.expiryNotApplicable) return -1;
      return (a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity) -
        (b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity);
    });

    const totalBaseQty = validBatches.reduce((sum, b) => sum + b.qtyBase, 0);
    const unitsPerPack = Math.max(1, item.unitsPerPack || 1);
    const availablePacks = Math.floor(totalBaseQty / unitsPerPack);
    const inStock = totalBaseQty > 0;

    // Use earliest-expiring active batch for pack price, or fall back to item defaults.
    const primaryBatch = validBatches[0] || null;
    const pricing = resolvePackPricing({ item, batch: primaryBatch, settings });
    const rx = buildPrescriptionMarking(item);

    return {
      code: item.code,
      name: item.name,
      nameHi: item.nameHi || item.name,
      strength: item.strength || "",
      dosageForm: item.dosageForm || "",
      category: item.category,
      packSize: item.packSizeLabel || "1 unit",
      packSizeHi: item.packSizeLabelHi || item.packSizeLabel || "1 unit",
      inStock,
      ...(settings.exactPublicQuantity
        ? { availablePacks, availableBaseQty: totalBaseQty }
        : {}),
      mrpPaise: pricing.mrpPaise,
      sellingPricePaise: pricing.sellingPricePaise,
      priceGroup: pricing.appliedPriceGroup,
      discountPercent: pricing.appliedDiscountPercent,
      prescription: {
        schedule: rx.schedule,
        h1: rx.h1,
        nrx: rx.nrx,
        marking: rx.marking,
        verified: rx.rxVerified,
      },
    };
  });

  const stockUpdatedAt = settings.stockUpdatedAt || new Date();

  return {
    store: {
      name: settings.name,
      locality: settings.locality,
      address: settings.address,
      state: settings.state,
      phone: settings.phone,
      mapsUrl: settings.mapsUrl,
      opening: settings.opening,
      closing: settings.closing,
      pharmacist: settings.pharmacistName,
      registration: settings.registration,
      qualification: settings.qualification || "",
      holder: settings.holder,
      constitution: settings.constitution || { en: "", hi: "" },
      form20: settings.form20,
      form21: settings.form21,
      issueDate: settings.issueDate || "",
      validUpto: settings.validUpto || "",
      fileNo: settings.fileNo || "",
      siteId: settings.siteId || "",
      authority: settings.authority || { en: "", hi: "" },
      demo: Boolean(settings.demo),
      exactPublicQuantity: Boolean(settings.exactPublicQuantity),
      discounts: {
        enabled: Boolean(settings.discounts?.enabled),
        branded: settings.discounts?.brandedPercent ?? 10,
        generic: settings.discounts?.genericPercent ?? 40,
      },
    },
    stockUpdatedAt: new Date(stockUpdatedAt).toISOString(),
    stockDate: getIstDateString(new Date(stockUpdatedAt)),
    items: publicItems,
  };
}
