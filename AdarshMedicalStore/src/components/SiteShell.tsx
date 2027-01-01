"use client";

import React, { useEffect } from "react";
import { pharmacy } from "@/data/store";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteHeader, type PageKey } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { MobileDock } from "./MobileDock";
import { FloatingContactButtons } from "./FloatingContactButtons";

const PAGE_TITLES: Record<PageKey, readonly [string, string]> = {
  index: ["Home", "होम"],
  stock: ["Medicine stock", "दवा स्टॉक"],
  pharmacist: ["Pharmacist", "फार्मासिस्ट"],
  licences: ["Licences", "लाइसेंस"],
  visit: ["Visit store", "दुकान का पता"],
};

export function SiteShell({
  current,
  children,
}: {
  current: PageKey;
  children: React.ReactNode;
}) {
  const { t, read } = useLanguage();
  const { store } = usePublicCatalogue();
  const [enTitle, hiTitle] = PAGE_TITLES[current];

  useEffect(() => {
    document.title = `${t(enTitle, hiTitle)} · ${read(store.name)}`;
  }, [enTitle, hiTitle, read, store.name, t]);

  return (
    <div data-page={current}>
      <a className="skip" href="#content">
        {t("Skip to content", "मुख्य भाग पर जाएँ")}
      </a>
      <SiteHeader current={current} />
      <main id="content" className="site-main">
        {children}
      </main>
      <FloatingContactButtons />
      <MobileDock current={current} />
      <SiteFooter current={current} />
    </div>
  );
}
