import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RotateCcw, Search, ShoppingBag } from "lucide-react";
import { apiRequest, createIdempotencyKey } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { expiryLabel, formatDateTimeIST, formatINRPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ConfirmReceipt,
  ErrorBanner,
  Field,
  inputClass,
  Modal,
  PageHeader,
  RxBadge,
} from "../../shared/components/UI.jsx";

export function SalesPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState("");
  const [selectedItemId, setSelectedItemId] = useState(searchParams.get("itemId") || "");
  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitMode, setUnitMode] = useState("pack");
  const [mode, setMode] = useState("individual");
  const [receipt, setReceipt] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState("");
  const [idemKey, setIdemKey] = useState(() => createIdempotencyKey("sale"));

  const itemsQuery = useQuery({
    queryKey: ["sale-search-items", search],
    queryFn: () =>
      apiRequest(`/api/v1/items?q=${encodeURIComponent(search)}&limit=30`),
  });

  const itemDetailQuery = useQuery({
    queryKey: ["sale-item-detail", selectedItemId],
    queryFn: () => apiRequest(`/api/v1/items/${selectedItemId}`),
    enabled: Boolean(selectedItemId),
  });

  const dayTotalQuery = useQuery({
    queryKey: ["sale-day-total", selectedItemId],
    queryFn: () => apiRequest(`/api/v1/sales/day-total/${selectedItemId}`),
    enabled: Boolean(selectedItemId),
  });

  const todaySalesQuery = useQuery({
    queryKey: ["sales-today"],
    queryFn: () => apiRequest("/api/v1/sales/today"),
  });

  useEffect(() => {
    const data = itemDetailQuery.data;
    if (!data) return;
    const firstEligible = data.eligibleBatchOrder?.[0] || "";
    setBatchId(firstEligible);
  }, [itemDetailQuery.data]);

  const saleMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest("/api/v1/sales", { method: "POST", body: payload }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["sales-today"] });
      queryClient.invalidateQueries({ queryKey: ["sale-item-detail", selectedItemId] });
      queryClient.invalidateQueries({ queryKey: ["sale-day-total", selectedItemId] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setReceipt({
        title: t("Sale confirmed", "बिक्री दर्ज हो गई"),
        details: [
          { label: t("Item", "दवा"), value: res.item?.name },
          { label: t("Remaining batch", "बैच में शेष"), value: `${res.batch?.qtyBase} ${res.item?.baseUnit}` },
          { label: t("Total", "कुल राशि"), value: formatINRPaise(res.movement?.sellingTotalPaise) },
        ],
      });
      setQuantity("1");
      setIdemKey(createIdempotencyKey("sale"));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const reverseMutation = useMutation({
    mutationFn: ({ movementId, reason }) =>
      apiRequest(`/api/v1/movements/${movementId}/reverse`, {
        method: "POST",
        body: { reason },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-today"] });
      queryClient.invalidateQueries({ queryKey: ["sale-item-detail", selectedItemId] });
      queryClient.invalidateQueries({ queryKey: ["sale-day-total", selectedItemId] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setReverseTarget(null);
      setReverseReason("");
      setReceipt({ title: t("Sale reversed via linked movement", "बिक्री रिवर्स हो गई"), details: [] });
    },
    onError: (err) => setErrMsg(err.message),
  });

  const itemDetail = itemDetailQuery.data;
  const eligibleBatches = (itemDetail?.batches || []).filter((b) => b.eligibleForSale);
  const selectedBatch = eligibleBatches.find((b) => b.id === batchId) || null;
  const qtyNum = Math.max(0, Number(quantity) || 0);
  const unitsPerPack = Math.max(1, itemDetail?.item?.unitsPerPack || 1);
  const neededBase = unitMode === "pack" ? qtyNum * unitsPerPack : qtyNum;
  const remainingBase = selectedBatch ? selectedBatch.qtyBase - neededBase : null;
  const estTotalPaise =
    selectedBatch?.pricing?.sellingPricePaise !== null &&
    selectedBatch?.pricing?.sellingPricePaise !== undefined &&
    qtyNum > 0
      ? unitMode === "pack"
        ? selectedBatch.pricing.sellingPricePaise * qtyNum
        : Math.round((selectedBatch.pricing.sellingPricePaise * qtyNum) / unitsPerPack)
      : null;

  const dayInfo = dayTotalQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Record Sale", "बिक्री दर्ज करें")}
        subtitle={`${t("Today's sales", "आज की बिक्री")}: ${formatINRPaise(todaySalesQuery.data?.totalPaise || 0)} (${todaySalesQuery.data?.count || 0} ${t("entries", "एंट्री")})`}
      />

      {receipt && <ConfirmReceipt title={receipt.title} details={receipt.details} onDismiss={() => setReceipt(null)} />}
      <ErrorBanner error={errMsg} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-7 p-4 sm:p-5 space-y-4">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={mode === "individual" ? "primary" : "outline"}
              onClick={() => setMode("individual")}
            >
              {t("Individual Sale", "अलग बिक्री")}
            </Button>
            <Button
              size="sm"
              variant={mode === "daily_total" ? "primary" : "outline"}
              onClick={() => setMode("daily_total")}
            >
              {t("End-of-Day Total", "दिन भर का कुल")}
            </Button>
          </div>

          {mode === "daily_total" && (
            <div className="rounded-xl bg-[#fff4df] border border-[#ebd09c] p-3 text-xs text-[#7d490d] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {t(
                  "Careful: do not enter the same sales twice if you already recorded individual sales today.",
                  "सावधानी: अगर आज की अलग बिक्री पहले दर्ज की है, तो वही बिक्री दोबारा न जोड़ें।",
                )}
              </span>
            </div>
          )}

          {/* Medicine search & picker */}
          <Field label={t("Search medicine by name or code", "नाम या कोड से दवा खोजें")}>
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                className={`${inputClass} pl-10`}
                placeholder="Paracetamol, PARA-500..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </Field>

          <Field label={t("Select item", "दवा चुनें")} required>
            <select
              className={inputClass}
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                setBatchId("");
              }}
            >
              <option value="">{t("— Choose medicine —", "— दवा चुनें —")}</option>
              {(itemsQuery.data?.items || []).map((it) => (
                <option key={it.id} value={it.id}>
                  {it.name} ({it.code}) — {it.cachedQtyBase} {it.baseUnit}
                </option>
              ))}
            </select>
          </Field>

          {itemDetail && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <RxBadge
                  schedule={itemDetail.item.schedule}
                  nrx={itemDetail.item.nrx}
                  rxVerified={itemDetail.item.rxVerified}
                />
                {dayInfo && dayInfo.alreadySoldBase > 0 && (
                  <Badge tone="amber">
                    {t("Already sold today", "आज पहले बिकी")}: {dayInfo.alreadySoldBase} {itemDetail.item.baseUnit} ({dayInfo.entryCount})
                  </Badge>
                )}
              </div>

              <Field label={t("Select eligible batch (FEFO order)", "बैच चुनें (पहले एक्सपायर पहले)")} required>
                <select
                  className={inputClass}
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                >
                  {eligibleBatches.length === 0 ? (
                    <option value="">{t("No sellable batch (out/expired/review)", "कोई बिक्री योग्य बैच नहीं")}</option>
                  ) : (
                    eligibleBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batchNumber || b.batchKey} · Exp {expiryLabel(b.expiryMonth, b.expiryYear, b.expiryNotApplicable)} · {b.qtyBase} {itemDetail.item.baseUnit} · {formatINRPaise(b.pricing?.sellingPricePaise)}/{itemDetail.item.packUnitLabel}
                      </option>
                    ))
                  )}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={t("Quantity", "मात्रा")} required>
                  <input
                    type="number"
                    min="1"
                    className={`${inputClass} text-lg font-bold tabular-nums`}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </Field>
                <Field label={t("Unit", "इकाई")}>
                  <select
                    className={inputClass}
                    value={unitMode}
                    onChange={(e) => setUnitMode(e.target.value)}
                  >
                    <option value="pack">
                      {itemDetail.item.packUnitLabel} (×{unitsPerPack} {itemDetail.item.baseUnit})
                    </option>
                    <option value="base">{itemDetail.item.baseUnit} (×1)</option>
                  </select>
                </Field>
              </div>

              {selectedBatch && (
                <div className="rounded-2xl bg-paper p-4 grid grid-cols-2 gap-3 text-sm tabular-nums">
                  <div>
                    <div className="text-xs text-muted font-bold">{t("Estimated Price", "अनुमानित राशि")}</div>
                    <div className="text-xl font-bold text-ink">
                      {estTotalPaise !== null ? formatINRPaise(estTotalPaise) : t("Ask store", "पूछें")}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted font-bold">{t("Remaining After Sale", "बिक्री के बाद शेष")}</div>
                    <div
                      className={`text-xl font-bold ${
                        remainingBase < 0 ? "text-brand-red" : "text-[#146745]"
                      }`}
                    >
                      {remainingBase} {itemDetail.item.baseUnit}
                    </div>
                  </div>
                </div>
              )}

              <Button
                variant="coral"
                size="lg"
                className="w-full min-h-13"
                loading={saleMutation.isPending}
                disabled={!selectedBatch || qtyNum < 1 || (remainingBase !== null && remainingBase < 0)}
                onClick={() =>
                  saleMutation.mutate({
                    itemId: selectedItemId,
                    batchId,
                    quantity: Math.floor(qtyNum),
                    unitMode,
                    mode,
                    idempotencyKey: idemKey,
                  })
                }
              >
                <ShoppingBag className="w-5 h-5" />
                <span>{t("Confirm Sale", "बिक्री कन्फ़र्म करें")}</span>
              </Button>
            </>
          )}
        </Card>

        {/* Today's sales */}
        <div className="lg:col-span-5 space-y-2.5">
          <h2 className="text-lg font-bold">{t("Today's Sales", "आज की बिक्री सूची")}</h2>
          <Card className="divide-y divide-line">
            {!todaySalesQuery.data?.sales?.length ? (
              <div className="p-4 text-sm text-muted">{t("No sales recorded today.", "आज कोई बिक्री दर्ज नहीं हुई है।")}</div>
            ) : (
              todaySalesQuery.data.sales.map((s) => (
                <div key={s.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-ink truncate">
                      {s.itemName}{" "}
                      {s.isReversed && <Badge tone="neutral">{t("Reversed", "रिवर्स")}</Badge>}
                    </div>
                    <div className="text-xs text-muted">
                      {s.unitQty} {s.unitLabel} ({s.qtyBase} {s.baseUnit}) · {s.batchNumber} · {formatDateTimeIST(s.createdAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold tabular-nums">
                      {formatINRPaise(s.sellingTotalPaise)}
                    </span>
                    {!s.isReversed && (
                      <button
                        type="button"
                        onClick={() => setReverseTarget(s)}
                        className="w-9 h-9 rounded-full hover:bg-paper grid place-items-center text-muted cursor-pointer"
                        aria-label={t("Undo sale", "बिक्री रिवर्स करें")}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(reverseTarget)}
        onClose={() => setReverseTarget(null)}
        title={t("Undo Sale (Linked Reversal)", "बिक्री रिवर्स करें")}
      >
        <div className="space-y-4">
          <Field label={t("Reason", "कारण")} required>
            <input
              className={inputClass}
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              placeholder={t("Customer returned / wrong entry", "ग्राहक ने लौटाया / गलत एंट्री")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReverseTarget(null)}>
              {t("Cancel", "रद्द करें")}
            </Button>
            <Button
              variant="danger"
              disabled={reverseReason.trim().length < 3}
              loading={reverseMutation.isPending}
              onClick={() =>
                reverseMutation.mutate({
                  movementId: reverseTarget.id,
                  reason: reverseReason.trim(),
                })
              }
            >
              {t("Reverse Sale", "रिवर्स करें")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
