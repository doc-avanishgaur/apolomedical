import React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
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

const PUBLIC_STORE_URL = import.meta.env.VITE_PUBLIC_STORE_URL || "http://localhost:3001";

export function MorePage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();

  const initials = (user?.name || "A")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  const links = [
    {
      to: "/opening",
      icon: ClipboardList,
      tone: "bg-gradient-to-br from-[#eef6ff] to-[#cde3ff] text-[#1e5394]",
      title: t("Opening Count", "ओपनिंग गिनती"),
      sub: t("Register balance & CSV/XLSX import", "रजिस्टर का बैलेंस व फ़ाइल इम्पोर्ट"),
    },
    {
      to: "/purchases",
      icon: ReceiptText,
      tone: "bg-gradient-to-br from-[#ffefe8] to-[#ffd6c9] text-[#cf3d30]",
      title: t("Purchases & Drafts", "खरीद व बिल ड्राफ़्ट"),
      sub: t("Review scanned bills & history", "स्कैन बिल देखें व कन्फ़र्म करें"),
    },
    {
      to: "/adjustments",
      icon: SlidersHorizontal,
      tone: "bg-gradient-to-br from-[#f2efff] to-[#dcd1ff] text-[#6342b2]",
      title: t("Stock Adjustments", "स्टॉक सुधार"),
      sub: t("Returns, damage, expiry removal", "वापसी, खराब या एक्सपायर स्टॉक"),
    },
    {
      to: "/alerts",
      icon: AlertTriangle,
      tone: "bg-gradient-to-br from-[#fff7e6] to-[#ffe1a8] text-[#9b5b10]",
      title: t("Alerts", "अलर्ट"),
      sub: t("Low stock, expiry 30/60/90, review lots", "कम स्टॉक, एक्सपायरी और रिव्यू लॉट"),
    },
    {
      to: "/reports",
      icon: BarChart3,
      tone: "bg-gradient-to-br from-[#e7faf0] to-[#c4efd8] text-[#146745]",
      title: t("Reports & Exports", "रिपोर्ट व CSV डाउनलोड"),
      sub: t("Sales summary & ledger reconcile", "बिक्री सारांश व खाता मिलान"),
    },
    {
      to: "/settings",
      icon: Settings,
      tone: "bg-gradient-to-br from-[#f5eff2] to-[#e4d8de] text-[#301e34]",
      title: t("Settings & Users", "सेटिंग्स व यूज़र"),
      sub: t("Store info, discounts, roles, audit", "दुकान जानकारी, छूट, यूज़र व ऑडिट"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t("More Tools", "अन्य विकल्प")} />

      {/* Mobile profile header card */}
      <Card className="p-4 flex items-center gap-3.5 bg-gradient-to-r from-white to-[#fff5ee]">
        <span
          aria-hidden="true"
          className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4d2f54] to-[#2b1830] text-white text-sm font-bold grid place-items-center shrink-0 shadow-[0_8px_16px_-6px_rgba(48,30,52,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.28)]"
        >
          {initials}
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22c55e] border-2 border-white" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-bold text-ink text-base truncate">{user?.name || "Admin"}</div>
          <div className="text-xs text-muted capitalize truncate">
            {user?.roles?.join(", ") || t("Staff", "स्टाफ़")}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {links.map(({ to, icon: Icon, tone, title, sub }) => (
          <button
            key={to}
            type="button"
            onClick={() => navigate(to)}
            className="group w-full text-left bg-white/95 border border-white rounded-[22px] p-4 shadow-[0_10px_22px_-12px_rgba(48,30,52,0.16),0_3px_0_rgba(229,218,220,0.85),inset_0_1.5px_0_#fff] hover:-translate-y-0.5 active:translate-y-[1px] transition-all flex items-center gap-3.5 cursor-pointer"
          >
            <span
              className={`w-11 h-11 rounded-2xl grid place-items-center shrink-0 shadow-[0_6px_12px_-4px_rgba(48,30,52,0.18),inset_0_1.5px_1px_rgba(255,255,255,0.8)] ${tone}`}
            >
              <Icon className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-ink text-sm leading-tight">{title}</div>
              <div className="text-xs text-muted mt-0.5 truncate">{sub}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#a99ca9] group-hover:text-ink group-hover:translate-x-0.5 transition shrink-0" />
          </button>
        ))}
      </div>

      <Card className="divide-y divide-[#f0e7ea] overflow-hidden">
        <a
          href={PUBLIC_STORE_URL}
          target="_blank"
          rel="noreferrer"
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#fcf6f2] transition"
        >
          <span className="flex items-center gap-3 font-bold text-sm text-ink">
            <ExternalLink className="w-5 h-5 text-muted" />
            {t("Open public website", "पब्लिक वेबसाइट खोलें")}
          </span>
          <ChevronRight className="w-4 h-4 text-[#a99ca9]" />
        </a>
        <button
          type="button"
          onClick={toggleLang}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[#fcf6f2] transition cursor-pointer"
        >
          <span className="flex items-center gap-3 font-bold text-sm text-ink">
            <Globe className="w-5 h-5 text-coral-btn" />
            {isHindi ? "Switch to English" : "हिन्दी में बदलें"}
          </span>
          <ChevronRight className="w-4 h-4 text-[#a99ca9]" />
        </button>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/login");
          }}
          className="w-full p-4 flex items-center justify-between gap-3 text-left text-brand-red hover:bg-[#ffe9e6] transition cursor-pointer"
        >
          <span className="flex items-center gap-3 font-bold text-sm">
            <LogOut className="w-5 h-5" />
            {t("Sign out", "लॉग आउट")}
          </span>
        </button>
      </Card>
    </div>
  );
}
