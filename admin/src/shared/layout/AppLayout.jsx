import React, { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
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

const PUBLIC_STORE_URL = import.meta.env.VITE_PUBLIC_STORE_URL || "http://localhost:3001";

export function AppLayout() {
  const { user, logout } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const navGroups = [
    {
      label: t("Counter", "काउंटर"),
      items: [
        { to: "/", icon: Home, label: t("Dashboard", "डैशबोर्ड"), end: true },
        { to: "/sales", icon: ShoppingBag, label: t("Record Sale", "बिक्री दर्ज करें") },
        { to: "/purchases/scan", icon: Camera, label: t("Scan Bill", "बिल स्कैन करें") },
      ],
    },
    {
      label: t("Stock & Bills", "स्टॉक व बिल"),
      items: [
        { to: "/inventory", icon: Package, label: t("Inventory", "स्टॉक सूची") },
        { to: "/purchases", icon: ReceiptText, label: t("Purchases", "खरीद व बिल"), end: true },
        { to: "/opening", icon: ClipboardList, label: t("Opening Count", "ओपनिंग गिनती") },
        { to: "/adjustments", icon: SlidersHorizontal, label: t("Adjustments", "स्टॉक सुधार") },
      ],
    },
    {
      label: t("Manage", "प्रबंधन"),
      items: [
        { to: "/alerts", icon: AlertTriangle, label: t("Alerts", "अलर्ट") },
        { to: "/reports", icon: BarChart3, label: t("Reports", "रिपोर्ट") },
        { to: "/settings", icon: Settings, label: t("Settings", "सेटिंग्स") },
      ],
    },
  ];

  const mobileNavItems = [
    { to: "/", icon: Home, label: t("Home", "होम"), end: true },
    { to: "/inventory", icon: Package, label: t("Stock", "स्टॉक") },
    { to: "/purchases/scan", icon: Camera, label: t("Scan", "स्कैन") },
    { to: "/sales", icon: ShoppingBag, label: t("Sale", "बिक्री") },
    { to: "/more", icon: Menu, label: t("More", "अन्य") },
  ];

  const initials = (user?.name || "A")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-dvh flex text-ink">
      {/* Collapsible desktop glass sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 admin-glass-surface border-r border-white/80 shadow-[6px_0_28px_-14px_rgba(48,30,52,0.14)] transition-[width] duration-250 ease-out sticky top-0 h-dvh z-30 ${
          collapsed ? "w-[82px]" : "w-[262px]"
        }`}
      >
        <div className="relative h-[72px] px-4 flex items-center justify-between gap-2 border-b border-[#efe2dc]">
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "mx-auto" : ""}`}>
            <span className="w-10 h-10 rounded-xl bg-white shadow-[0_6px_14px_-6px_rgba(48,30,52,0.18),inset_0_1px_0_#fff] grid place-items-center shrink-0 p-1">
              <img
                src="/assets/logo.png"
                alt="A POLO PHARMACY logo"
                className="h-full w-full object-contain"
              />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-bold text-[13.5px] leading-tight truncate tracking-[-0.02em]">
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
            className="w-7 h-7 rounded-full bg-white border border-[#e6d8d4] shadow-[0_4px_10px_-3px_rgba(48,30,52,0.2)] hover:bg-paper hover:scale-105 active:scale-95 transition grid place-items-center text-ink cursor-pointer absolute -right-3.5 top-1/2 -translate-y-1/2 z-40"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto no-scrollbar p-3 space-y-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#8d7d8e]">
                  {group.label}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map(({ to, icon: Icon, label, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 min-h-[44px] rounded-[14px] px-3 text-[13.5px] font-bold transition-all duration-200 ${
                        isActive
                          ? "bg-gradient-to-b from-[#432949] to-[#2d1a32] text-white border border-white/15 shadow-[0_3px_0_#1c0d20,0_10px_18px_-6px_rgba(48,30,52,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]"
                          : "text-[#514254] hover:bg-white/90 hover:text-ink hover:shadow-[0_4px_12px_-6px_rgba(48,30,52,0.14)]"
                      } ${collapsed ? "justify-center px-0" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`w-[19px] h-[19px] shrink-0 transition-transform duration-200 ${
                            isActive ? "text-[#ff9c90]" : "text-[#78687b] group-hover:text-ink group-hover:scale-105"
                          }`}
                        />
                        {!collapsed && <span className="truncate flex-1">{label}</span>}
                        {!collapsed && isActive && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#ff7c6c] shadow-[0_0_8px_#ff7c6c] shrink-0" />
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating glass sticky topbar */}
        <header className="sticky top-0 z-20 px-3 sm:px-6 pt-[max(10px,env(safe-area-inset-top))] pb-2">
          <div className="max-w-[1280px] mx-auto admin-glass-surface border border-white/90 rounded-[22px] shadow-[0_12px_28px_-14px_rgba(48,30,52,0.18),0_2px_0_rgba(232,219,215,0.85),inset_0_1.5px_0_rgba(255,255,255,0.98)] px-3 sm:px-4 min-h-[58px] flex items-center justify-between gap-2.5">
            {/* Left: mobile brand logo; desktop shows subtle label when collapsed */}
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="md:hidden w-9 h-9 rounded-xl bg-white shadow-[0_4px_10px_-4px_rgba(48,30,52,0.2)] grid place-items-center shrink-0 p-1">
                <img
                  src="/assets/logo.png"
                  alt="A POLO PHARMACY logo"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="md:hidden min-w-0">
                <div className="font-display font-bold text-[13px] leading-tight truncate tracking-[-0.02em]">
                  {t("A POLO PHARMACY", "ए पोलो फ़ार्मेसी")}
                </div>
                <div className="text-[10.5px] font-bold text-brand-red leading-tight">
                  {t("Store Admin", "स्टोर एडमिन")}
                </div>
              </div>
              {collapsed && (
                <div className="hidden md:flex items-center gap-2 min-w-0">
                  <span className="font-display font-bold text-sm tracking-[-0.02em] text-ink truncate">
                    A POLO PHARMACY
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#ffeae5] text-brand-red text-[11px] font-bold">
                    {t("Store Admin", "स्टोर एडमिन")}
                  </span>
                </div>
              )}
              {!collapsed && (
                <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eaf8f0] border border-[#c0e7d1] text-[11px] font-bold text-[#146745]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] shadow-[0_0_0_3px_rgba(34,197,94,0.2)]" />
                  {t("Live Counter", "लाइव काउंटर")}
                </span>
              )}
            </div>

            {/* Right: Open public store, Language toggle, User profile chip, Sign out */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <a
                href={PUBLIC_STORE_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full bg-white border border-[#e3d7d9] shadow-[0_2px_0_#e8dcde,inset_0_1px_0_#fff] text-xs font-bold text-ink hover:text-brand-red hover:border-coral/40 hover:-translate-y-0.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">
                  {t("Open public store", "पब्लिक स्टोर खोलें")}
                </span>
                <span className="lg:hidden">{t("Store", "स्टोर")}</span>
              </a>

              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full border border-[#e3d7d9] bg-white shadow-[0_2px_0_#e8dcde,inset_0_1px_0_#fff] text-xs font-bold text-ink hover:bg-[#fff2eb] hover:-translate-y-0.5 active:translate-y-0 transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 shrink-0 text-coral-btn" />
                <span className="sm:hidden">{isHindi ? "EN" : "हिन्दी"}</span>
                <span className="hidden sm:inline">
                  {isHindi ? "English" : "हिन्दी"}
                </span>
              </button>

              <div className="hidden md:flex items-center gap-2.5 pl-2.5 border-l border-[#e6d9d5]">
                <span
                  aria-hidden="true"
                  className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[#4d2f54] to-[#2b1830] text-white text-xs font-bold grid place-items-center shrink-0 shadow-[0_4px_10px_-3px_rgba(48,30,52,0.4),inset_0_1.5px_1px_rgba(255,255,255,0.28)]"
                >
                  {initials}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 border-white" />
                </span>
                <div className="leading-tight min-w-0 max-w-[155px]">
                  <div className="text-xs font-bold text-ink truncate">
                    {user?.name}
                  </div>
                  <div className="text-[11px] text-muted capitalize truncate">
                    {user?.roles?.join(", ")}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title={t("Sign out", "लॉग आउट")}
                aria-label={t("Sign out", "लॉग आउट")}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full text-xs font-bold text-brand-red hover:bg-[#ffe9e6] transition cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">{t("Sign out", "लॉग आउट")}</span>
              </button>
            </div>
          </div>
        </header>

        <main
          key={location.pathname}
          className="admin-page-enter flex-1 w-full max-w-[1280px] mx-auto px-3 sm:px-6 py-3 sm:py-5 pb-[calc(104px+env(safe-area-inset-bottom))] md:pb-10"
        >
          <Outlet />
        </main>
      </div>

      {/* Floating 3D glassmorphic mobile bottom dock */}
      <nav
        aria-label={t("Bottom navigation", "मुख्य नेविगेशन")}
        className="mobile-bottom-nav md:hidden fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-3 right-3 max-w-[460px] mx-auto z-30 rounded-[28px] grid grid-cols-5 gap-0.5 px-1.5 py-1.5"
      >
        {mobileNavItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-[20px] text-[10.5px] font-bold transition-all duration-200 ${
                isActive
                  ? "text-brand-red bg-[radial-gradient(circle_at_50%_40%,rgba(255,226,217,0.68)_0%,transparent_76%)]"
                  : "text-[#625566] active:scale-95"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`grid place-items-center rounded-[16px] transition-all duration-300 ${
                    isActive
                      ? "mobile-dock-pill-active w-[46px] h-[34px] text-white -translate-y-2.5 scale-[1.05]"
                      : "w-[42px] h-[30px]"
                  }`}
                >
                  <Icon className={isActive ? "w-[20px] h-[20px] drop-shadow-sm" : "w-[20px] h-[20px]"} />
                </span>
                <span
                  className={`leading-tight truncate max-w-full px-0.5 ${
                    isActive ? "-mt-1.5 text-[#b73329]" : ""
                  }`}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
