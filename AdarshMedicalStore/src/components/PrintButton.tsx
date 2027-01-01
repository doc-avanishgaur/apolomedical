"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";
import { Icon } from "./Icons";

export function PrintButton() {
  const { t } = useLanguage();

  return (
    <button
      id="print"
      type="button"
      className="outline"
      onClick={() => window.print()}
    >
      <Icon name="print" />
      <span>{t("Print details", "विवरण प्रिंट करें")}</span>
    </button>
  );
}
