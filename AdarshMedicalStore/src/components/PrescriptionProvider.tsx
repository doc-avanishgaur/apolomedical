"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import type { InventoryRow } from "@/data/stock";
import { packInfo } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { Icon } from "./Icons";

interface PrescriptionContextValue {
  openNotice: (row?: InventoryRow) => void;
  closeNotice: () => void;
}

const PrescriptionContext = createContext<PrescriptionContextValue | null>(null);

export function PrescriptionProvider({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedRow, setSelectedRow] = useState<InventoryRow | null>(null);
  const { lang, t } = useLanguage();

  const openNotice = useCallback((row?: InventoryRow) => {
    setSelectedRow(row ?? null);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const closeNotice = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  const value = useMemo<PrescriptionContextValue>(
    () => ({ openNotice, closeNotice }),
    [openNotice, closeNotice],
  );

  const info = selectedRow ? packInfo(selectedRow) : null;
  const hideH1 = Boolean(info && !info.h1);
  const hideNrx = Boolean(info && !info.nrx);

  return (
    <PrescriptionContext.Provider value={value}>
      {children}
      <dialog
        ref={dialogRef}
        id="rx-info"
        aria-labelledby="rx-title"
        aria-describedby="rx-text"
        onClose={() => setSelectedRow(null)}
      >
        <button
          id="rx-close"
          type="button"
          aria-label={t("Close", "बंद करें")}
          onClick={closeNotice}
        >
          <Icon name="close" />
        </button>
        <p className="kicker">{t("Prescription notice", "दवा संबंधी सूचना")}</p>
        <h2 id="rx-title">
          {selectedRow
            ? selectedRow[lang]
            : t("Schedule H1 & NRx", "शेड्यूल H1 और NRx")}
        </h2>
        <div id="rx-text">
          <p>
            {t(
              "Bring a valid prescription from a registered medical practitioner. The pharmacy can dispense this medicine only against a prescription.",
              "यह दवा केवल पंजीकृत चिकित्सक के वैध पर्चे पर दी जाती है। दुकान पर पर्चा साथ लाएँ।",
            )}
          </p>
          <p id="h1-message" hidden={hideH1}>
            {t(
              "Using a Schedule H1 medicine without medical advice can be dangerous.",
              "शेड्यूल H1 की दवा बिना डॉक्टर की सलाह के लेना खतरनाक हो सकता है।",
            )}
          </p>
          <p id="nrx-message" hidden={hideNrx}>
            {t(
              "Medicines marked NRx are subject to additional controls. The pharmacist will check your prescription and any other applicable requirements.",
              "NRx चिह्न वाली दवाओं पर अतिरिक्त कानूनी नियंत्रण लागू होते हैं। फार्मासिस्ट पर्चे और अन्य ज़रूरी शर्तों की जाँच करेंगे।",
            )}
          </p>
        </div>
        <button id="rx-ok" type="button" className="button" onClick={closeNotice}>
          {t("Got it", "समझ गया")}
        </button>
      </dialog>
    </PrescriptionContext.Provider>
  );
}

export function usePrescription(): PrescriptionContextValue {
  const ctx = useContext(PrescriptionContext);
  if (!ctx) {
    throw new Error("usePrescription must be used within a PrescriptionProvider");
  }
  return ctx;
}
