"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function StockDate() {
  const { lang, t } = useLanguage();
  const { store } = usePublicCatalogue();
  const date = new Date(`${store.stockDate}T00:00:00+05:30`);
  const label = date.toLocaleDateString(t("en-IN", "hi-IN"), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  return <>{label}</>;
}
