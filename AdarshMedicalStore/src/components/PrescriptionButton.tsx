"use client";

import React from "react";
import type { InventoryRow } from "@/data/stock";
import { packInfo } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePrescription } from "./PrescriptionProvider";

export function PrescriptionButton({ row }: { row: InventoryRow }) {
  const { t } = useLanguage();
  const { openNotice } = usePrescription();
  const label = packInfo(row).marking;

  if (!label) return null;

  return (
    <button
      className="rx-trigger"
      type="button"
      aria-haspopup="dialog"
      onClick={() => openNotice(row)}
    >
      {label}
      {t(" · Prescription required", " · पर्चा ज़रूरी")}
    </button>
  );
}
