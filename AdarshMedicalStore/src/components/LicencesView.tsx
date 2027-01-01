"use client";

import React from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteShell } from "./SiteShell";
import { Icon } from "./Icons";
import { PrintButton } from "./PrintButton";

export function LicencesView() {
  const { t, read, href } = useLanguage();
  const { store } = usePublicCatalogue();

  return (
    <SiteShell current="licences">
      <section className="banner">
        <div className="wrap">
          <p className="kicker">{read(store.name)}</p>
          <h1>{t("Drug licences", "औषधि लाइसेंस")}</h1>
          <p>
            {t(
              "Registered shop name, licence holder and licensed premises.",
              "दुकान का पंजीकृत नाम, लाइसेंस धारक और अधिकृत परिसर।",
            )}
          </p>
          {store.demo && (
            <p className="notice">
              {t(
                "Illustrative records only. These are not valid licences.",
                "केवल उदाहरण · ये वैध लाइसेंस नहीं हैं।",
              )}
            </p>
          )}
        </div>
      </section>
      <section className="wrap records section">
        <article>
          <h2>{t("Pharmacy details", "फ़ार्मेसी का विवरण")}</h2>
          <dl className="info-list">
            <div>
              <dt>{t("Pharmacy name", "फ़ार्मेसी का नाम")}</dt>
              <dd>{read(store.name)}</dd>
            </div>
            <div>
              <dt>{t("Licence holder", "लाइसेंस धारक")}</dt>
              <dd>{read(store.holder)}</dd>
            </div>
            <div>
              <dt>{t("Licensed premises", "अधिकृत परिसर")}</dt>
              <dd>{read(store.address)}</dd>
            </div>
            <div>
              <dt>{t("Pharmacist", "फार्मासिस्ट")}</dt>
              <dd>
                <Link className="textlink" href={href("/pharmacist")}>
                  {read(store.pharmacist)}
                </Link>
              </dd>
            </div>
          </dl>
        </article>
        <article>
          <h2>{t("Licence numbers", "लाइसेंस संख्या")}</h2>
          <div className="certificate">
            <Icon name="licence" />
            <div>
              <small>{t("Form 20", "फ़ॉर्म 20")}</small>
              <strong>{store.form20}</strong>
            </div>
          </div>
          <div className="certificate">
            <Icon name="licence" />
            <div>
              <small>{t("Form 21", "फ़ॉर्म 21")}</small>
              <strong>{store.form21}</strong>
            </div>
          </div>
          <PrintButton />
        </article>
      </section>
    </SiteShell>
  );
}
