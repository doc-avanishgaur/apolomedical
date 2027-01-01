import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  ChevronRight,
  Clock,
  IndianRupee,
  Package,
  PackageMinus,
  Plus,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { formatDateTimeIST, formatDDMMYYYY, formatINRPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
  StatCard,
} from "../../shared/components/UI.jsx";

export function DashboardPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiRequest("/api/v1/dashboard"),
  });

  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorBanner error={query.error} onRetry={query.refetch} />;

  const d = query.data;

  const quickActions = [
    {
      onClick: () => navigate("/purchases/scan"),
      icon: Camera,
      title: t("Scan Bill", "बिल स्कैन करें"),
      sub: t("Upload bill photo & OCR", "फ़ोटो से ऑटो एंट्री"),
      cardClass:
        "bg-gradient-to-br from-[#f86758] via-[#eb5143] to-[#cc3429] text-white border border-white/25 shadow-[0_4px_0_#9b2219,0_16px_28px_-10px_rgba(217,66,53,0.48),inset_0_1.5px_0_rgba(255,255,255,0.38)]",
      iconClass:
        "bg-white/22 text-white border border-white/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)]",
      subClass: "text-white/85",
      arrowClass: "text-white/80",
    },
    {
      onClick: () => navigate("/sales"),
      icon: ShoppingBag,
      title: t("Record Sale", "बिक्री दर्ज करें"),
      sub: t("Quick counter checkout", "काउंटर बिक्री एंट्री"),
      cardClass:
        "bg-gradient-to-br from-[#472c4d] via-[#341f38] to-[#26162a] text-white border border-white/15 shadow-[0_4px_0_#1a0d1d,0_16px_28px_-10px_rgba(48,30,52,0.42),inset_0_1.5px_0_rgba(255,255,255,0.22)]",
      iconClass:
        "bg-white/14 text-[#ffad9e] border border-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]",
      subClass: "text-white/75",
      arrowClass: "text-white/70",
    },
    {
      onClick: () => navigate("/inventory?new=1"),
      icon: Plus,
      title: t("Add Stock / Item", "नया स्टॉक जोड़ें"),
      sub: t("New medicine & batch", "दवा या बैच जोड़ें"),
      cardClass:
        "bg-gradient-to-br from-white to-[#fff5ee] text-ink border border-white shadow-[0_4px_0_#e4d4d0,0_14px_26px_-10px_rgba(48,30,52,0.16),inset_0_1.5px_0_#fff]",
      iconClass:
        "bg-gradient-to-br from-[#e7faf0] to-[#c4efd8] text-[#146745] border border-white shadow-[0_6px_12px_-4px_rgba(20,103,69,0.25),inset_0_1px_1px_#fff]",
      subClass: "text-muted",
      arrowClass: "text-[#9f91a0]",
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Shop Overview", "दुकान का सार")}
        subtitle={`${t("Business date", "तारीख")}: ${formatDDMMYYYY(d.businessDate)} (IST)`}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw className={`w-4 h-4 ${query.isFetching ? "animate-spin" : ""}`} />
            <span>{t("Refresh", "रिफ़्रेश")}</span>
          </Button>
        }
      />

      {/* Tactile 3D counter quick-action cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
        {quickActions.map((action) => {
          const ActionIcon = action.icon;
          return (
            <button
              key={action.title}
              type="button"
              onClick={action.onClick}
              className={`group w-full text-left rounded-[22px] p-4 min-h-[76px] flex items-center gap-3.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-[1px] cursor-pointer ${action.cardClass}`}
            >
              <span
                className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${action.iconClass}`}
              >
                <ActionIcon className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[15px] leading-tight truncate">
                  {action.title}
                </div>
                <div className={`text-xs mt-0.5 truncate ${action.subClass}`}>
                  {action.sub}
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${action.arrowClass}`}
              />
            </button>
          );
        })}
      </div>

      {/* Real clickable counts opening matching filtered lists */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
        <StatCard
          label={t("Stock Items", "कुल दवाएँ")}
          value={d.stockItems}
          icon={Package}
          tone="blue"
          onClick={() => navigate("/inventory")}
        />
        <StatCard
          label={t("Low Stock", "कम स्टॉक")}
          value={d.lowStock}
          icon={AlertTriangle}
          tone="amber"
          onClick={() => navigate("/inventory?filter=low")}
        />
        <StatCard
          label={t("Out of Stock", "खत्म स्टॉक")}
          value={d.outOfStock}
          icon={PackageMinus}
          tone="red"
          onClick={() => navigate("/inventory?filter=out")}
        />
        <StatCard
          label={t("Expiring (90d)", "एक्सपायरी (90 दिन)")}
          value={d.upcomingExpiry}
          sub={`30d: ${d.expiryBreakdown?.d30 || 0} · 60d: ${d.expiryBreakdown?.d60 || 0} · Exp: ${d.expiryBreakdown?.expired || 0}`}
          icon={Clock}
          tone="violet"
          onClick={() => navigate("/alerts?tab=expiry")}
        />
        <StatCard
          label={t("Sales Today", "आज की बिक्री")}
          value={formatINRPaise(d.salesToday?.totalPaise || 0)}
          sub={`${d.salesToday?.count || 0} ${t("entries", "एंट्री")}`}
          icon={IndianRupee}
          tone="mint"
          onClick={() => navigate("/sales")}
        />
        <StatCard
          label={t("Bills to Review", "समीक्षा के लिए बिल")}
          value={d.billsAwaitingReview}
          sub={`${t("Review lots", "रिव्यू लॉट")}: ${d.reviewLots || 0}`}
          icon={ReceiptText}
          tone="paper"
          onClick={() => navigate("/purchases?status=needs_review")}
        />
      </div>

      {/* Secondary review attention banner */}
      {(d.unverifiedRxCount > 0 || d.reviewLots > 0 || d.quarantinedLots > 0) && (
        <Card className="p-4 bg-gradient-to-r from-[#fff8ec] to-[#ffefd4] border-[#f2d6a8]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-sm font-bold text-[#7d490d]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#c07011]" />
              <span>
                {t("Pharmacist attention needed:", "फार्मासिस्ट जाँच ज़रूरी:")}{" "}
                {d.unverifiedRxCount} {t("unverified Rx items", "असत्यापित पर्चा दवाएँ")},{" "}
                {d.reviewLots} {t("review lots", "रिव्यू लॉट")},{" "}
                {d.quarantinedLots} {t("quarantined", "क्वारंटीन")}
              </span>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/alerts?tab=review")}>
              {t("Open alerts", "अलर्ट देखें")}
            </Button>
          </div>
        </Card>
      )}

      {/* Recent movement ledger */}
      <section>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-lg font-bold text-ink tracking-[-0.02em]">
            {t("Recent Stock Activity", "हाल की स्टॉक गतिविधि")}
          </h2>
          <Button size="sm" variant="ghost" onClick={() => navigate("/reports")}>
            {t("Reports & Ledger", "रिपोर्ट देखें")}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {!d.recentMovements?.length ? (
          <EmptyState
            icon={Package}
            title={t("No stock movements yet", "अभी कोई स्टॉक एंट्री नहीं है")}
            description={t(
              "Start with Opening Count from your register or upload a purchase bill.",
              "रजिस्टर की ओपनिंग गिनती डालें या खरीद बिल अपलोड करें।",
            )}
            action={
              <Button variant="primary" onClick={() => navigate("/opening")}>
                {t("Go to Opening Count", "ओपनिंग गिनती खोलें")}
              </Button>
            }
          />
        ) : (
          <Card className="divide-y divide-[#f0e7ea] overflow-hidden">
            {d.recentMovements.map((m) => {
              const inbound = m.qtyDeltaBase > 0;
              return (
                <div
                  key={m.id}
                  className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-[#fcf6f2] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 shadow-sm ${
                        inbound
                          ? "bg-gradient-to-br from-[#e7faf0] to-[#c9f0db] text-[#146745]"
                          : "bg-gradient-to-br from-[#fff0ed] to-[#ffd3cb] text-[#a32820]"
                      }`}
                    >
                      {inbound ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-ink truncate">
                        {m.itemName}{" "}
                        <span className="text-muted font-normal">({m.batchNumber})</span>
                      </div>
                      <div className="text-xs text-muted truncate">
                        {m.type.replaceAll("_", " ")} · {m.actorName} · {formatDateTimeIST(m.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge tone={inbound ? "mint" : "red"} className="tabular-nums">
                      {inbound ? "+" : ""}
                      {m.qtyDeltaBase} {m.baseUnit}
                    </Badge>
                    {m.sellingTotalPaise !== null && m.sellingTotalPaise !== undefined && (
                      <div className="text-xs font-bold text-ink tabular-nums mt-0.5">
                        {formatINRPaise(m.sellingTotalPaise)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </section>
    </div>
  );
}
