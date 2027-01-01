"use client";

import React from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { isValidPhone } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import type { PageKey } from "./SiteHeader";
import { Icon } from "./Icons";

export function SiteFooter({ current }: { current: PageKey }) {
  const { t, read, href } = useLanguage();
  const { store } = usePublicCatalogue();
  const hasPhone = isValidPhone(store.phone);

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot">
          <Link className="logo" href={href("/")}>
            <img src="/assets/mark.svg" width={42} height={42} alt="" />
            <span>{read(store.name)}</span>
          </Link>
          <nav>
            <Link
              href={href("/")}
              aria-current={current === "index" ? "page" : undefined}
            >
              {t("Home", "होम")}
            </Link>
            <Link
              href={href("/stock")}
              aria-current={current === "stock" ? "page" : undefined}
            >
              {t("Medicine stock", "दवा स्टॉक")}
            </Link>
            <Link
              href={href("/pharmacist")}
              aria-current={current === "pharmacist" ? "page" : undefined}
            >
              {t("Pharmacist", "फार्मासिस्ट")}
            </Link>
            <Link
              href={href("/licences")}
              aria-current={current === "licences" ? "page" : undefined}
            >
              {t("Licences", "लाइसेंस")}
            </Link>
            <Link
              href={href("/visit")}
              aria-current={current === "visit" ? "page" : undefined}
            >
              {t("Visit store", "दुकान का पता")}
            </Link>
          </nav>
        </div>
        <div className="subfoot">
          <span>{read(store.locality)}</span>
          {store.demo && (
            <span>
              {t(
                "Demo site · Fictional store, portrait, credentials and stock",
                "नमूना साइट · सभी विवरण और चित्र उदाहरण हैं।",
              )}
            </span>
          )}
          {hasPhone && (
            <a data-phone="" href={`tel:${store.phone}`}>
              <Icon name="phone" />
              <span>{store.phone}</span>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
