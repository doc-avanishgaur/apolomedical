import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  loading = false,
  disabled = false,
  ...props
}) {
  const variants = {
    primary:
      "bg-gradient-to-b from-[#432949] to-[#2e1b33] text-white border border-white/15 shadow-[0_3px_0_#1e0f22,0_10px_20px_-6px_rgba(48,30,52,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] hover:from-[#4f3156] hover:to-[#35203a] hover:-translate-y-0.5 active:translate-y-[1px] active:shadow-[0_1px_0_#1e0f22,0_4px_10px_-4px_rgba(48,30,52,0.38)]",
    coral:
      "bg-gradient-to-b from-[#f56556] to-[#d63b2f] text-white border border-white/25 shadow-[0_3px_0_#a0251b,0_10px_22px_-6px_rgba(217,66,53,0.46),inset_0_1px_0_rgba(255,255,255,0.36)] hover:from-[#ff7061] hover:to-[#e04235] hover:-translate-y-0.5 active:translate-y-[1px] active:shadow-[0_1px_0_#a0251b,0_4px_10px_-4px_rgba(217,66,53,0.42)]",
    outline:
      "bg-gradient-to-b from-white to-[#fcf6f2] text-ink border border-[#ded2d4] shadow-[0_2px_0_#e4d8d9,0_6px_14px_-6px_rgba(48,30,52,0.12),inset_0_1px_0_#fff] hover:border-[#301e3445] hover:bg-paper hover:-translate-y-0.5 active:translate-y-[1px] active:shadow-[0_1px_0_#e4d8d9]",
    ghost: "text-ink hover:bg-white/75 hover:shadow-sm",
    danger:
      "bg-gradient-to-b from-[#cf3f34] to-[#a92920] text-white border border-white/20 shadow-[0_3px_0_#7c1a13,0_10px_18px_-6px_rgba(183,51,41,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] hover:from-[#da483d] hover:to-[#b73329] hover:-translate-y-0.5 active:translate-y-[1px]",
    mint:
      "bg-gradient-to-b from-[#1f8a5e] to-[#136041] text-white border border-white/20 shadow-[0_3px_0_#0b3e29,0_10px_20px_-6px_rgba(20,103,69,0.42),inset_0_1px_0_rgba(255,255,255,0.3)] hover:from-[#249969] hover:to-[#166d4a] hover:-translate-y-0.5 active:translate-y-[1px]",
  };
  const sizes = {
    sm: "min-h-10 px-4 text-xs sm:text-sm rounded-full",
    md: "min-h-11 px-5 text-sm sm:text-[0.95rem] rounded-full",
    lg: "min-h-12 px-6 text-base rounded-2xl",
  };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div
      className={`bg-white/92 backdrop-blur-sm border border-white/95 rounded-[22px] shadow-[0_12px_30px_-14px_rgba(48,30,52,0.14),0_2px_8px_-3px_rgba(48,30,52,0.06),0_1px_0_rgba(229,217,219,0.9),inset_0_1px_0_rgba(255,255,255,0.98)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "bg-[#f3eef1] text-ink border border-[#e6dce1]",
    mint: "bg-[#e3f7ec] text-[#125d3e] border border-[#b9e6ce]",
    amber: "bg-[#fff3dc] text-[#874d0d] border border-[#f5d59c]",
    red: "bg-[#ffe8e4] text-[#a32820] border border-[#f6c3bc]",
    violet: "bg-[#eeeaff] text-[#55389e] border border-[#d4cbff]",
    blue: "bg-[#e8f2ff] text-[#1a4e8c] border border-[#c3dcfb]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function RxBadge({ schedule, nrx, rxVerified }) {
  const { t } = useLanguage();
  if (!rxVerified) {
    return <Badge tone="amber">{t("Rx Unverified", "पर्चा असत्यापित")}</Badge>;
  }
  const parts = [];
  if (schedule === "H1") parts.push("H1");
  if (nrx) parts.push("NRx");
  const label = parts.join(" + ") || (schedule === "H" ? "Rx" : "");
  if (!label) return null;
  return (
    <Badge tone="red">
      {label} · {t("Rx", "पर्चा")}
    </Badge>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="text-[1.6rem] sm:text-[2rem] font-bold tracking-[-0.035em] text-ink leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted mt-1 font-medium">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tone = "paper", onClick }) {
  const iconBgs = {
    paper:
      "bg-gradient-to-br from-[#ffefe8] to-[#ffd6c9] text-[#cf3d30] shadow-[0_6px_14px_-4px_rgba(217,66,53,0.32),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
    mint:
      "bg-gradient-to-br from-[#e7faf0] to-[#c4efd8] text-[#146745] shadow-[0_6px_14px_-4px_rgba(20,103,69,0.28),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
    amber:
      "bg-gradient-to-br from-[#fff7e6] to-[#ffe1a8] text-[#9b5b10] shadow-[0_6px_14px_-4px_rgba(155,91,16,0.26),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
    red:
      "bg-gradient-to-br from-[#fff0ed] to-[#ffd0c8] text-[#b73329] shadow-[0_6px_14px_-4px_rgba(183,51,41,0.3),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
    violet:
      "bg-gradient-to-br from-[#f2efff] to-[#dcd1ff] text-[#6342b2] shadow-[0_6px_14px_-4px_rgba(99,66,178,0.28),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
    blue:
      "bg-gradient-to-br from-[#eef6ff] to-[#cde3ff] text-[#1e5394] shadow-[0_6px_14px_-4px_rgba(30,83,148,0.26),inset_0_1.5px_1px_rgba(255,255,255,0.85)]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left w-full bg-white/95 border border-white rounded-[22px] p-3.5 sm:p-4 shadow-[0_10px_24px_-12px_rgba(48,30,52,0.16),0_3px_0_rgba(229,218,220,0.85),inset_0_1.5px_0_rgba(255,255,255,0.98)] hover:-translate-y-1 hover:shadow-[0_18px_30px_-14px_rgba(48,30,52,0.22),0_4px_0_rgba(221,208,211,0.95)] active:translate-y-[1px] active:shadow-[0_4px_12px_-6px_rgba(48,30,52,0.16),0_1px_0_rgba(225,213,216,0.9)] transition-all duration-200 cursor-pointer flex items-center gap-3 sm:gap-3.5 min-h-[86px]"
    >
      {Icon && (
        <span
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBgs[tone]}`}
        >
          <Icon className="w-5 h-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-bold text-muted uppercase tracking-[0.04em] truncate">
            {label}
          </span>
          <ChevronRight className="hidden sm:block w-3.5 h-3.5 text-[#b5a9b5] group-hover:text-ink group-hover:translate-x-0.5 transition shrink-0" />
        </div>
        <div className="text-xl sm:text-2xl font-bold text-ink tabular-nums leading-tight mt-0.5 tracking-[-0.02em]">
          {value}
        </div>
        {sub && (
          <div className="text-[11px] text-muted mt-0.5 truncate leading-snug">{sub}</div>
        )}
      </div>
    </button>
  );
}

