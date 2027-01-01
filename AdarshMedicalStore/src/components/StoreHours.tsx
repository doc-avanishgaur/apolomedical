"use client";

import React from "react";
import { formatTime } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function StoreHours() {
  const { lang } = useLanguage();
  const { store } = usePublicCatalogue();
  return (
    <>
      {lang === 1
        ? `${store.opening} – ${store.closing}`
        : `${formatTime(store.opening)} – ${formatTime(store.closing)}`}
    </>
  );
}
