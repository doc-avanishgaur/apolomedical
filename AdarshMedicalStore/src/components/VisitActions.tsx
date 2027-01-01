"use client";

import React, { useState } from "react";
import { pharmacy } from "@/data/store";
import { isValidMapsUrl, isValidPhone } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { Icon } from "./Icons";

export function VisitActions({
  addressRef,
}: {
  addressRef: React.RefObject<HTMLParagraphElement | null>;
}) {
  const { t, read } = useLanguage();
  const { store } = usePublicCatalogue();
  const [message, setMessage] = useState("");
  const hasMaps = isValidMapsUrl(store.mapsUrl);
  const hasPhone = isValidPhone(store.phone);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(read(store.address));
      setMessage(t("Address copied.", "पता कॉपी हुआ।"));
    } catch {
      const selection = window.getSelection();
      if (selection && addressRef.current) {
        selection.selectAllChildren(addressRef.current);
      }
      setMessage(
        t(
          "Address selected. Use Copy on your device.",
          "पता चुना गया। अपने डिवाइस से कॉपी करें।",
        ),
      );
    }
  }

  return (
    <>
      <div className="links">
        {hasMaps && (
          <a className="button" data-maps="" href={store.mapsUrl}>
            <Icon name="pin" />
            <span>{t("Open in Maps", "मैप में खोलें")}</span>
          </a>
        )}
        <button type="button" className="outline" id="copy" onClick={handleCopy}>
          <Icon name="copy" />
          <span>{t("Copy address", "पता कॉपी करें")}</span>
        </button>
        {hasPhone && (
          <a
            data-phone=""
            className="textlink"
            href={`tel:${store.phone}`}
          >
            <Icon name="phone" />
            <span>{store.phone}</span>
          </a>
        )}
      </div>
      <small id="message" role="status">
        {message}
      </small>
    </>
  );
}