export function LoadingState({ label }) {
  const { t } = useLanguage();
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted">
      <div className="w-12 h-12 rounded-2xl bg-white shadow-[0_10px_22px_-8px_rgba(217,66,53,0.28),inset_0_1px_0_#fff] grid place-items-center">
        <Loader2 className="w-6 h-6 animate-spin text-coral-btn" />
      </div>
      <p className="text-sm font-bold">{label || t("Loading...", "लोड हो रहा है...")}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-12 px-5 text-center bg-white/85 backdrop-blur-sm border border-dashed border-[#d8cdd0] rounded-[24px] shadow-[0_10px_26px_-14px_rgba(48,30,52,0.08)]">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ffefe8] to-[#ffd9cd] text-coral-btn grid place-items-center mx-auto mb-3.5 shadow-[0_8px_18px_-6px_rgba(217,66,53,0.28),inset_0_1.5px_1px_rgba(255,255,255,0.85)]">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {description && (
        <p className="text-sm text-muted mt-1 max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ error, onRetry, className = "" }) {
  const { t } = useLanguage();
  if (!error) return null;
  const message =
    typeof error === "string"
      ? error
      : error.message || t("Something went wrong.", "कुछ गलत हुआ।");
  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[20px] bg-gradient-to-r from-[#fff1ef] to-[#ffe7e3] border border-[#f2c4be] p-4 text-[#8c231c] shadow-[0_8px_20px_-10px_rgba(183,51,41,0.18)] ${className}`}
    >
      <div className="flex items-start gap-2.5 text-sm font-medium">
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="shrink-0">
          <RefreshCw className="w-4 h-4" />
          {t("Retry", "फिर कोशिश करें")}
        </Button>
      )}
    </div>
  );
}

