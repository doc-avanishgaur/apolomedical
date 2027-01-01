"use client";

import React from "react";
import type { InventoryRow } from "@/data/stock";
import { formatINR, packInfo, rateName } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function PriceBlock({ row }: { row: InventoryRow }) {
  const { lang, t } = useLanguage();
  const { store, source } = usePublicCatalogue();
  const isLiveApi = source === "live" || source === "stale";
  const meta = row[6] || {};
  const liveMrp = typeof meta.mrp === "number" ? meta.mrp : null;
  const livePrice = typeof meta.price === "number" ? meta.price : null;
  const liveGroup = meta.rate && store.discounts?.enabled ? meta.rate : null;

  const fallback = packInfo(row);
  const mrp = isLiveApi ? liveMrp : fallback.mrp;
  const price = isLiveApi
    ? livePrice !== null && (liveMrp === null || livePrice <= liveMrp)
      ? livePrice
      : null
    : fallback.price;
  const group = isLiveApi ? liveGroup : fallback.group;
  const pct =
    group === "generic"
      ? store.discounts.generic
      : group === "branded"
        ? store.discounts.branded
        : null;

  return (
    <span className="pack-prices">
      <b>
        {price === null
          ? t("Ask store", "दुकान से पूछें")
          : formatINR.format(price)}
      </b>
      {mrp !== null && <span>MRP {formatINR.format(mrp)}</span>}
      {group && pct !== null && (
        <span className="pack-saving">
          {rateName(group, lang)} · {pct}
          {t("% off", "% छूट")}
        </span>
      )}
    </span>
  );
}
