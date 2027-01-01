"use client";

import React, { useState } from "react";
import { formatINR, rateTypes } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function RateGuide() {
  const { t } = useLanguage();
  const { store } = usePublicCatalogue();
  const [rawValue, setRawValue] = useState("100");

  const d = store.discounts;
  const ratesOn =
    Boolean(d) &&
    (store.demo || d.enabled === true) &&
    Number.isInteger(d.branded) &&
    Number.isInteger(d.generic) &&
    d.branded >= 0 &&
    d.branded <= 100 &&
    d.generic >= 0 &&
    d.generic <= 100;

  if (!ratesOn) return null;

  const cleaned = rawValue
    .trim()
    .replace(/[०-९]/g, (ch) => String(ch.charCodeAt(0) - 2406));
  const ok = /^\d{1,6}(?:\.\d{0,2})?$/.test(cleaned) && Number(cleaned) > 0;
  const numericValue = Number(cleaned);

  const hint = !ok
    ? t(
        "Enter an MRP from ₹0.01 to ₹9,99,999.99.",
        "₹0.01 से ₹9,99,999.99 तक की MRP डालें।",
      )
    : store.demo
      ? t(
          "Try any MRP. These sample rates are for illustration only.",
          "MRP बदलकर देखें। ये दरें केवल उदाहरण हैं।",
        )
      : t(
          "Only for packs marked with these discounts.",
          "छूट केवल इन दरों वाले चिह्नित पैक पर है।",
        );

  return (
    <section className="rate-guide" id="savings" aria-labelledby="rate-title">
      <div className="rate-entry">
        <h2 id="rate-title">
          {store.demo
            ? t("Discount example", "छूट का उदाहरण")
            : t("MRP calculator", "MRP पर छूट")}
        </h2>
        <label htmlFor="example-mrp">
          <span>{t("Pack MRP", "पैक की MRP")}</span>
          <span>
            ₹{" "}
            <input
              id="example-mrp"
              type="text"
              inputMode="decimal"
              maxLength={9}
              autoComplete="off"
              value={rawValue}
              aria-describedby="rate-hint"
              aria-invalid={!ok}
              onChange={(e) => setRawValue(e.target.value)}
            />
          </span>
        </label>
      </div>
      <div className="rate-pair" aria-live="polite" aria-atomic="true">
        {rateTypes.map((key) => {
          const pct = key === "generic" ? d.generic : d.branded;
          const computed =
            Math.round((Math.round(numericValue * 100) * (100 - pct)) / 100) / 100;
          return (
            <div key={key}>
              <strong>
                {key === "branded"
                  ? t("Branded", "ब्रांडेड दवा")
                  : t("Generic", "जेनेरिक दवा")}
              </strong>
              <span>
                {pct}
                {t("% off", "% छूट")}
              </span>
              <b id={`${key}-price`}>
                {ok ? formatINR.format(computed) : "—"}
              </b>
            </div>
          );
        })}
      </div>
      <p id="rate-hint">{hint}</p>
    </section>
  );
}
