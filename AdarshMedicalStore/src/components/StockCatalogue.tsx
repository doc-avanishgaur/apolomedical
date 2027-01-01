"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { inventory, type CategoryId } from "@/data/stock";
import {
  getItemName,
  getPackSize,
  matchesItem,
  normalizeSearch,
  packInfo,
  rateName,
  rates,
} from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { Icon } from "./Icons";
import { PrescriptionNote } from "./PrescriptionNote";
import { RateGuide } from "./RateGuide";
import { PriceBlock } from "./PriceBlock";
import { PrescriptionButton } from "./PrescriptionButton";

type FilterCategory = "all" | CategoryId;

const FILTER_OPTIONS: ReadonlyArray<{
  id: FilterCategory;
  en: string;
  hi: string;
}> = [
  { id: "all", en: "All items", hi: "सभी" },
  { id: "tablets", en: "Tablets", hi: "गोलियाँ" },
  { id: "liquids", en: "Liquids", hi: "तरल दवाएँ" },
  { id: "first-aid", en: "First aid", hi: "प्राथमिक उपचार" },
  { id: "devices", en: "Devices", hi: "उपकरण" },
];

const VALID_CATEGORIES = new Set<string>(FILTER_OPTIONS.map((f) => f.id));

function isFilterCategory(val: string | null): val is FilterCategory {
  return val !== null && VALID_CATEGORIES.has(val);
}

