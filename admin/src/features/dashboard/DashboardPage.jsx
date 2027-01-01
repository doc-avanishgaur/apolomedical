import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  Clock,
  IndianRupee,
  Package,
  PackageMinus,
  Plus,
  ReceiptText,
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

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Shop Overview", "दुकान का सार")}
        subtitle={`${t("Business date", "तारीख")}: ${formatDDMMYYYY(d.businessDate)} (IST)`}
      />

      {/* Primary counter actions FIRST above counts/charts for one-handed phone use */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Button
          variant="coral"
          size="lg"
          onClick={() => navigate("/purchases/scan")}
          className="justify-start px-5 min-h-14"
        >
          <Camera className="w-5 h-5" />
          <span>{t("Scan Bill", "बिल स्कैन करें")}</span>
        </Button>
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate("/sales")}
          className="justify-start px-5 min-h-14"
        >
          <ShoppingBag className="w-5 h-5" />
          <span>{t("Record Sale", "बिक्री दर्ज करें")}</span>
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => navigate("/inventory?new=1")}
          className="justify-start px-5 min-h-14"
        >
          <Plus className="w-5 h-5" />
          <span>{t("Add Stock / Item", "नया स्टॉक जोड़ें")}</span>
        </Button>
      </div>

      {/* Real clickable counts opening matching filtered lists */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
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
          sub={`30d: ${d.expiryBreakdown?.d30 || 0} · 60d: ${d.expiryBreakdown?.d60 || 0} · Expired: ${d.expiryBreakdown?.expired || 0}`}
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

      {/* Secondary review bar */}
      {(d.unverifiedRxCount > 0 || d.reviewLots > 0 || d.quarantinedLots > 0) && (
        <Card className="p-4 bg-[#fff8ed] border-[#f2d6a8]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-[#7d490d]">
              {t("Pharmacist attention needed:", "फार्मासिस्ट जाँच ज़रूरी:")}{" "}
              {d.unverifiedRxCount} {t("unverified Rx items", "असत्यापित पर्चा दवाएँ")},{" "}
              {d.reviewLots} {t("review lots", "रिव्यू लॉट")},{" "}
              {d.quarantinedLots} {t("quarantined", "क्वारंटीन")}
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/alerts?tab=review")}>
              {t("Open alerts", "अलर्ट देखें")}
            </Button>
          </div>
        </Card>
      )}

      {/* Recent movement ledger */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-ink">
            {t("Recent Stock Activity", "हाल की स्टॉक गतिविधि")}
          </h2>
          <Button size="sm" variant="ghost" onClick={() => navigate("/reports")}>
            {t("Reports & Ledger", "रिपोर्ट देखें")}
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
          <Card className="divide-y divide-line">
            {d.recentMovements.map((m) => {
              const inbound = m.qtyDeltaBase > 0;
              return (
                <div
                  key={m.id}
                  className="p-3.5 sm:px-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full grid place-items-center shrink-0 ${
                        inbound
                          ? "bg-[#e5f7ed] text-[#146745]"
                          : "bg-[#ffe9e6] text-[#a32820]"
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
                        {m.itemName} <span className="text-muted font-normal">({m.batchNumber})</span>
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
