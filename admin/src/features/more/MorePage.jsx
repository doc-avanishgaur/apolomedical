import React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  ExternalLink,
  Globe,
  LogOut,
  ReceiptText,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { Card, PageHeader } from "../../shared/components/UI.jsx";

const PUBLIC_STORE_URL = import.meta.env.VITE_PUBLIC_STORE_URL || "http://localhost:3000";

export function MorePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();

  const links = [
    { to: "/opening", icon: ClipboardList, title: t("Opening Count", "ओपनिंग गिनती"), sub: t("Register balance & CSV/XLSX import", "रजिस्टर का बैलेंस व फ़ाइल इम्पोर्ट") },
    { to: "/purchases", icon: ReceiptText, title: t("Purchases & Drafts", "खरीद व बिल ड्राफ़्ट"), sub: t("Review scanned bills & history", "स्कैन बिल देखें व कन्फ़र्म करें") },
    { to: "/adjustments", icon: SlidersHorizontal, title: t("Stock Adjustments", "स्टॉक सुधार"), sub: t("Returns, damage, expiry removal", "वापसी, खराब या एक्सपायर स्टॉक") },
    { to: "/alerts", icon: AlertTriangle, title: t("Alerts", "अलर्ट"), sub: t("Low stock, expiry 30/60/90, review lots", "कम स्टॉक, एक्सपायरी और रिव्यू लॉट") },
    { to: "/reports", icon: BarChart3, title: t("Reports & Exports", "रिपोर्ट व CSV डाउनलोड"), sub: t("Sales summary & ledger reconcile", "बिक्री सारांश व खाता मिलान") },
    { to: "/settings", icon: Settings, title: t("Settings & Users", "सेटिंग्स व यूज़र"), sub: t("Store info, discounts, roles, audit", "दुकान जानकारी, छूट, यूज़र व ऑडिट") },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("More Tools", "अन्य विकल्प")}
        subtitle={`${user?.name || ""} · ${user?.roles?.join(", ") || ""}`}
      />

      <Card className="divide-y divide-line">
        {links.map(({ to, icon: Icon, title, sub }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-paper transition cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full bg-paper text-coral-btn grid place-items-center shrink-0">
              <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-ink text-sm">{title}</div>
              <div className="text-xs text-muted">{sub}</div>
            </div>
          </button>
        ))}
      </Card>

      <Card className="divide-y divide-line">
        <a
          href={PUBLIC_STORE_URL}
          target="_blank"
          rel="noreferrer"
          className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-paper transition"
        >
          <ExternalLink className="w-5 h-5 text-muted" />
          <span className="font-bold text-sm">{t("Open public website", "पब्लिक वेबसाइट खोलें")}</span>
        </a>
        <button
          type="button"
          onClick={toggleLang}
          className="w-full p-4 flex items-center gap-3.5 text-left hover:bg-paper transition cursor-pointer"
        >
          <Globe className="w-5 h-5 text-muted" />
          <span className="font-bold text-sm">
            {isHindi ? "Switch to English" : "हिन्दी में बदलें"}
          </span>
        </button>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
          className="w-full p-4 flex items-center gap-3.5 text-left text-brand-red hover:bg-[#ffe9e6] transition cursor-pointer"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-bold text-sm">{t("Sign out", "लॉग आउट")}</span>
        </button>
      </Card>
    </div>
  );
}
