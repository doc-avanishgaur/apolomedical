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
        <div className="wrap banner-hero">
          <div className="banner-copy">
            <p className="kicker">{read(store.name)}</p>
            <h1>{t("Drug licences", "औषधि लाइसेंस")}</h1>
            <p>
              {t(
                "Registered shop name, licence holder, licensed premises and Form 20 / Form 21 details.",
                "दुकान का पंजीकृत नाम, लाइसेंस धारक, अधिकृत परिसर और फ़ॉर्म 20 / फ़ॉर्म 21 का विवरण।",
              )}
            </p>
            {store.authority && (
              <p className="notice">{read(store.authority)}</p>
            )}
          </div>
          <div className="banner-art-wrap">
            <div className="banner-art-blob" aria-hidden="true" />
            <img
              className="banner-art"
              src="/assets/document.png"
              width={1536}
              height={1024}
              alt={t(
                "Verified pharmacy drug licence document and shield",
                "सत्यापित फ़ार्मेसी औषधि लाइसेंस दस्तावेज़ और सुरक्षा चिह्न",
              )}
              fetchPriority="high"
            />
          </div>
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
            {store.constitution && (
              <div>
                <dt>{t("Constitution", "संस्था का प्रकार")}</dt>
                <dd>{read(store.constitution)}</dd>
              </div>
            )}
            <div>
              <dt>{t("Licensed premises", "अधिकृत परिसर")}</dt>
              <dd>{read(store.address)}</dd>
            </div>
            <div>
              <dt>{t("Pharmacist", "फार्मासिस्ट")}</dt>
              <dd>
                <Link className="textlink" href={href("/pharmacist")}>
                  {read(store.pharmacist)}
                  {store.qualification ? ` (${store.qualification})` : ""}
                </Link>
              </dd>
            </div>
            <div>
              <dt>{t("Member ID", "सदस्य संख्या")}</dt>
              <dd>{store.registration}</dd>
            </div>
            {store.fileNo && (
              <div>
                <dt>{t("File number", "फ़ाइल संख्या")}</dt>
                <dd>{store.fileNo}</dd>
              </div>
            )}
            {store.siteId && (
              <div>
                <dt>{t("Site ID", "साइट आईडी")}</dt>
                <dd>{store.siteId}</dd>
              </div>
            )}
          </dl>
        </article>
        <article>
          <h2>{t("Licence numbers", "लाइसेंस संख्या")}</h2>
          <div className="certificate">
            <Icon name="licence" />
            <div>
              <small>
                {t(
                  "Form 20 · Retail (other than Schedules C, C(1) & X)",
                  "फ़ॉर्म 20 · फुटकर (शेड्यूल C, C(1) व X को छोड़कर)",
                )}
              </small>
              <strong>{store.form20}</strong>
            </div>
          </div>
          <div className="certificate">
            <Icon name="licence" />
            <div>
              <small>
                {t(
                  "Form 21 · Retail (Schedules C & C(1), excl. X)",
                  "फ़ॉर्म 21 · फुटकर (शेड्यूल C व C(1), X को छोड़कर)",
                )}
              </small>
              <strong>{store.form21}</strong>
            </div>
          </div>
          {(store.issueDate || store.validUpto) && (
            <dl className="info-list">
              {store.issueDate && (
                <div>
                  <dt>{t("Issue date", "जारी तिथि")}</dt>
                  <dd>{store.issueDate}</dd>
                </div>
              )}
              {store.validUpto && (
                <div>
                  <dt>{t("Valid upto", "वैधता तिथि")}</dt>
                  <dd>{store.validUpto}</dd>
                </div>
              )}
            </dl>
          )}
          <PrintButton />
        </article>
      </section>
    </SiteShell>
  );
}
