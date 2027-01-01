"use client";

import React from "react";
import Link from "next/link";
import { isValidPhone } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { StoreHours } from "./StoreHours";
import type { PageKey } from "./SiteHeader";
import { Icon } from "./Icons";

export function SiteFooter({ current }: { current: PageKey }) {
  const { t, read, href } = useLanguage();
  const { store } = usePublicCatalogue();
  const hasPhone = isValidPhone(store.phone);

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <Link className="logo" href={href("/")}>
              <span className="foot-logo-chip">
                <img
                  src="/assets/logo.png"
                  height={34}
                  alt="A POLO PHARMACY logo"
                  className="brand-logo"
                />
              </span>
              <span>{read(store.name)}</span>
            </Link>
            <p className="foot-address">{read(store.address)}</p>
          </div>

          <div className="foot-col">
            <div className="foot-heading">{t("Quick links", "मुख्य लिंक")}</div>
            <nav aria-label={t("Footer navigation", "फ़ुटर लिंक")}>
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

          <div className="foot-col">
            <div className="foot-heading">
              {t("Store details", "दुकान का विवरण")}
            </div>
            <div className="foot-meta">
              <div className="foot-meta-row foot-delivery-row">
                <Icon name="truck" />
                <span>
                  <strong>{t("Free Home Delivery", "मुफ़्त होम डिलीवरी")}</strong>{" "}
                  {t("(within 4 km of Alipur Bazar)", "(अलीपुर बाज़ार से 4 किमी तक)")}
                </span>
              </div>
              <div className="foot-meta-row foot-camp-row">
                <Icon name="heart" />
                <span>
                  <strong>{t("Free BP, Sugar & Weight", "मुफ़्त BP, शुगर व वज़न")}</strong>{" "}
                  {t("— 15th monthly", "— हर महीने की 15 को")}
                </span>
              </div>
              <div className="foot-meta-row">
                <Icon name="clock" />
                <span>
                  {t("Open daily", "प्रतिदिन खुला")} · <StoreHours />
                </span>
              </div>
              <div className="foot-meta-row">
                <Icon name="licence" />
                <span>
                  {t("Form 20", "फ़ॉर्म 20")}: <strong>{store.form20}</strong>
                </span>
              </div>
              <div className="foot-meta-row">
                <Icon name="licence" />
                <span>
                  {t("Form 21", "फ़ॉर्म 21")}: <strong>{store.form21}</strong>
                </span>
              </div>
              {hasPhone && (
                <a className="foot-meta-row foot-phone" href={`tel:${store.phone}`}>
                  <Icon name="phone" />
                  <span>{store.phone}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="subfoot">
          <span>
            © {new Date().getFullYear()} {read(store.name)} ·{" "}
            {read(store.locality)}
          </span>
        </div>
      </div>
    </footer>
  );
}
