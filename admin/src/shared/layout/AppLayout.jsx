import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  Globe,
  Home,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

const PUBLIC_STORE_URL = import.meta.env.VITE_PUBLIC_STORE_URL || "http://localhost:3000";

export function AppLayout() {
  const { user, logout } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { to: "/", icon: Home, label: t("Dashboard", "डैशबोर्ड"), end: true },
    { to: "/inventory", icon: Package, label: t("Inventory", "स्टॉक सूची") },
    { to: "/sales", icon: ShoppingBag, label: t("Record Sale", "बिक्री दर्ज करें") },
    { to: "/purchases/scan", icon: Camera, label: t("Scan Bill", "बिल स्कैन करें") },
    { to: "/purchases", icon: ReceiptText, label: t("Purchases", "खरीद व बिल"), end: true },
    { to: "/opening", icon: ClipboardList, label: t("Opening Count", "ओपनिंग गिनती") },
    { to: "/adjustments", icon: SlidersHorizontal, label: t("Adjustments", "स्टॉक सुधार") },
    { to: "/alerts", icon: AlertTriangle, label: t("Alerts", "अलर्ट") },
    { to: "/reports", icon: BarChart3, label: t("Reports", "रिपोर्ट") },
    { to: "/settings", icon: Settings, label: t("Settings", "सेटिंग्स") },
  ];

  const mobileNavItems = [
    { to: "/", icon: Home, label: t("Home", "होम"), end: true },
    { to: "/inventory", icon: Package, label: t("Stock", "स्टॉक") },
    { to: "/purchases/scan", icon: Camera, label: t("Scan", "स्कैन") },
    { to: "/sales", icon: ShoppingBag, label: t("Sale", "बिक्री") },
    { to: "/more", icon: Menu, label: t("More", "अन्य") },
  ];

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-dvh flex bg-[#fcf8f5] text-ink">
      {/* Collapsible desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-paper border-r border-line transition-all duration-200 sticky top-0 h-dvh ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-18 px-4 flex items-center justify-between gap-2 border-b border-line">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/assets/mark.svg" alt="" className="w-9 h-9 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-bold text-base leading-tight truncate">
                  A POLO PHARMACY
                </div>
                <div className="text-[11px] font-bold text-brand-red truncate">
                  {t("Store Admin", "स्टोर एडमिन")}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={t("Toggle sidebar", "साइडबार छोटा/बड़ा करें")}
            className="w-8 h-8 rounded-full hover:bg-white grid place-items-center text-muted cursor-pointer shrink-0"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 min-h-11 rounded-xl px-3 text-sm font-bold transition ${
                  isActive
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink hover:bg-white"
                } ${collapsed ? "justify-center px-0" : ""}`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-line space-y-2">
          <a
            href={PUBLIC_STORE_URL}
            target="_blank"
            rel="noreferrer"
            className={`flex items-center gap-2.5 min-h-10 rounded-xl px-3 text-xs font-bold text-muted hover:text-brand-red hover:bg-white ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{t("Open public store", "पब्लिक स्टोर खोलें")}</span>}
          </a>
          <button
            type="button"
            onClick={toggleLang}
            className={`w-full flex items-center gap-2.5 min-h-10 rounded-xl px-3 text-xs font-bold text-ink hover:bg-white cursor-pointer ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{isHindi ? "English" : "हिन्दी"}</span>}
          </button>
          <div className={`px-3 pt-1 ${collapsed ? "text-center px-0" : ""}`}>
            {!collapsed && (
              <div className="text-xs font-bold truncate">{user?.name}</div>
            )}
            {!collapsed && (
              <div className="text-[11px] text-muted capitalize truncate">
                {user?.roles?.join(", ")}
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className={`mt-2 w-full flex items-center gap-2 min-h-10 rounded-xl px-2 text-xs font-bold text-brand-red hover:bg-[#ffe9e6] cursor-pointer ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{t("Sign out", "लॉग आउट")}</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top header */}
        <header className="md:hidden sticky top-0 z-20 bg-paper/95 backdrop-blur border-b border-line px-4 min-h-14 flex items-center justify-between gap-2 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2 min-w-0">
            <img src="/assets/mark.svg" alt="" className="w-8 h-8 shrink-0" />
            <span className="font-display font-bold text-base truncate">
              {t("A POLO PHARMACY", "ए पोलो फ़ार्मेसी")}
            </span>
          </div>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-full border border-[#301e3426] bg-white text-xs font-bold text-ink cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{isHindi ? "EN" : "हिन्दी"}</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-[calc(86px+env(safe-area-inset-bottom))] md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation: Home, Stock, Scan, Sale, More */}
      <nav
        aria-label={t("Bottom navigation", "मुख्य नेविगेशन")}
        className="mobile-bottom-nav md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line shadow-[0_-4px_20px_rgba(48,30,52,0.06)] grid grid-cols-5 px-1 pt-1 pb-[calc(6px+env(safe-area-inset-bottom))]"
      >
        {mobileNavItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 min-h-13 rounded-xl text-[11px] font-bold transition ${
                isActive ? "text-brand-red" : "text-[#615668]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`w-12 h-7 rounded-full grid place-items-center ${
                    isActive ? "bg-[#ffebe5]" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="leading-tight truncate max-w-full px-0.5">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
