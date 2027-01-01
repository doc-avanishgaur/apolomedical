"use client";

import React, { useEffect, useState } from "react";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function StoreStatus() {
  const { t } = useLanguage();
  const { store } = usePublicCatalogue();
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => {
      const now = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date());
      const { opening, closing } = store;
      const isOpen =
        opening < closing
          ? now >= opening && now < closing
          : now >= opening || now < closing;
      setOpen(isOpen);
    };
    update();
    const id = window.setInterval(update, 60000);
    return () => window.clearInterval(id);
  }, [store]);

  if (open === null) {
    return <span data-status="">{t("Daily hours", "दैनिक समय")}</span>;
  }

  return (
    <span data-status="" className={open ? undefined : "closed"}>
      {open ? t("Open now", "अभी खुला है") : t("Closed now", "अभी बंद है")}
    </span>
  );
}
