"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "./LanguageProvider";
import type { PageKey } from "./SiteHeader";
import { Icon } from "./Icons";

export function MobileDock({ current }: { current: PageKey }) {
  const { t, href } = useLanguage();

  return (
    <nav
      className="dock"
      aria-label={t("Quick navigation", "मुख्य पृष्ठों के लिंक")}
    >
      <Link href={href("/")} aria-current={current === "index" ? "page" : undefined}>
        <Icon name="home" />
        <span>{t("Home", "होम")}</span>
      </Link>
      <Link
        href={href("/stock")}
        aria-current={current === "stock" ? "page" : undefined}
      >
        <Icon name="drug" />
        <span>{t("Stock", "स्टॉक")}</span>
      </Link>
      <Link
        href={href("/pharmacist")}
        aria-current={current === "pharmacist" ? "page" : undefined}
      >
        <Icon name="person" />
        <span>{t("Pharmacist", "फार्मासिस्ट")}</span>
      </Link>
      <Link
        href={href("/licences")}
        aria-current={current === "licences" ? "page" : undefined}
      >
        <Icon name="licence" />
        <span>{t("Licences", "लाइसेंस")}</span>
      </Link>
      <Link
        href={href("/visit")}
        aria-current={current === "visit" ? "page" : undefined}
      >
        <Icon name="pin" />
        <span>{t("Visit", "पता")}</span>
      </Link>
    </nav>
  );
}
