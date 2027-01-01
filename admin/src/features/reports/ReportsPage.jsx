import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, RefreshCw } from "lucide-react";
import { apiRequest, apiUrl } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { formatDDMMYYYY, formatINRPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  LoadingState,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function ReportsPage() {
  const { t } = useLanguage();
  const { hasRole } = useAuth();
  const [days, setDays] = useState(30);
  const [reconcileResult, setReconcileResult] = useState(null);
  const [reconciling, setReconciling] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ["reports-summary", days],
    queryFn: () => apiRequest(`/api/v1/reports/summary?days=${days}`),
  });

  async function runReconcile() {
    setReconciling(true);
    try {
      const res = await apiRequest("/api/v1/reports/reconcile");
      setReconcileResult(res);
    } finally {
      setReconciling(false);
    }
  }

  if (summaryQuery.isLoading) return <LoadingState />;
  if (summaryQuery.error) return <ErrorBanner error={summaryQuery.error} onRetry={summaryQuery.refetch} />;

  const s = summaryQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Reports & Exports", "रिपोर्ट व CSV डाउनलोड")}
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href={apiUrl("/api/v1/reports/export?type=stock")}
              className="inline-flex items-center gap-2 min-h-10 px-4 rounded-full bg-white border border-[#301e3436] text-xs font-bold hover:bg-paper"
            >
              <Download className="w-4 h-4" />
              {t("Stock CSV", "स्टॉक CSV")}
            </a>
            <a
              href={apiUrl("/api/v1/reports/export?type=movements")}
              className="inline-flex items-center gap-2 min-h-10 px-4 rounded-full bg-white border border-[#301e3436] text-xs font-bold hover:bg-paper"
            >
              <Download className="w-4 h-4" />
              {t("Movements CSV", "मूवमेंट CSV")}
            </a>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs font-bold text-muted">{t("Active Items", "सक्रिय दवाएँ")}</div>
          <div className="text-2xl font-bold tabular-nums mt-0.5">{s.inventory.totalItems}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-bold text-muted">{t("Active Batches", "सक्रिय बैच")}</div>
          <div className="text-2xl font-bold tabular-nums mt-0.5">{s.inventory.activeBatches}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-bold text-muted">{t("MRP Valuation", "MRP मूल्य")}</div>
          <div className="text-2xl font-bold tabular-nums mt-0.5">
            {formatINRPaise(s.inventory.mrpValuationPaise)}
          </div>
        </Card>
        {hasRole("owner") && s.inventory.costValuationPaise !== undefined && (
          <Card className="p-4">
            <div className="text-xs font-bold text-muted">{t("Cost Valuation (Owner)", "लागत मूल्य (निजी)")}</div>
            <div className="text-2xl font-bold tabular-nums mt-0.5">
              {formatINRPaise(s.inventory.costValuationPaise)}
            </div>
          </Card>
        )}
      </div>

      {/* Ledger reconciliation check */}
      {hasRole("owner", "pharmacist") && (
        <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-bold text-sm text-ink">
              {t("Ledger Reconciliation", "खाता व बैलेंस मिलान")}
            </div>
            <p className="text-xs text-muted">
              {t(
                "Checks cached batch and item quantities against the append-only movement ledger.",
                "मौजूदा स्टॉक की तुलना मूवमेंट लेजर से करता है।",
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" loading={reconciling} onClick={runReconcile}>
            <RefreshCw className="w-4 h-4" />
            {t("Run Check", "जाँच करें")}
          </Button>
        </Card>
      )}

      {reconcileResult && (
        <Card className="p-4 flex items-center gap-3">
          <CheckCircle2
            className={`w-5 h-5 shrink-0 ${reconcileResult.ok ? "text-[#146745]" : "text-brand-red"}`}
          />
          <div className="text-sm">
            <span className="font-bold">
              {reconcileResult.ok
                ? t("Balances match the ledger exactly.", "सभी बैलेंस लेजर से बिल्कुल मिलते हैं।")
                : t("Drift detected!", "अंतर मिला है!")}
            </span>{" "}
            <span className="text-muted">
              ({reconcileResult.checkedItems} items, {reconcileResult.checkedBatches} batches checked)
            </span>
          </div>
        </Card>
      )}

      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-lg font-bold">{t("Sales by Date", "तारीख अनुसार बिक्री")}</h2>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="min-h-9 rounded-full border border-line bg-white px-3 text-xs font-bold"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </div>
        <Card className="divide-y divide-line">
          {!s.salesByDate?.length ? (
            <div className="p-4 text-sm text-muted">{t("No sales in this period.", "इस अवधि में कोई बिक्री नहीं हुई।")}</div>
          ) : (
            s.salesByDate.map((r) => (
              <div key={r.date} className="p-3.5 sm:px-4 flex items-center justify-between text-sm">
                <div>
                  <div className="font-bold">{formatDDMMYYYY(r.date)}</div>
                  <div className="text-xs text-muted">{r.entries} entries · {r.qtyBase} base units</div>
                </div>
                <Badge tone="mint" className="tabular-nums">{formatINRPaise(r.salesPaise)}</Badge>
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  );
}
