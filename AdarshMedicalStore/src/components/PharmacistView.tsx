"use client";

import React from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteShell } from "./SiteShell";
import { Icon } from "./Icons";

export function PharmacistView() {
  const { t, read, href } = useLanguage();
  const { store } = usePublicCatalogue();

  return (
    <SiteShell current="pharmacist">
      <section className="tint">
        <div className="wrap split profile">
          <img
            className="portrait"
            src="/assets/doctor.png"
            alt={t("Pharmacist", "फार्मासिस्ट")}
            width={1402}
            height={1122}
          />
          <div>
            <p className="kicker">
              {t("Registered pharmacist", "पंजीकृत फार्मासिस्ट")}
            </p>
            <h1>{read(store.pharmacist)}</h1>
            <dl className="info-list">
              <div>
                <dt>{t("Designation", "पद")}</dt>
                <dd>{t("Registered Pharmacist", "पंजीकृत फार्मासिस्ट")}</dd>
              </div>
              {store.qualification && (
                <div>
                  <dt>{t("Qualification", "योग्यता")}</dt>
                  <dd>{store.qualification}</dd>
                </div>
              )}
              <div>
                <dt>{t("Registration / Member ID", "पंजीकरण / सदस्य संख्या")}</dt>
                <dd>{store.registration}</dd>
              </div>
              <div>
                <dt>{t("Pharmacy", "फ़ार्मेसी")}</dt>
                <dd>{read(store.name)}</dd>
              </div>
              <div>
                <dt>{t("Location", "पता")}</dt>
                <dd>{read(store.address)}</dd>
              </div>
            </dl>
            {store.demo && (
              <p className="notice">
                {t(
                  "Note: Replace the illustrative portrait image with an authorised photograph of the pharmacist.",
                  "नोट: फ़ोटो अभी उदाहरणात्मक है; इसे फार्मासिस्ट की अधिकृत फ़ोटो से बदलें।",
                )}
              </p>
            )}
            <Link className="button" href={href("/licences")}>
              {t("Store licences", "दुकान के लाइसेंस")}
            </Link>
          </div>
        </div>
      </section>
      <section className="wrap section">
        <h2>{t("At the pharmacy counter", "काउंटर पर सहायता")}</h2>
        <div className="tips">
          <article>
            <Icon name="licence" />
            <h3>{t("Bring your prescription", "अपनी पर्ची साथ लाएँ")}</h3>
            <p>
              {t(
                "Keep your current prescription handy so the pharmacist can review it with you.",
                "अपनी मौजूदा पर्ची साथ रखें ताकि फार्मासिस्ट विवरण देख सकें।",
              )}
            </p>
          </article>
          <article>
            <Icon name="drug" />
            <h3>{t("Check the pack", "पैक मिलाएँ")}</h3>
            <p>
              {t(
                "Show the original packaging if you’re unsure of a name, strength or pack size.",
                "नाम, शक्ति या पैक के बारे में कोई संदेह हो तो मौजूदा पैक दिखाएँ।",
              )}
            </p>
          </article>
          <article>
            <Icon name="clock" />
            <h3>{t("Plan your visit", "आने की योजना बनाएँ")}</h3>
            <p>
              {t(
                "Store hours and pharmacist availability may differ. Check before making a special trip.",
                "दुकान का समय और फार्मासिस्ट की उपलब्धता अलग हो सकती है। पहले पुष्टि कर लें।",
              )}
            </p>
          </article>
        </div>
      </section>
    </SiteShell>
  );
}
