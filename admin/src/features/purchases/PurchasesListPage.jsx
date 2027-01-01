import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Camera, ChevronRight, Plus, ReceiptText } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { formatDDMMYYYY, formatINRPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function PurchasesListPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";

  const query = useQuery({
    queryKey: ["purchases", status],
    queryFn: () =>
      apiRequest(`/api/v1/purchases${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  });

  const tabs = [
    { id: "", label: t("All", "सभी") },
    { id: "needs_review", label: t("Awaiting Review", "समीक्षा बाकी") },
    { id: "posted", label: t("Posted", "दर्ज") },
    { id: "historical_recorded", label: t("Historical", "ऐतिहासिक") },
  ];

  const drafts = query.data?.drafts || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("Purchases & Bill Drafts", "खरीद व बिल ड्राफ़्ट")}
        subtitle={t(
          "Only reviewed & confirmed bills change live stock. Historical bills record zero movement.",
          "केवल जाँचे व कन्फ़र्म किए गए बिल ही लाइव स्टॉक बदलते हैं।",
        )}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate("/purchases/scan?manual=1")}>
              <Plus className="w-4 h-4" />
              {t("Manual Draft", "मैन्युअल बिल")}
            </Button>
            <Button variant="coral" onClick={() => navigate("/purchases/scan")}>
              <Camera className="w-4 h-4" />
              {t("Scan Bill", "बिल स्कैन करें")}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSearchParams(tab.id ? { status: tab.id } : {})}
            className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition ${
              status === tab.id ? "bg-ink text-white" : "bg-white border border-line text-ink hover:bg-paper"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {query.isLoading && <LoadingState />}
      {query.error && <ErrorBanner error={query.error} onRetry={query.refetch} />}

      {!query.isLoading && !query.error && drafts.length === 0 && (
        <EmptyState
          icon={ReceiptText}
          title={t("No purchase bills found", "कोई खरीद बिल नहीं मिला")}
          description={t("Take a photo of a packing list or tax invoice to start.", "पैकिंग लिस्ट या बिल की फ़ोटो लें।")}
          action={
            <Button variant="coral" onClick={() => navigate("/purchases/scan")}>
              <Camera className="w-4 h-4" />
              {t("Scan Bill", "बिल स्कैन करें")}
            </Button>
          }
        />
      )}

      {drafts.length > 0 && (
        <div className="space-y-2.5">
          {drafts.map((d) => {
            const tone =
              d.status === "posted"
                ? "mint"
                : d.status === "historical_recorded"
                  ? "blue"
                  : d.status === "rejected"
                    ? "red"
                    : "amber";
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => navigate(`/purchases/${d.id}`)}
                className="w-full text-left bg-white border border-line rounded-2xl p-4 hover:border-[#301e343d] transition cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink truncate">
                      {d.documentNumber || t("Untitled draft", "बिना नंबर का बिल")}
                    </span>
                    <Badge tone={tone}>{d.status.replaceAll("_", " ")}</Badge>
                    {d.isHistorical && <Badge tone="blue">{t("Historical", "ऐतिहासिक")}</Badge>}
                  </div>
                  <div className="text-xs text-muted mt-1 truncate">
                    {d.supplier || t("Unknown supplier", "सप्लायर अज्ञात")} ·{" "}
                    {d.documentDate ? formatDDMMYYYY(d.documentDate) : "—"} ·{" "}
                    {d.lines?.length || 0} {t("lines", "पंक्तियाँ")}
                    {d.printedTotals?.totalAmountPaise !== null && d.printedTotals?.totalAmountPaise !== undefined
                      ? ` · ${formatINRPaise(d.printedTotals.totalAmountPaise)}`
                      : ""}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
