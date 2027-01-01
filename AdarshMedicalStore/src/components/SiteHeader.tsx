"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { isValidPhone } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { Icon } from "./Icons";

export type PageKey = "index" | "stock" | "pharmacist" | "licences" | "visit";

export function SiteHeader({ current }: { current: PageKey }) {
  const { isHindi, t, read, href, toggleLang } = useLanguage();
  const { store } = usePublicCatalogue();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const hasPhone = isValidPhone(store.phone);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > 12 : y > 48));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    function handleClick(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("click", handleClick);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className={`site-header${scrolled ? " scrolled" : ""}`}
    >
      <div className="wrap top">
        <Link className="logo" href={href("/")}>
          <img src="/assets/logo.png" height={42} alt="A POLO PHARMACY logo" className="brand-logo" />
          <span>{read(store.name)}</span>
        </Link>
        <nav
          id="navigation"
          className={`site-nav${menuOpen ? " expanded" : ""}`}
        >
          <Link
            href={href("/stock")}
            aria-current={current === "stock" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {t("Medicine stock", "दवा स्टॉक")}
          </Link>
          <Link
            href={href("/pharmacist")}
            aria-current={current === "pharmacist" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {t("Pharmacist", "फार्मासिस्ट")}
          </Link>
          <Link
            href={href("/licences")}
            aria-current={current === "licences" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {t("Licences", "लाइसेंस")}
          </Link>
          <Link
            className="mobile-only"
            href={href("/visit")}
            aria-current={current === "visit" ? "page" : undefined}
            onClick={() => setMenuOpen(false)}
          >
            {t("Visit store", "दुकान का पता")}
          </Link>
        </nav>
        <div className="actions">
          <button id="lang" type="button" onClick={toggleLang}>
            <Icon name="lang" />
            <span lang={isHindi ? "en" : "hi"}>
              {isHindi ? "English" : "हिन्दी"}
            </span>
          </button>
          <Link className="button visit" href={href("/visit")}>
            <Icon name="pin" />
            <span>{t("Visit store", "दुकान का पता")}</span>
          </Link>
          {hasPhone ? (
            <a
              className="quick-call"
              data-phone=""
              href={`tel:${store.phone}`}
              aria-label={t("Call store", "दुकान पर कॉल करें")}
            >
              <Icon name="phone" />
              <span>{store.phone}</span>
            </a>
          ) : (
            <a className="quick-call" data-phone="" hidden>
              <Icon name="phone" />
              <span />
            </a>
          )}
          <button
            ref={menuBtnRef}
            id="menu"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="navigation"
            aria-label={t("Menu", "मेन्यू")}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>
    </header>
  );
}
