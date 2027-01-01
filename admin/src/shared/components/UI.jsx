import React from "react";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, X } from "lucide-react";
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
    primary: "bg-ink text-white hover:bg-[#4b3151] active:scale-[0.98]",
    coral: "bg-coral-btn text-white hover:bg-[#c03428] active:scale-[0.98]",
    outline: "bg-white text-ink border border-[#301e3436] hover:bg-paper active:scale-[0.98]",
    ghost: "text-ink hover:bg-paper",
    danger: "bg-[#b73329] text-white hover:bg-[#92241b] active:scale-[0.98]",
    mint: "bg-[#146745] text-white hover:bg-[#0f5136] active:scale-[0.98]",
  };
  const sizes = {
    sm: "min-h-10 px-3.5 text-sm rounded-full",
    md: "min-h-11 px-5 text-sm sm:text-[0.95rem] rounded-full",
    lg: "min-h-12 px-6 text-base rounded-full",
  };
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-bold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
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
      className={`bg-white border border-line rounded-2xl shadow-[0_6px_24px_rgba(48,30,52,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "bg-[#f3eef1] text-ink",
    mint: "bg-[#e5f7ed] text-[#146745]",
    amber: "bg-[#fff4df] text-[#8d5211]",
    red: "bg-[#ffe9e6] text-[#a32820]",
    violet: "bg-[#efecff] text-[#5c3fa6]",
    blue: "bg-[#eaf3ff] text-[#1e5394]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${tones[tone]} ${className}`}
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
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
          {title}
        </h1>
        {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tone = "paper", onClick }) {
  const iconBgs = {
    paper: "bg-[#ffebe5] text-[#d84839]",
    mint: "bg-[#e2f6ee] text-[#146745]",
    amber: "bg-[#fff4df] text-[#9b5b10]",
    red: "bg-[#ffe9e6] text-[#b73329]",
    violet: "bg-[#efecff] text-[#6d4db8]",
    blue: "bg-[#eaf3ff] text-[#1e5394]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left w-full bg-white border border-line rounded-2xl p-4 hover:border-[#301e343d] hover:shadow-[0_8px_22px_rgba(48,30,52,0.06)] active:scale-[0.99] transition cursor-pointer flex items-center gap-3.5 min-h-[82px]"
    >
      {Icon && (
        <span className={`w-11 h-11 rounded-full grid place-items-center shrink-0 ${iconBgs[tone]}`}>
          <Icon className="w-5 h-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold text-muted uppercase tracking-wide truncate">{label}</div>
        <div className="text-2xl font-bold text-ink tabular-nums leading-tight mt-0.5">{value}</div>
        {sub && <div className="text-xs text-muted mt-0.5 truncate">{sub}</div>}
      </div>
    </button>
  );
}

export function LoadingState({ label }) {
  const { t } = useLanguage();
  return (
    <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted">
      <Loader2 className="w-7 h-7 animate-spin text-coral-btn" />
      <p className="text-sm font-medium">{label || t("Loading...", "लोड हो रहा है...")}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-12 px-4 text-center bg-white border border-dashed border-line rounded-2xl">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-paper text-coral-btn grid place-items-center mx-auto mb-3">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      {description && <p className="text-sm text-muted mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ error, onRetry, className = "" }) {
  const { t } = useLanguage();
  if (!error) return null;
  const message = typeof error === "string" ? error : error.message || t("Something went wrong.", "कुछ गलत हुआ।");
  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#fff0ee] border border-[#f2c4be] p-4 text-[#8c231c] ${className}`}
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
      className="rounded-2xl bg-mint-bg border border-[#b9e1ce] p-4 text-[#14533a]"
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
    <div className="flex flex-col gap-1">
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
  "w-full min-h-11 rounded-xl border border-[#cfc5ca] bg-white px-3.5 text-sm text-ink placeholder:text-[#867b86] focus:border-coral-btn focus:outline-none focus:ring-2 focus:ring-coral/25";

export function Modal({ open, onClose, title, children, maxWidth = "max-w-xl" }) {
  const { t } = useLanguage();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#27142980] backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close", "बंद करें")}
            className="w-10 h-10 rounded-full bg-paper grid place-items-center text-ink hover:bg-[#ffdfd4] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
