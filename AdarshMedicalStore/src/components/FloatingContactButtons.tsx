"use client";

import React from "react";
import { isValidPhone } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";

export function FloatingContactButtons() {
  const { t, read } = useLanguage();
  const { store } = usePublicCatalogue();

  const rawPhone = isValidPhone(store.phone) ? store.phone : "+919628705250";
  const digits = rawPhone.replace(/\D/g, "");
  const displayNumber =
    digits === "919628705250" ? "+91 96287 05250" : rawPhone;

  const message = encodeURIComponent(
    t(
      `Hello ${read(store.name)}, I would like to check medicine availability.`,
      `नमस्ते ${read(store.name)}, मुझे दवा की उपलब्धता की जानकारी चाहिए।`,
    ),
  );

  const whatsappHref = `https://wa.me/${digits}?text=${message}`;
  const callHref = `tel:${rawPhone}`;

  return (
    <div
      className="fab-stack"
      aria-label={t("Quick contact buttons", "तुरंत संपर्क बटन")}
    >
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="fab-btn fab-whatsapp"
        aria-label={t(
          `Chat on WhatsApp (${displayNumber})`,
          `WhatsApp पर संदेश भेजें (${displayNumber})`,
        )}
      >
        <span className="fab-label">
          {t("WhatsApp", "WhatsApp")}
        </span>
        <span className="fab-icon-wrap">
          <img
            src="/assets/whatsapp-3d.webp"
            alt=""
            width={58}
            height={58}
            draggable={false}
          />
        </span>
      </a>

      <a
        href={callHref}
        className="fab-btn fab-call"
        aria-label={t(
          `Call store (${displayNumber})`,
          `दुकान पर कॉल करें (${displayNumber})`,
        )}
      >
        <span className="fab-label">
          {t(`Call ${displayNumber}`, `कॉल ${displayNumber}`)}
        </span>
        <span className="fab-icon-wrap">
          <img
            src="/assets/call-3d.webp"
            alt=""
            width={58}
            height={58}
            draggable={false}
          />
        </span>
      </a>
    </div>
  );
}
