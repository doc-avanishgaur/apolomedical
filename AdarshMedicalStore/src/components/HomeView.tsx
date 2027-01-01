"use client";

import React from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { inventory, type CategoryId } from "@/data/stock";
import { countByCategory } from "@/lib/pack";
import { useLanguage } from "./LanguageProvider";
import { usePublicCatalogue } from "./PublicCatalogueProvider";
import { SiteShell } from "./SiteShell";
import { StoreStatus } from "./StoreStatus";
import { StoreHours } from "./StoreHours";
import { StockDate } from "./StockDate";
import { HomeSearch } from "./HomeSearch";
import { RateGuide } from "./RateGuide";
import { PrescriptionNote } from "./PrescriptionNote";
import { Icon } from "./Icons";

const CATEGORIES: ReadonlyArray<{
  id: CategoryId;
  en: string;
  hi: string;
}> = [
  { id: "tablets", en: "Tablets", hi: "गोलियाँ" },
  { id: "liquids", en: "Liquids", hi: "तरल दवाएँ" },
  { id: "first-aid", en: "First aid", hi: "प्राथमिक उपचार" },
  { id: "devices", en: "Devices", hi: "उपकरण" },
];

export function HomeView() {
  const { t, read, href } = useLanguage();
  const { store, items, source, lastUpdatedIso } = usePublicCatalogue();

  return (
    <SiteShell current="index">
      <section className="intro">
        <div className="wrap hero">
          <div className="lead">
            <div className="meta">
              <StoreStatus />
              <Link href={href("/visit")}>{read(store.locality)}</Link>
            </div>
            <div className="title-copy">
              <h1>
                <span>{t("Your local", "आपकी अपनी")}</span>{" "}
                <span className="accent">{t("pharmacy.", "फ़ार्मेसी।")}</span>
              </h1>
              <p className="mobile-lede">
                {t("Check stock before you visit.", "आने से पहले स्टॉक जाँचें।")}
              </p>
            </div>
            <p className="lede">
              {t(
                "Check stock and pack sizes before you visit.",
                "आने से पहले दवा का नाम, पैक और उपलब्धता जाँचें।",
              )}
            </p>
            <HomeSearch />
          </div>
          <img
            className="hero-art"
            srcSet="/assets/bloom-small.webp 600w, /assets/bloom.webp 1402w"
            sizes="(max-width: 740px) 51vw, 52vw"
            src="/assets/bloom.webp"
            width={1402}
            height={1122}
            alt=""
            fetchPriority="high"
          />
        </div>
      </section>

      <div className="wrap highlights">
        <Link href={href("/visit")}>
          <Icon name="clock" />
          <div>
            <small>{t("Open daily", "प्रतिदिन खुला")}</small>
            <strong>
              <StoreHours />
            </strong>
          </div>
        </Link>
        <Link href={href("/stock")}>
          <Icon name="calendar" />
          <div>
            <small>{t("Stock updated", "स्टॉक अपडेट")}</small>
            <strong>
              <StockDate />
            </strong>
          </div>
        </Link>
        <Link href={href("/pharmacist")}>
          <Icon name="person" />
          <div>
            <small>{t("Registered pharmacist", "पंजीकृत फार्मासिस्ट")}</small>
            <strong>{read(store.pharmacist)}</strong>
          </div>
        </Link>
      </div>

      <section className="wrap section">
        {(source === "stale" || source === "unavailable") && (
          <div className="prescription-note" role="status" style={{ marginBottom: 16 }}>
            <Icon name="clock" />
            <div>
              <strong>
                {source === "stale"
                  ? t(
                      `Showing last saved stock (${lastUpdatedIso ? new Date(lastUpdatedIso).toLocaleString("en-IN") : ""}). Please confirm with the store.`,
                      "पिछला सेव किया हुआ स्टॉक दिख रहा है। आने से पहले दुकान से पुष्टि करें।",
                    )
                  : t(
                      "Unable to reach live store stock right now. Please check with the store.",
                      "अभी लाइव स्टॉक लोड नहीं हो सका। कृपया दुकान से पुष्टि करें।",
                    )}
              </strong>
            </div>
          </div>
        )}
        <RateGuide />
        <PrescriptionNote />
        <div className="section-head">
          <h2>{t("Browse by category", "श्रेणी के अनुसार खोजें")}</h2>
          <Link className="textlink" href={href("/stock")}>
            {t("View all stock", "पूरा स्टॉक देखें")}
          </Link>
        </div>
        <div className="categories">
          {CATEGORIES.map((cat) => {
            const count = countByCategory(items, cat.id);
            return (
              <Link
                key={cat.id}
                className={`category ${cat.id}`}
                href={href(`/stock?category=${cat.id}`)}
              >
                <div>
                  <h3>{t(cat.en, cat.hi)}</h3>
                  <small>
                    {count}
                    {t(count === 1 ? " item" : " items", " उत्पाद")}
                  </small>
                </div>
                <div className="art" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
        {store.demo && (
          <p className="notice">
            {t(
              "Sample catalogue · Prices and stock are illustrative.",
              "नमूना सूची · कीमतें और स्टॉक केवल उदाहरण हैं।",
            )}
          </p>
        )}
      </section>

      <section className="tint">
        <div className="wrap split spotlight">
          <img
            className="portrait"
            loading="lazy"
            decoding="async"
            src="/assets/pharmacist.webp"
            alt={t("Pharmacist", "फार्मासिस्ट")}
            width={1402}
            height={1122}
          />
          <div>
            <p className="kicker">{t("Our pharmacist", "हमारे फार्मासिस्ट")}</p>
            <h2>
              <span>{t("Meet", "मिलिए")}</span>{" "}
              <span>{read(store.pharmacist)}</span>
            </h2>
            <p>
              {t(
                "Bring your prescription or medicine pack to the counter. Our pharmacist can help you match the name, strength and pack size.",
                "अपनी पर्ची या दवा का पैक साथ लाएँ। फार्मासिस्ट दवा का नाम, उसकी शक्ति और पैक का आकार मिलाने में मदद कर सकते हैं।",
              )}
            </p>
            <div className="links">
              <Link className="button" href={href("/pharmacist")}>
                {t("Pharmacist profile", "फार्मासिस्ट का परिचय")}
              </Link>
              <Link className="textlink" href={href("/licences")}>
                {t("View licences", "लाइसेंस देखें")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap split faq section">
        <div>
          <h2>{t("Before you visit", "आने से पहले")}</h2>
          <details open>
            <summary>
              {t(
                "How recent is the stock list?",
                "स्टॉक कितनी बार अपडेट होता है?",
              )}
            </summary>
            <p>
              <span>
                {t(
                  "We publish a weekly list. Last update",
                  "यह साप्ताहिक सूची है। पिछला अपडेट",
                )}
              </span>{" "}
              <strong>
                <StockDate />
              </strong>
              .{" "}
              <span>
                {t(
                  "Quantities can change during the week. Confirm availability before you travel.",
                  "मात्रा बदल सकती है। आने से पहले उपलब्धता की पुष्टि करें।",
                )}
              </span>
            </p>
          </details>
          <details>
            <summary>
              {t(
                "What if I can’t find a medicine?",
                "अगर दवा नहीं मिल रही है तो क्या करें?",
              )}
            </summary>
            <p>
              {t(
                "Try part of the name or clear the filters. If you still can’t find it, show your prescription or pack to the pharmacist.",
                "नाम का छोटा हिस्सा लिखकर खोजें या फ़िल्टर हटाएँ। फिर भी न मिले तो पर्ची या पैक फार्मासिस्ट को दिखाएँ।",
              )}
            </p>
          </details>
          <details>
            <summary>
              {t(
                "Can I reserve medicines here?",
                "क्या यहाँ से दवा बुक कर सकते हैं?",
              )}
            </summary>
            <p>
              {t(
                "This catalogue shows stock only. Purchases are made at the store. Please bring a valid prescription where required.",
                "वेबसाइट पर केवल स्टॉक देख सकते हैं। खरीदारी दुकान पर होती है। ज़रूरत पड़ने पर अपनी वैध पर्ची साथ लाएँ।",
              )}
            </p>
          </details>
          <Link className="button" href={href("/visit")}>
            <Icon name="pin" />
            <span>{t("Location & hours", "पता और समय")}</span>
          </Link>
        </div>
        <img
          className="shop"
          loading="lazy"
          decoding="async"
          src="/assets/store.webp"
          alt=""
          width={1402}
          height={1122}
        />
      </section>
    </SiteShell>
  );
}
