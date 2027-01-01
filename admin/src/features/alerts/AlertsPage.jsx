import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { expiryLabel } from "../../shared/utils/format.js";
import {
  Badge,
  Card,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function AlertsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "expiry";

  const query = useQuery({
    queryKey: ["alerts"],
    queryFn: () => apiRequest("/api/v1/alerts"),
  });

  if (query.isLoading) return <LoadingState />;
  if (query.error) return <ErrorBanner error={query.error} onRetry={query.refetch} />;

  const a = query.data;
  const tabs = [
    { id: "expiry", label: `${t("Expiry (30/60/90d)", "एक्सपायरी")} (${a.expiry90.length + a.expired.length})` },
    { id: "low", label: `${t("Low & Out", "कम / खत्म")} (${a.lowStock.length + a.outOfStock.length})` },
    { id: "review", label: `${t("Review / Quarantined", "रिव्यू / क्वारंटीन")} (${a.reviewLots.length + a.quarantinedLots.length})` },
    { id: "rx", label: `${t("Unverified Rx", "असत्यापित पर्चा")} (${a.unverifiedRx.length})` },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={t("Alerts & Action List", "अलर्ट व ज़रूरी काम")} />

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setSearchParams({ tab: x.id })}
            className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition ${
              tab === x.id ? "bg-ink text-white" : "bg-white border border-line text-ink hover:bg-paper"
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>

      {tab === "expiry" && (
        <div className="space-y-4">
          {[
            { title: t("Expired Lots (blocked)", "एक्सपायर लॉट (बंद)"), rows: a.expired, tone: "red" },
            { title: t("Expiring within 30 days", "30 दिनों में एक्सपायर"), rows: a.expiry30, tone: "red" },
            { title: t("Expiring within 60 days", "60 दिनों में एक्सपायर"), rows: a.expiry60, tone: "amber" },
            { title: t("Expiring within 90 days", "90 दिनों में एक्सपायर"), rows: a.expiry90, tone: "violet" },
          ].map((sec) => (
            <section key={sec.title}>
              <h2 className="text-sm font-bold text-ink mb-2">{sec.title} ({sec.rows.length})</h2>
              <Card className="divide-y divide-line">
                {sec.rows.length === 0 ? (
                  <div className="p-3.5 text-xs text-muted">{t("None", "कोई नहीं")}</div>
                ) : (
                  sec.rows.map((r) => (
                    <button
                      key={`${sec.title}-${r.batchId}`}
                      type="button"
                      onClick={() => navigate(`/inventory/${r.itemId}`)}
                      className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-paper cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-bold">{r.itemName}</div>
                        <div className="text-xs text-muted">
                          Batch {r.batchNumber} · Exp {expiryLabel(r.expiryMonth, r.expiryYear)}
                        </div>
                      </div>
                      <Badge tone={sec.tone}>
                        {r.qtyBase} {r.baseUnit} {r.daysToExpiry !== null ? `· ${r.daysToExpiry}d` : ""}
                      </Badge>
                    </button>
                  ))
                )}
              </Card>
            </section>
          ))}
        </div>
      )}

      {tab === "low" && (
        <div className="space-y-4">
          <section>
            <h2 className="text-sm font-bold mb-2">{t("Out of Stock", "खत्म स्टॉक")} ({a.outOfStock.length})</h2>
            <Card className="divide-y divide-line">
              {a.outOfStock.length === 0 ? (
                <div className="p-3.5 text-xs text-muted">{t("None", "कोई नहीं")}</div>
              ) : (
                a.outOfStock.map((it) => (
                  <button key={it.id} type="button" onClick={() => navigate(`/inventory/${it.id}`)} className="w-full p-3.5 flex justify-between text-left hover:bg-paper cursor-pointer">
                    <span className="text-sm font-bold">{it.name} <span className="text-xs text-muted font-normal">({it.code})</span></span>
                    <Badge tone="red">0 {it.baseUnit}</Badge>
                  </button>
                ))
              )}
            </Card>
          </section>
          <section>
            <h2 className="text-sm font-bold mb-2">{t("Low Stock", "कम स्टॉक")} ({a.lowStock.length})</h2>
            <Card className="divide-y divide-line">
              {a.lowStock.length === 0 ? (
                <div className="p-3.5 text-xs text-muted">{t("None", "कोई नहीं")}</div>
              ) : (
                a.lowStock.map((it) => (
                  <button key={it.id} type="button" onClick={() => navigate(`/inventory/${it.id}`)} className="w-full p-3.5 flex justify-between text-left hover:bg-paper cursor-pointer">
                    <span className="text-sm font-bold">{it.name} <span className="text-xs text-muted font-normal">(min {it.reorderLevel})</span></span>
                    <Badge tone="amber">{it.cachedQtyBase} {it.baseUnit}</Badge>
                  </button>
                ))
              )}
            </Card>
          </section>
        </div>
      )}

      {tab === "review" && (
        <div className="space-y-4">
          {[
            { title: t("Review Lots (missing batch/expiry)", "रिव्यू लॉट"), rows: a.reviewLots, tone: "amber" },
            { title: t("Quarantined Lots (blocked)", "क्वारंटीन लॉट"), rows: a.quarantinedLots, tone: "red" },
          ].map((sec) => (
            <section key={sec.title}>
              <h2 className="text-sm font-bold mb-2">{sec.title} ({sec.rows.length})</h2>
              <Card className="divide-y divide-line">
                {sec.rows.length === 0 ? (
                  <div className="p-3.5 text-xs text-muted">{t("None", "कोई नहीं")}</div>
                ) : (
                  sec.rows.map((r) => (
                    <button key={r.batchId} type="button" onClick={() => navigate(`/inventory/${r.itemId}`)} className="w-full p-3.5 flex justify-between text-left hover:bg-paper cursor-pointer">
                      <div>
                        <div className="text-sm font-bold">{r.itemName}</div>
                        <div className="text-xs text-muted">Batch {r.batchNumber}</div>
                      </div>
                      <Badge tone={sec.tone}>{r.qtyBase} {r.baseUnit}</Badge>
                    </button>
                  ))
                )}
              </Card>
            </section>
          ))}
        </div>
      )}

      {tab === "rx" && (
        <Card className="divide-y divide-line">
          {a.unverifiedRx.length === 0 ? (
            <div className="p-4 text-sm text-muted">{t("All items verified.", "सभी दवाएँ सत्यापित हैं।")}</div>
          ) : (
            a.unverifiedRx.map((it) => (
              <button key={it.id} type="button" onClick={() => navigate(`/inventory/${it.id}`)} className="w-full p-3.5 flex justify-between text-left hover:bg-paper cursor-pointer">
                <span className="text-sm font-bold">{it.name} <span className="text-xs text-muted font-normal">({it.code})</span></span>
                <Badge tone="amber">{t("Needs Rx review", "सत्यापन बाकी")}</Badge>
              </button>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
