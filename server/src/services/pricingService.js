import { applyDiscountPaise } from "../utils/money.js";
import { badRequest } from "../utils/errors.js";

/**
 * Authoritative server-side customer selling price computation (integer paise per pack).
 *
 * Rules:
 * 1. Default is manual selling price.
 * 2. Supplier discounts and trade rates NEVER become customer discounts or selling prices.
 * 3. Optional owner-approved MRP discounts (10% branded / 40% generic) apply ONLY when
 *    settings.discounts.enabled === true AND item.priceGroup matches ('branded' | 'generic')
 *    AND MRP is present.
 * 4. An explicit manual override (batch.sellingPricePaise or item.manualPricePaise) takes
 *    precedence over the automatic discount calculation.
 * 5. Round once to integer paise.
 * 6. Block any selling price exceeding MRP.
 */
export function resolvePackPricing({ item, batch = null, settings }) {
  const mrpPaise =
    batch?.mrpPaise !== null && batch?.mrpPaise !== undefined
      ? batch.mrpPaise
      : item?.mrpPaise ?? null;

  const manualBatchPaise =
    batch?.sellingPricePaise !== null && batch?.sellingPricePaise !== undefined
      ? batch.sellingPricePaise
      : null;

  const manualItemPaise =
    item?.manualPricePaise !== null && item?.manualPricePaise !== undefined
      ? item.manualPricePaise
      : null;

  const discounts = settings?.discounts || {
    enabled: false,
    brandedPercent: 10,
    genericPercent: 40,
  };

  const priceGroup = item?.priceGroup || "none";
  const groupDiscountPercent =
    discounts.enabled && priceGroup === "branded"
      ? discounts.brandedPercent
      : discounts.enabled && priceGroup === "generic"
        ? discounts.genericPercent
        : null;

  // Manual override always takes precedence.
  let sellingPricePaise = null;
  let priceSource = "unset";
  let appliedDiscountPercent = null;
  let appliedPriceGroup = null;

  if (manualBatchPaise !== null) {
    sellingPricePaise = manualBatchPaise;
    priceSource = "manual_batch_override";
  } else if (manualItemPaise !== null) {
    sellingPricePaise = manualItemPaise;
    priceSource = "manual_override";
  } else if (groupDiscountPercent !== null && mrpPaise !== null) {
    sellingPricePaise = applyDiscountPaise(mrpPaise, groupDiscountPercent);
    priceSource = "approved_mrp_discount";
    appliedDiscountPercent = groupDiscountPercent;
    appliedPriceGroup = priceGroup;
  }

  // Never expose or sell above MRP.
  if (
    sellingPricePaise !== null &&
    mrpPaise !== null &&
    sellingPricePaise > mrpPaise
  ) {
    return {
      mrpPaise,
      sellingPricePaise: null,
      priceSource: "blocked_above_mrp",
      appliedDiscountPercent: null,
      appliedPriceGroup: null,
      aboveMrpBlocked: true,
    };
  }

  return {
    mrpPaise,
    sellingPricePaise,
    priceSource,
    appliedDiscountPercent,
    appliedPriceGroup,
    aboveMrpBlocked: false,
  };
}

export function assertPriceNotAboveMrp(sellingPricePaise, mrpPaise, label = "Selling price") {
  if (
    sellingPricePaise !== null &&
    sellingPricePaise !== undefined &&
    mrpPaise !== null &&
    mrpPaise !== undefined &&
    sellingPricePaise > mrpPaise
  ) {
    throw badRequest(
      `${label} (₹${(sellingPricePaise / 100).toFixed(2)}) cannot exceed MRP (₹${(mrpPaise / 100).toFixed(2)}).`,
      "PRICE_EXCEEDS_MRP",
    );
  }
}

export function buildPrescriptionMarking(item) {
  const h1 = item?.schedule === "H1";
  const nrx = Boolean(item?.nrx);
  const marking =
    [h1 ? "H1" : "", nrx ? "NRx" : ""].filter(Boolean).join(" + ") ||
    (item?.schedule === "H" ? "Rx" : "");
  return {
    schedule: item?.schedule || "",
    h1,
    nrx,
    marking,
    rxVerified: Boolean(item?.rxVerified),
  };
}
