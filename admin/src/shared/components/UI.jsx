import React from "react";
import { AlertCircle, CheckCircle2, ChevronRight, Loader2, RefreshCw, X } from "lucide-react";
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

export function Modal({ open, onClose, title, children, maxWidth = "max-w-xl" }) {
  const { t } = useLanguage();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#27142980] backdrop-blur-[4px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[92dvh] overflow-y-auto bg-white rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 shadow-[0_28px_60px_-14px_rgba(24,10,28,0.42),inset_0_1.5px_0_rgba(255,255,255,0.95)]`}
      >
        <div className="w-11 h-1.5 rounded-full bg-[#e2d8dc] mx-auto mb-3 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-line">
          <h2 className="text-lg sm:text-xl font-bold text-ink tracking-[-0.02em]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close", "बंद करें")}
            className="w-10 h-10 rounded-full bg-paper grid place-items-center text-ink hover:bg-[#ffdfd4] active:scale-95 transition cursor-pointer shrink-0 shadow-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