export function ConfirmReceipt({ title, message, details = [], onDismiss, action }) {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      className="rounded-[20px] bg-gradient-to-r from-[#edfbf3] to-[#e1f6ea] border border-[#b5e2c9] p-4 text-[#14533a] shadow-[0_10px_22px_-12px_rgba(20,103,69,0.24)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">{title}</div>
            {message && <p className="text-sm mt-0.5 text-[#1c6648]">{message}</p>}
            {details.length > 0 && (
              <dl className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs">
                {details.map((d) => (
                  <div key={d.label} className="flex gap-1.5">
                    <dt className="text-[#2e7a5a]">{d.label}:</dt>
                    <dd className="font-bold tabular-nums">{d.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("Dismiss", "बंद करें")}
            className="w-9 h-9 rounded-full grid place-items-center hover:bg-[#d5eee4] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Field({ label, error, hint, required, children, htmlFor }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={htmlFor} className="text-sm font-bold text-ink">
          {label} {required && <span className="text-brand-red">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p className="text-xs font-bold text-brand-red">{error}</p>}
    </div>
  );
}

export const inputClass =
  "w-full min-h-11 rounded-[14px] border border-[#d6cbd0] bg-white px-3.5 text-sm text-ink placeholder:text-[#867b86] shadow-[inset_0_2px_4px_rgba(48,30,52,0.03)] focus:border-coral-btn focus:outline-none focus:ring-3 focus:ring-coral/20 transition";

function extractSelectOptions(children) {
  const result = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      result.push(...extractSelectOptions(child.props.children));
      return;
    }
    if (child.type === "option") {
      const label =
        typeof child.props.children === "string" || typeof child.props.children === "number"
          ? String(child.props.children)
          : React.Children.toArray(child.props.children)
              .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : ""))
              .join("");
      result.push({
        value: child.props.value !== undefined ? String(child.props.value) : label,
        label,
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return result;
}

export function Select({
  value,
  onChange,
  options: optionsProp,
  children,
  placeholder,
  disabled = false,
  className = "",
  variant = "field",
  name,
  id,
  "aria-label": ariaLabel,
  searchable,
}) {
  const { t } = useLanguage();
  const autoId = useId();
  const listboxId = `select-list-${autoId.replace(/:/g, "")}`;
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState({
    top: 0,
    left: 0,
    width: 220,
    maxHeight: 260,
    side: "bottom",
  });

  const options = useMemo(
    () =>
      optionsProp
        ? optionsProp.map((o) => ({
            value: String(o.value),
            label: String(o.label),
            disabled: Boolean(o.disabled),
          }))
        : extractSelectOptions(children),
    [optionsProp, children],
  );

  const enableSearch = searchable ?? options.length > 8;
  const currentValue = value === undefined || value === null ? "" : String(value);
  const selectedOption = options.find((o) => o.value === currentValue) || null;

  const filteredOptions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!enableSearch || !q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [enableSearch, options, searchTerm]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const gap = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spaceBelow = vh - rect.bottom - gap - 10;
    const spaceAbove = rect.top - gap - 10;
    const desiredHeight = Math.min(300, Math.max(120, filteredOptions.length * 42 + (enableSearch ? 52 : 16)));
    const side = spaceBelow < Math.min(desiredHeight, 200) && spaceAbove > spaceBelow ? "top" : "bottom";
    const maxHeight = Math.max(140, Math.min(300, side === "top" ? spaceAbove : spaceBelow));
    const width = Math.max(rect.width, variant === "pill" ? 148 : rect.width);
    const maxLeft = Math.max(8, vw - width - 8);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const top = side === "top" ? Math.max(8, rect.top - gap - maxHeight) : rect.bottom + gap;
    setCoords({ top, left, width, maxHeight, side });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, filteredOptions.length]);

  useEffect(() => {
    if (!open) return;
    const selectedIdx = filteredOptions.findIndex((o) => o.value === currentValue && !o.disabled);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : filteredOptions.findIndex((o) => !o.disabled));
    if (enableSearch) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
      setSearchTerm("");
    };
    const onResizeOrScroll = () => updatePosition();
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        setSearchTerm("");
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onResizeOrScroll);
    window.addEventListener("scroll", onResizeOrScroll, true);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onResizeOrScroll);
      window.removeEventListener("scroll", onResizeOrScroll, true);
    };
  }, [open]);

  function selectValue(opt) {
    if (!opt || opt.disabled) return;
    onChange?.({ target: { value: opt.value, name } });
    setOpen(false);
    setSearchTerm("");
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(e) {
    if (disabled) return;
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => {
        for (let i = prev + 1; i < filteredOptions.length; i += 1) {
          if (!filteredOptions[i].disabled) return i;
        }
        return prev;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => {
        for (let i = prev - 1; i >= 0; i -= 1) {
          if (!filteredOptions[i].disabled) return i;
        }
        return prev;
      });
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (activeIndex >= 0 && filteredOptions[activeIndex]) {
        selectValue(filteredOptions[activeIndex]);
      }
    }
  }

  const triggerBase =
    variant === "pill"
      ? "inline-flex items-center justify-between gap-2 min-h-9 rounded-full border border-[#dfd2d0] bg-white px-3.5 text-xs font-bold text-ink shadow-[0_2px_0_#eaded9,inset_0_1px_0_#fff] hover:border-coral/45 hover:bg-[#fff9f5] transition"
      : "flex w-full items-center justify-between gap-2 min-h-11 rounded-[14px] border border-[#d6cbd0] bg-white px-3.5 text-sm text-ink shadow-[inset_0_2px_4px_rgba(48,30,52,0.03)] hover:border-[#b9aab1] transition";

  const openStateClass = open
    ? "border-coral-btn ring-3 ring-coral/20 bg-white"
    : "";

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleTriggerKeyDown}
        className={`${triggerBase} ${openStateClass} text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:border-coral-btn focus:ring-3 focus:ring-coral/20 ${className}`}
      >
        <span
          className={`truncate ${
            selectedOption ? "text-ink" : "text-[#867b86]"
          } ${variant === "pill" ? "font-bold" : "font-medium"}`}
        >
          {selectedOption ? selectedOption.label : placeholder || t("Select...", "चुनें...")}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#7c6c7e] transition-transform duration-200 ${
            open ? "rotate-180 text-coral-btn" : ""
          }`}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            data-side={coords.side}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 140,
            }}
            className="admin-dropdown-menu flex flex-col overflow-hidden rounded-[18px] bg-white/98 backdrop-blur-xl border border-white shadow-[0_24px_50px_-14px_rgba(48,30,52,0.32),0_4px_14px_-4px_rgba(48,30,52,0.14),0_2px_0_rgba(229,217,219,0.9),inset_0_1px_0_#fff] p-1.5"
          >
            {enableSearch && (
              <div className="relative mb-1.5 shrink-0">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveIndex((prev) => Math.min(filteredOptions.length - 1, prev + 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveIndex((prev) => Math.max(0, prev - 1));
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      if (filteredOptions[activeIndex]) {
                        selectValue(filteredOptions[activeIndex]);
                      }
                    }
                  }}
                  placeholder={t("Search options...", "खोजें...")}
                  className="w-full min-h-9 rounded-[11px] bg-[#fbf5f1] border border-[#e6d8d4] pl-8 pr-3 text-xs text-ink placeholder:text-[#8d7f8d] focus:outline-none focus:border-coral-btn"
                />
              </div>
            )}

            <div
              id={listboxId}
              role="listbox"
              className="flex-1 min-h-0 overflow-y-auto space-y-0.5 pr-0.5"
            >
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-muted font-medium">
                  {t("No matching options", "कोई विकल्प नहीं मिला")}
                </div>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const selected = opt.value === currentValue;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={`${opt.value}-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      disabled={opt.disabled}
                      onMouseEnter={() => !opt.disabled && setActiveIndex(idx)}
                      onClick={() => selectValue(opt)}
                      className={`w-full flex items-center justify-between gap-2.5 text-left rounded-[12px] px-3 py-2 text-[13px] leading-snug transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selected
                          ? "bg-gradient-to-r from-[#ffebe5] to-[#ffe0d6] text-[#a32820] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"
                          : active
                            ? "bg-[#fff4ee] text-ink font-medium"
                            : "text-ink font-medium hover:bg-[#fff4ee]"
                      }`}
                    >
                      <span className="min-w-0 break-words">{opt.label}</span>
                      {selected && (
                        <Check className="w-4 h-4 shrink-0 text-coral-btn" strokeWidth={2.6} />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-xl" }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="admin-modal-backdrop fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#21102485] backdrop-blur-[6px] p-0 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`admin-modal-panel relative w-full ${maxWidth} max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden bg-white rounded-t-[28px] sm:rounded-[28px] border border-white/95 shadow-[0_32px_72px_-16px_rgba(24,10,28,0.48),0_4px_0_rgba(232,219,215,0.5),inset_0_1.5px_0_rgba(255,255,255,0.98)]`}
      >
        <div className="shrink-0 bg-gradient-to-b from-[#fffaf6] to-white px-5 sm:px-6 pt-3 sm:pt-5 pb-3.5 border-b border-[#efe4e0]">
          <div
            className="w-11 h-1.5 rounded-full bg-[#e2d6d3] mx-auto mb-3 sm:hidden"
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-ink tracking-[-0.02em] leading-snug">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close", "बंद करें")}
              className="w-9 h-9 rounded-full bg-paper border border-[#eadad5] grid place-items-center text-ink hover:bg-[#ffdfd4] hover:border-coral/40 active:scale-95 transition cursor-pointer shrink-0 shadow-[0_2px_0_#eadad5]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