export function StockCatalogue() {
  const { lang, t, href } = useLanguage();
  const { store, items, exactQuantityShown, source, lastUpdatedIso } = usePublicCatalogue();
  const [category, setCategory] = useState<FilterCategory>("all");
  const [query, setQuery] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [limit, setLimit] = useState(10);
  const [hydrated, setHydrated] = useState(false);

  const queryInputRef = useRef<HTMLInputElement | null>(null);
  const stickyToolsRef = useRef<HTMLDivElement | null>(null);
  const catalogueRef = useRef<HTMLElement | null>(null);

  const restoreFromUrl = useCallback(() => {
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const searchParams = new URLSearchParams(window.location.search);
    const catValue = hashParams.get("category") || searchParams.get("category");
    const nextCategory: FilterCategory = isFilterCategory(catValue)
      ? catValue
      : "all";
    const nextQuery = hashParams.get("q") ?? searchParams.get("q") ?? "";
    const nextAvailable = hashParams.get("available") === "1";

    setCategory(nextCategory);
    setQuery(nextQuery);
    setInStockOnly(nextAvailable);
    setLimit(10);
  }, []);

  useEffect(() => {
    restoreFromUrl();
    setHydrated(true);
    window.addEventListener("hashchange", restoreFromUrl);
    return () => window.removeEventListener("hashchange", restoreFromUrl);
  }, [restoreFromUrl]);

  const saveState = useCallback(
    (nextCat: FilterCategory, nextQ: string, nextAvail: boolean) => {
      if (typeof window === "undefined") return;
      const state = new URLSearchParams({
        category: nextCat,
        q: nextQ,
        available: nextAvail ? "1" : "0",
      });
      try {
        window.history.replaceState(null, "", `#${state.toString()}`);
      } catch {
        window.location.hash = state.toString();
      }
    },
    [],
  );

  const scrollToCatalogueIfSticky = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width:740px)").matches &&
      stickyToolsRef.current &&
      stickyToolsRef.current.getBoundingClientRect().top <= 1
    ) {
      catalogueRef.current?.scrollIntoView({
        behavior: "instant" as ScrollBehavior,
        block: "start",
      });
    }
  }, []);

  const matches = useMemo(() => {
    const needle = normalizeSearch(query);
    return items.filter(
      (row) =>
        (category === "all" || row[5] === category) &&
        (!inStockOnly || row[4] > 0) &&
        matchesItem(row, needle),
    );
  }, [category, inStockOnly, items, query]);

  const visibleRows = matches.slice(0, limit);
  const shownCount = Math.min(limit, matches.length);
  const isDefaultFilter = !query && !inStockOnly && category === "all";

  function handleCategoryButton(next: FilterCategory) {
    setCategory(next);
    setLimit(10);
    saveState(next, query, inStockOnly);
  }

  function handleCategorySelect(next: FilterCategory) {
    setCategory(next);
    setLimit(10);
    saveState(next, query, inStockOnly);
    scrollToCatalogueIfSticky();
  }

  function handleQueryChange(nextQ: string) {
    setQuery(nextQ);
    setLimit(10);
    saveState(category, nextQ, inStockOnly);
    scrollToCatalogueIfSticky();
  }

  function handleAvailableChange(nextAvail: boolean) {
    setInStockOnly(nextAvail);
    setLimit(10);
    saveState(category, query, nextAvail);
    scrollToCatalogueIfSticky();
  }

  function handleClear() {
    setCategory("all");
    setQuery("");
    setInStockOnly(false);
    setLimit(10);
    saveState("all", "", false);
    queryInputRef.current?.focus();
  }

  function handleDownload() {
    const columns = [
      t("Item", "उत्पाद"),
      t("Pack size", "पैक का आकार"),
      t("Packs", "पैक संख्या"),
      "MRP (INR)",
      t("Selling price (INR)", "बिक्री मूल्य (INR)"),
      t("Price group", "मूल्य वर्ग"),
      t("MRP discount (%)", "MRP पर छूट (%)"),
      t("Prescription marking", "पर्चे का चिह्न"),
      t("Updated", "अपडेट"),
      t("Data", "डेटा"),
    ];
    const records = matches.map((row) => {
      const { mrp, price, marking, group } = packInfo(row);
      return [
        getItemName(row, lang),
        getPackSize(row, lang),
        row[4],
        mrp ?? "",
        price ?? "",
        group ? rateName(group, lang) : "",
        group ? rates[group] : "",
        marking,
        store.stockDate,
        store.demo ? "Sample" : "",
      ];
    });
    const quote = (value: string | number) =>
      `"${String(value).replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`;
    const csv = [columns, ...records]
      .map((row) => row.map(quote).join(","))
      .join("\r\n");
    const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `${store.demo ? "sample-" : ""}stock-${store.stockDate}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }

  const searchPlaceholder = t("Search for a medicine", "दवा का नाम लिखें");

  return (
    <section ref={catalogueRef} className="wrap catalogue">
      <div ref={stickyToolsRef} className="sticky-tools">
        <div className="toolbar">
          <label className="finder">
            <Icon name="search" />
            <input
              ref={queryInputRef}
              id="query"
              type="search"
              enterKeyHint="search"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                }
              }}
            />
          </label>
          <label className="category-select">
            <select
              id="category"
              aria-label={t("Category", "श्रेणी")}
              value={category}
              onChange={(e) => {
                const val = e.target.value;
                if (isFilterCategory(val)) {
                  handleCategorySelect(val);
                }
              }}
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {t(opt.en, opt.hi)}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
          <label className="toggle">
            <input
              id="available"
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => handleAvailableChange(e.target.checked)}
            />
            <span>{t("In stock only", "केवल उपलब्ध")}</span>
          </label>
          <button
            type="button"
            className="outline download-desktop"
            id="download"
            disabled={!matches.length}
            onClick={handleDownload}
          >
            <Icon name="download" />
            <span>{t("Download CSV", "CSV डाउनलोड")}</span>
          </button>
        </div>
      </div>

      <div className="filters">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            data-category={opt.id}
            aria-pressed={category === opt.id}
            onClick={() => handleCategoryButton(opt.id)}
          >
            {t(opt.en, opt.hi)}
          </button>
        ))}
      </div>

      {(source === "stale" || source === "unavailable") && (
        <div className="prescription-note" role="status" style={{ marginTop: 14 }}>
          <Icon name="clock" />
          <div>
            <strong>
              {source === "stale"
                ? t(
                    `Showing last saved snapshot (${lastUpdatedIso ? new Date(lastUpdatedIso).toLocaleString("en-IN") : ""}). Confirm availability with store.`,
                    "पिछला सेव किया हुआ स्टॉक दिख रहा है। आने से पहले दुकान से पुष्टि करें।",
                  )
                : t(
                    "Unable to reach live store stock. Please check with the store.",
                    "लाइव स्टॉक लोड नहीं हो सका। कृपया दुकान से पुष्टि करें।",
                  )}
            </strong>
          </div>
        </div>
      )}

      <PrescriptionNote />
      <RateGuide />

      <div className="result-line">
        <span id="total" role="status">
          {hydrated
            ? t(
                `Showing ${shownCount} of ${matches.length} items`,
                `${matches.length} में से ${shownCount} उत्पाद`,
              )
            : ""}
        </span>
        <button
          type="button"
          className="textlink"
          id="clear"
          hidden={isDefaultFilter}
          onClick={handleClear}
        >
          {t("Clear filters", "फ़िल्टर हटाएँ")}
        </button>
      </div>

      <table hidden={!matches.length}>
        <thead>
          <tr>
            <th>{t("Item", "उत्पाद")}</th>
            <th>{t("Pack size", "पैक का आकार")}</th>
            <th>{t("Packs", "पैक संख्या")}</th>
            <th>{t("Price per pack", "प्रति पैक कीमत")}</th>
            <th>{t("Availability", "उपलब्धता")}</th>
          </tr>
        </thead>
        <tbody id="results">
          {visibleRows.map((row) => (
            <tr key={`${row[0]}-${row[2]}`}>
              <td>
                <i className={`art ${row[5]}`} aria-hidden="true" />
                <div>
                  <strong>
                    {getItemName(row, lang)}
                    <small>
                      {getPackSize(row, lang)}
                      {exactQuantityShown ? ` · ${row[4]}${t(" packs", " पैक")}` : ""}
                    </small>
                  </strong>
                  <PrescriptionButton row={row} />
                </div>
              </td>
              <td>{getPackSize(row, lang)}</td>
              <td>{exactQuantityShown ? row[4] : row[4] > 0 ? t("Available", "उपलब्ध") : "0"}</td>
              <td>
                <PriceBlock row={row} />
              </td>
              <td>
                <span className={row[4] > 0 ? "badge" : "badge out"}>
                  {row[4] > 0
                    ? t("In stock", "उपलब्ध")
                    : t("Out of stock", "अनुपलब्ध")}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="empty" hidden={matches.length !== 0}>
        <h2>
          {source === "loading"
            ? t("Loading live stock...", "लाइव स्टॉक लोड हो रहा है...")
            : source === "live" && items.length === 0
              ? t("Live stock list is being updated", "लाइव स्टॉक सूची अपडेट हो रही है")
              : t("No matches found", "कोई उत्पाद नहीं मिला")}
        </h2>
        <p>
          {source === "loading"
            ? t(
                "Fetching the latest verified medicines from the store.",
                "दुकान से ताज़ा सत्यापित दवाएँ लायी जा रही हैं।",
              )
            : source === "live" && items.length === 0
              ? t(
                  "Publish verified medicines from the admin dashboard, or call/WhatsApp the store to confirm availability.",
                  "एडमिन डैशबोर्ड से सत्यापित दवाएँ पब्लिश करें, या उपलब्धता पूछने के लिए कॉल/WhatsApp करें।",
                )
              : t(
                  "Try a shorter name or clear the filters.",
                  "दवा का नाम छोटा करके खोजें या फ़िल्टर हटाएँ।",
                )}
        </p>
        <Link className="button" href={href("/visit")}>
          {t("Store information", "दुकान की जानकारी")}
        </Link>
      </div>

      <button
        type="button"
        className="outline"
        id="more"
        hidden={matches.length <= limit}
        onClick={() => setLimit((prev) => prev + 10)}
      >
        {t("Show more", "और दिखाएँ")}
      </button>

      <div id="mobile-export">
        <button
          type="button"
          className="outline download-mobile"
          disabled={!matches.length}
          onClick={handleDownload}
        >
          <Icon name="download" />
          <span>{t("Download CSV", "CSV डाउनलोड")}</span>
        </button>
      </div>
    </section>
  );
}
