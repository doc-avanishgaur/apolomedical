"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteShell } from "./SiteShell";
import { StockDate } from "./StockDate";
import { StockCatalogue } from "./StockCatalogue";

export function StockView() {
  const { t } = useLanguage();
  const { store } = usePublicCatalogue();

  return (
    <SiteShell current="stock">
      <section className="banner">
        <div className="wrap banner-hero">
          <div className="banner-copy">
            <p className="kicker">
              <span>{t("Weekly update", "साप्ताहिक अपडेट")}</span> ·{" "}
              <StockDate />
            </p>
            <h1>{t("Medicine stock", "दवा स्टॉक")}</h1>
            <p>
              {t(
                "Confirm availability before you visit.",
                "आने से पहले उपलब्धता की पुष्टि करें।",
              )}
            </p>
            {store.demo && (
              <p className="notice">
                {t("Sample stock & prices", "नमूना स्टॉक और कीमतें")}
              </p>
            )}
          </div>
          <div className="banner-art-wrap">
            <div className="banner-art-blob" aria-hidden="true" />
            <img
              className="banner-art"
              src="/assets/stock.png"
              width={1536}
              height={1024}
              alt={t(
                "Medicine bottles, strips and capsules in a pharmacy basket",
                "दवाइयों की बोतल, पत्ते और कैप्सूल से भरी टोकरी",
              )}
              fetchPriority="high"
            />
          </div>
        </div>
      </section>
      <StockCatalogue />
    </SiteShell>
  );
}
