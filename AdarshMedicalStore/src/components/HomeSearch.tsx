"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pharmacy } from "@/data/store";
import { inventory } from "@/data/stock";
import {
  getItemName,
  getPackSize,
  matchesItem,
  normalizeSearch,
} from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { Icon } from "./Icons";
import { PriceBlock } from "./PriceBlock";
import { PrescriptionButton } from "./PrescriptionButton";

export function HomeSearch() {
  const { lang, t, href } = useLanguage();
  const { store, items, source } = usePublicCatalogue();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const term = normalizeSearch(query);
  const showSuggestions = focused && term.length > 0;
  const list = term ? items.filter((row) => matchesItem(row, term)) : [];

  const suggestedPills =
    source === "local_demo"
      ? [
          { q: "Paracetamol", label: t("Paracetamol", "पैरासिटामोल") },
          { q: "ORS", label: t("ORS", "ओआरएस") },
          { q: "Cetirizine", label: t("Cetirizine", "सेटिरिज़िन") },
        ]
      : items.slice(0, 3).map((row) => ({
          q: getItemName(row, lang),
          label: getItemName(row, lang),
        }));

  const placeholder = t("Search for a medicine", "दवा का नाम लिखें");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = query.trim();
    const hash = new URLSearchParams({ q }).toString();
    router.push(`${href("/stock")}#${hash}`);
  }

  return (
    <>
      <form
        className="finder"
        role="search"
        action={href("/stock")}
        method="get"
        onSubmit={handleSubmit}
      >
        <Icon name="search" />
        <input
          type="search"
          name="q"
          id="query"
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          autoCapitalize="none"
          spellCheck={false}
          aria-controls="suggestions"
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(true);
          }}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQuery("");
            }
          }}
        />
        <button type="submit" className="button coral hero-search-btn">
          <span>{t("Search", "खोजें")}</span>
          <span aria-hidden="true" className="btn-arrow">→</span>
        </button>
      </form>

      <div id="suggestions" aria-live="polite" hidden={!showSuggestions}>
        {showSuggestions && list.length === 0 && (
          <>
            {t(
              "No matches. Try a shorter name.",
              "कोई मिलान नहीं मिला। छोटा नाम लिखें।",
            )}
          </>
        )}
        {showSuggestions && list.length > 0 && (
          <>
            {store.demo && (
              <small>
                {t(
                  "Sample stock and prices per pack",
                  "नमूना स्टॉक और प्रति पैक कीमतें",
                )}
              </small>
            )}
            {list.slice(0, 3).map((row) => {
              const targetHash = new URLSearchParams({
                q: getItemName(row, lang),
              }).toString();
              return (
                <div key={`${row[0]}-${row[2]}`} className="quick-result">
                  <Link href={`${href("/stock")}#${targetHash}`}>
                    <span>
                      {getItemName(row, lang)}
                      <small>{getPackSize(row, lang)}</small>
                      <PriceBlock row={row} />
                    </span>
                    <span className={row[4] > 0 ? "badge" : "badge out"}>
                      {row[4] > 0
                        ? t("In stock", "उपलब्ध")
                        : t("Out of stock", "अनुपलब्ध")}
                    </span>
                  </Link>
                  <PrescriptionButton row={row} />
                </div>
              );
            })}
            <Link
              className="textlink"
              href={`${href("/stock")}#${new URLSearchParams({ q: query.trim() }).toString()}`}
            >
              {t("See matching stock", "मिलता हुआ स्टॉक देखें")} ({list.length})
            </Link>
          </>
        )}
      </div>

      {suggestedPills.length > 0 && (
        <div className="try" hidden={showSuggestions}>
          <span>{t("Try", "खोजें")}</span>
          {suggestedPills.map((pill) => (
            <Link
              key={pill.q}
              href={`${href("/stock")}#${new URLSearchParams({ q: pill.q }).toString()}`}
            >
              {pill.label}
            </Link>
          ))}
        </div>
      )}

      <Link className="hero-browse-link" href={href("/stock")} hidden={showSuggestions}>
        <span>{t("Browse all medicines", "सभी दवाएँ देखें")}</span>
        <span aria-hidden="true">→</span>
      </Link>
    </>
  );
}
