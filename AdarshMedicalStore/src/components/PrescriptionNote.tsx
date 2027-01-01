"use client";

import React from "react";
import { useLanguage } from "./LanguageProvider";
import { usePrescription } from "./PrescriptionProvider";
import { Icon } from "./Icons";

export function PrescriptionNote() {
  const { t } = useLanguage();
  const { openNotice } = usePrescription();

  return (
    <div className="prescription-note">
      <Icon name="licence" />
      <div>
        <strong>
          {t(
            "H1 and NRx medicines require a prescription",
            "H1 और NRx दवाओं के लिए पर्चा ज़रूरी है",
          )}
        </strong>
        <button
          type="button"
          data-notice=""
          aria-haspopup="dialog"
          onClick={() => openNotice()}
        >
          {t("Read notice", "पूरी सूचना पढ़ें")}
        </button>
      </div>
    </div>
  );
}
