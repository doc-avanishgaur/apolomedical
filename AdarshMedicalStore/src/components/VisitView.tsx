"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteShell } from "./SiteShell";
import { StoreStatus } from "./StoreStatus";
import { StoreHours } from "./StoreHours";
import { VisitActions } from "./VisitActions";
import { StoreMapAnimation } from "./StoreMapAnimation";
import { Icon } from "./Icons";

export function VisitView() {
  const { t, read, href } = useLanguage();
  const { store } = usePublicCatalogue();
  const addressRef = useRef<HTMLParagraphElement | null>(null);

  return (
    <SiteShell current="visit">
      <section className="tint">
        <div className="wrap split location">
          <div>
            <div className="meta">
              <StoreStatus />
              <span>{read(store.locality)}</span>
            </div>
            <h1>{t("Visit our store", "दुकान पर आएँ")}</h1>
            <p className="store-name">{read(store.name)}</p>
            <p ref={addressRef} data-key="address">
              {read(store.address)}
            </p>
            <p className="today">
              <Icon name="clock" />
              <span>{t("Daily", "प्रतिदिन")}</span>{" "}
              <strong>
                <StoreHours />
              </strong>
            </p>
            {store.demo && (
              <p className="notice">
                {t(
                  "This address and schedule are examples.",
                  "यह पता और समय केवल उदाहरण हैं।",
                )}
              </p>
            )}
            <VisitActions addressRef={addressRef} />
          </div>
          <img
            className="shop"
            srcSet="/assets/store-small.webp 540w, /assets/store.webp 1402w"
            sizes="(max-width:740px) 40vw,45vw"
            src="/assets/store.webp"
            alt=""
            width={1402}
            height={1122}
          />
        </div>
      </section>
      <StoreMapAnimation />
      <section className="wrap records section">
        <article>
          <h2>{t("Opening hours", "दुकान का समय")}</h2>
          <dl className="info-list">
            <div>
              <dt>{t("Monday to Saturday", "सोमवार से शनिवार")}</dt>
              <dd>
                <StoreHours />
              </dd>
            </div>
            <div>
              <dt>{t("Sunday", "रविवार")}</dt>
              <dd>
                <StoreHours />
              </dd>
            </div>
          </dl>
          <p className="notice">
            {t(
              "All times are in IST. Holiday hours may vary.",
              "सभी समय भारतीय मानक समय के अनुसार हैं। छुट्टियों में बदलाव हो सकता है।",
            )}
          </p>
        </article>
        <article>
          <h2>{t("Before you leave", "आने से पहले")}</h2>
          <p>
            {t(
              "Check the strength and pack size in our weekly list. Bring your prescription if required.",
              "साप्ताहिक सूची में दवा की शक्ति और पैक का आकार देखें। ज़रूरत पड़ने पर पर्ची साथ लाएँ।",
            )}
          </p>
          <Link className="button" href={href("/stock")}>
            {t("Check stock", "स्टॉक देखें")}
          </Link>
        </article>
      </section>
    </SiteShell>
  );
}
