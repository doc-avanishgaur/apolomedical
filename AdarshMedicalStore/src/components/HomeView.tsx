"use client";

import React from "react";
import Link from "next/link";
import { pharmacy } from "@/data/store";
import { inventory, type CategoryId } from "@/data/stock";
import { countByCategory, isValidPhone } from "@/lib/pack";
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
  const shortLocalityEn = (store.locality[0] || "Alipur Bazar").split(",")[0].trim();
  const shortLocalityHi = (store.locality[1] || "अलीपुर बाज़ार").split(",")[0].trim();
  const rawPhone = isValidPhone(store.phone) ? store.phone : "+919628705250";
  const phoneDigits = rawPhone.replace(/\D/g, "");
  const displayPhone = phoneDigits === "919628705250" ? "+91 96287 05250" : rawPhone;
  const deliveryWaHref = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    t(
      `Hello ${read(store.name)}, I want to check free home delivery (within 4 km of ${shortLocalityEn}) for my medicine list.`,
      `नमस्ते ${read(store.name)}, मुझे ${shortLocalityHi} से 4 किमी के दायरे में मुफ़्त होम डिलीवरी के लिए दवा मँगवानी है।`,
    ),
  )}`;

  return (
    <SiteShell current="index">
      <section className="intro">
        <div className="wrap hero">
          <div className="lead">
            <div className="meta">
              <StoreStatus />
              <span className="delivery-pill">
                <Icon name="truck" />
                <span>{t("Free Delivery · 4 km", "मुफ़्त डिलीवरी · 4 किमी")}</span>
              </span>
              <Link href={href("/visit")} className="meta-loc">
                <Icon name="pin" />
                <span>{read(store.locality)}</span>
              </Link>
            </div>
            <div className="title-copy">
              <h1>
                <span>{t("Find your medicine", "अपनी दवा खोजें")}</span>
                <span className="accent">
                  {t("before you ", "आने से ")}
                  <span className="accent-underline">
                    {t("visit.", "पहले।")}
                    <svg
                      viewBox="0 0 180 18"
                      fill="none"
                      aria-hidden="true"
                      className="hero-wave"
                    >
                      <path
                        d="M3 12C38 4 82 14 118 7C142 2.5 162 5 177 9"
                        stroke="#f38677"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </span>
              </h1>
              <p className="mobile-lede">
                {t(
                  `Check availability, pack sizes and prices in ${shortLocalityEn}.`,
                  `${shortLocalityHi} में उपलब्धता, पैक और कीमतें जाँचें।`,
                )}
              </p>
            </div>
            <p className="lede">
              {t(
                `Check availability, pack sizes and prices in ${shortLocalityEn}.`,
                `${shortLocalityHi} में उपलब्धता, पैक का आकार और कीमतें जाँचें।`,
              )}
            </p>
            <HomeSearch />
          </div>
          <div className="hero-art-wrap">
            <div className="hero-art-blob" aria-hidden="true" />
            <img
              className="hero-art"
              src="/assets/hero.png"
              width={1536}
              height={1024}
              alt={t(
                "A POLO PHARMACY storefront illustration",
                "ए पोलो फ़ार्मेसी दुकान का चित्र",
              )}
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <div className="wrap highlights">
        <Link href={href("/visit")}>
          <Icon name="clock" />
          <div className="hl-copy">
            <strong>{t("Store hours", "दुकान का समय")}</strong>
            <small>
              <StoreHours />
            </small>
          </div>
          <span className="hl-chevron" aria-hidden="true">
            <Icon name="chevron" />
          </span>
        </Link>
        <Link href={href("/pharmacist")}>
          <Icon name="person" />
          <div className="hl-copy">
            <strong>{t("Meet the pharmacist", "फार्मासिस्ट से मिलें")}</strong>
            <small>{read(store.pharmacist)}</small>
          </div>
          <span className="hl-chevron" aria-hidden="true">
            <Icon name="chevron" />
          </span>
        </Link>
        <Link href={href("/licences")}>
          <Icon name="licence" />
          <div className="hl-copy">
            <strong>{t("View licences", "लाइसेंस देखें")}</strong>
            <small>{t("Form 20 & Form 21", "फ़ॉर्म 20 और 21")}</small>
          </div>
          <span className="hl-chevron" aria-hidden="true">
            <Icon name="chevron" />
          </span>
        </Link>
      </div>

      <section className="wrap delivery-banner-wrap" aria-label={t("Store services", "दुकान की सेवाएँ")}>
        <div className="delivery-banner">
          <div className="delivery-icon-badge" aria-hidden="true">
            <Icon name="truck" />
          </div>
          <div className="delivery-copy">
            <span className="delivery-tag">
              {t(
                `Zero delivery charge · 4 km of ${shortLocalityEn}`,
                `कोई शुल्क नहीं · ${shortLocalityHi} से 4 किमी तक`,
              )}
            </span>
            <h2>
              {t(
                `Free Home Delivery within 4 km of ${shortLocalityEn}`,
                `${shortLocalityHi} से 4 किमी के दायरे में मुफ़्त होम डिलीवरी`,
              )}
            </h2>
            <p>
              {t(
                `Free delivery from our shop at ${shortLocalityEn} (within a 4 km radius). Send your medicine list or valid prescription on WhatsApp, or call us directly.`,
                `${shortLocalityHi} स्थित हमारी दुकान से 4 किमी के दायरे में मुफ़्त डिलीवरी उपलब्ध। दवा की सूची या वैध पर्ची WhatsApp करें या सीधे कॉल करें।`,
              )}
            </p>
            <small>
              {t(
                "Valid prescription required for Schedule H, H1 & NRx medicines.",
                "शेड्यूल H, H1 और NRx दवाओं के लिए वैध पर्ची ज़रूरी है।",
              )}
            </small>
          </div>
          <div className="delivery-actions">
            <a
              href={deliveryWaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="delivery-cta-wa"
            >
              <img src="/assets/whatsapp-3d.webp" alt="" width={24} height={24} />
              <span>{t("Order on WhatsApp", "WhatsApp पर मँगवाएँ")}</span>
            </a>
            <a href={`tel:${rawPhone}`} className="delivery-cta-call">
              <Icon name="phone" />
              <span>{t(`Call ${displayPhone}`, `कॉल ${displayPhone}`)}</span>
            </a>
          </div>
        </div>

        <div className="health-camp-card">
          <div className="health-camp-badge" aria-hidden="true">
            <div className="cal-3d">
              <div className="cal-rings">
                <span className="cal-ring" />
                <span className="cal-ring" />
              </div>
              <div className="cal-sheet">
                <div className="cal-header">
                  <span className="cal-every">{t("EVERY MONTH", "हर महीने")}</span>
                </div>
                <div className="cal-body">
                  <span className="camp-day">15</span>
                </div>
                <span className="cal-curl" />
              </div>
            </div>
          </div>
          <div className="health-camp-copy">
            <div className="health-camp-kicker">
              <Icon name="heart" />
              <span>{t("Free Community Health Check", "मुफ़्त स्वास्थ्य जाँच सेवा")}</span>
            </div>
            <h3>
              {t(
                "Free BP, Sugar & Weight Test on the 15th of Every Month",
                "हर महीने की 15 तारीख़ को मुफ़्त BP, शुगर और वज़न जाँच",
              )}
            </h3>
            <p>
              {t(
                "Visit the store counter on the 15th for complimentary basic checks. No registration needed — please consult a doctor for diagnosis or treatment.",
                "हर महीने की 15 तारीख़ को दुकान पर आकर मुफ़्त बुनियादी जाँच करवाएँ। जाँच की सलाह के लिए अपने डॉक्टर से परामर्श लें।",
              )}
            </p>
          </div>
          <div className="health-camp-chips" aria-label={t("Included free checks", "शामिल मुफ़्त जाँचें")}>
            <span>{t("BP Check", "BP जाँच")}</span>
            <span>{t("Sugar Test", "शुगर टेस्ट")}</span>
            <span>{t("Weight Check", "वज़न जाँच")}</span>
          </div>
        </div>
      </section>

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
        {source === "live" && items.length === 0 && (
          <p className="notice">
            {t(
              "Live stock list is being updated. Call or WhatsApp us to check medicine availability.",
              "लाइव स्टॉक सूची अपडेट की जा रही है। दवा की उपलब्धता के लिए कॉल या WhatsApp करें।",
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
            src="/assets/doctor.png"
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
          className="shop faq-bloom-art"
          loading="lazy"
          decoding="async"
          srcSet="/assets/bloom-small.webp 600w, /assets/bloom.webp 1402w"
          sizes="(max-width: 740px) 82vw, 44vw"
          src="/assets/bloom.webp"
          alt=""
          width={1402}
          height={1122}
        />
      </section>
    </SiteShell>
  );
}
