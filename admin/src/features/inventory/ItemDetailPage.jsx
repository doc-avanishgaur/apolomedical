import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RotateCcw, ShieldCheck, ShoppingBag } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import {
  expiryLabel,
  formatDateTimeIST,
  formatINRPaise,
  paiseToInput,
  rupeesToPaise,
} from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ConfirmReceipt,
  ErrorBanner,
  Field,
  inputClass,
  LoadingState,
  Modal,
  PageHeader,
  RxBadge,
} from "../../shared/components/UI.jsx";

export function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState("");
  const [rxForm, setRxForm] = useState({ schedule: "", nrx: false, published: false });
  const [rxOpen, setRxOpen] = useState(false);
  const [batchEdit, setBatchEdit] = useState(null);

  const detailQuery = useQuery({
    queryKey: ["item", id],
    queryFn: () => apiRequest(`/api/v1/items/${id}`),
  });

  const rxMutation = useMutation({
    mutationFn: (body) =>
      apiRequest(`/api/v1/items/${id}/rx-verify`, { method: "POST", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["item", id] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setNotice(t("Pharmacist prescription verification saved.", "फार्मासिस्ट सत्यापन सेव हुआ।"));
      setRxOpen(false);
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const batchMutation = useMutation({
    mutationFn: ({ batchId, body }) =>
      apiRequest(`/api/v1/items/batches/${batchId}`, { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["item", id] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      setBatchEdit(null);
      setNotice(t("Batch updated.", "बैच अपडेट हुआ।"));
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
      queryClient.invalidateQueries({ queryKey: ["item", id] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setReverseTarget(null);
      setReverseReason("");
      setNotice(t("Linked reversal movement posted.", "रिवर्सल एंट्री दर्ज हो गई।"));
    },
    onError: (err) => setErrMsg(err.message),
  });

  if (detailQuery.isLoading) return <LoadingState />;
  if (detailQuery.error) return <ErrorBanner error={detailQuery.error} onRetry={detailQuery.refetch} />;

  const { item, batches, eligibleBatchOrder, movements } = detailQuery.data;
  const isPharmacist = hasRole("pharmacist");
  const isOwner = hasRole("owner");

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => navigate("/inventory")}>
          <ArrowLeft className="w-4 h-4" />
          {t("Back", "वापस")}
        </Button>
      </div>

      <PageHeader
        title={item.name}
        subtitle={`${item.code} · ${item.packSizeLabel} · 1 ${item.packUnitLabel} = ${item.unitsPerPack} ${item.baseUnit}`}
        actions={
          <>
            {isPharmacist && (
              <Button
                variant="outline"
                onClick={() => {
                  setRxForm({
                    schedule: item.schedule || "",
                    nrx: Boolean(item.nrx),
                    published: Boolean(item.published),
                  });
                  setRxOpen(true);
                }}
              >
                <ShieldCheck className="w-4 h-4" />
                {t("Verify Rx & Publish", "पर्चा जाँच व पब्लिश")}
              </Button>
            )}
            <Button variant="coral" onClick={() => navigate(`/sales?itemId=${item.id}`)}>
              <ShoppingBag className="w-4 h-4" />
              {t("Sell", "बिक्री")}
            </Button>
          </>
        }
      />

      {notice && <ConfirmReceipt title={notice} onDismiss={() => setNotice(null)} />}
      <ErrorBanner error={errMsg} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5">
          <div className="text-xs text-muted font-bold">{t("Total Balance", "कुल बैलेंस")}</div>
          <div className="text-xl font-bold tabular-nums mt-0.5">
            {item.cachedQtyBase} {item.baseUnit}
          </div>
          <div className="text-xs text-muted">
            {Math.floor(item.cachedQtyBase / Math.max(1, item.unitsPerPack || 1))} {item.packUnitLabel}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-muted font-bold">{t("Selling / MRP", "बिक्री / MRP")}</div>
          <div className="text-xl font-bold tabular-nums mt-0.5">
            {item.pricing?.sellingPricePaise !== null && item.pricing?.sellingPricePaise !== undefined
              ? formatINRPaise(item.pricing.sellingPricePaise)
              : t("Ask store", "पूछें")}
          </div>
          <div className="text-xs text-muted">MRP {formatINRPaise(item.pricing?.mrpPaise)}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-muted font-bold">{t("Price Group", "मूल्य वर्ग")}</div>
          <div className="text-base font-bold capitalize mt-1">{item.priceGroup}</div>
          <div className="text-xs text-muted">{item.pricing?.priceSource?.replaceAll("_", " ")}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-muted font-bold">{t("Prescription / Public", "पर्चा / पब्लिक")}</div>
          <div className="flex flex-wrap gap-1 mt-1.5">
            <RxBadge schedule={item.schedule} nrx={item.nrx} rxVerified={item.rxVerified} />
            <Badge tone={item.published ? "blue" : "neutral"}>
              {item.published ? t("Published", "पब्लिक") : t("Hidden", "छिपा हुआ")}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Batches */}
      <section>
        <h2 className="text-lg font-bold mb-2.5">
          {t("Batches (FEFO order)", "बैच सूची (पहले एक्सपायर पहले)")}
        </h2>
        <div className="space-y-2.5">
          {batches.length === 0 ? (
            <Card className="p-4 text-sm text-muted">
              {t("No batches yet. Record an Opening Count or Purchase.", "अभी कोई बैच नहीं है। ओपनिंग गिनती या खरीद दर्ज करें।")}
            </Card>
          ) : (
            batches.map((b) => {
              const fefoRank = eligibleBatchOrder.indexOf(b.id);
              return (
                <Card key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink text-sm">
                        {b.batchNumber || b.batchKey}
                      </span>
                      <Badge
                        tone={
                          b.status === "active" && !b.isExpired
                            ? "mint"
                            : b.status === "review"
                              ? "amber"
                              : "red"
                        }
                      >
                        {b.isExpired ? t("Expired", "एक्सपायर") : b.status}
                      </Badge>
                      {fefoRank === 0 && (
                        <Badge tone="blue">{t("Sell first (FEFO)", "पहले बेचें")}</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted tabular-nums">
                      {t("Expiry", "एक्सपायरी")}: {expiryLabel(b.expiryMonth, b.expiryYear, b.expiryNotApplicable)} ·{" "}
                      MRP {formatINRPaise(b.mrpPaise)} ·{" "}
                      {t("Sell", "बिक्री")} {formatINRPaise(b.pricing?.sellingPricePaise)}
                      {isOwner && b.purchaseCostPaise !== null && (
                        <> · {t("Cost", "लागत")} {formatINRPaise(b.purchaseCostPaise)}</>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <div className="font-bold text-ink">
                        {b.qtyBase} {item.baseUnit}
                      </div>
                      <div className="text-xs text-muted">
                        {Math.floor(b.qtyBase / Math.max(1, item.unitsPerPack || 1))} {item.packUnitLabel}
                      </div>
                    </div>
                    {(isPharmacist || isOwner) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setBatchEdit({
                            id: b.id,
                            status: b.status,
                            batchNumber: b.batchNumber || "",
                            expiryMonth: b.expiryMonth ?? "",
                            expiryYear: b.expiryYear ?? "",
                            expiryNotApplicable: Boolean(b.expiryNotApplicable),
                            mrpRupees: paiseToInput(b.mrpPaise),
                            sellingRupees: paiseToInput(b.sellingPricePaise),
                          })
                        }
                      >
                        {t("Manage", "प्रबंधन")}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </section>

      {/* Append-only Movement Ledger */}
      <section>
        <h2 className="text-lg font-bold mb-2.5">
          {t("Movement Ledger (append-only)", "स्टॉक मूवमेंट इतिहास")}
        </h2>
        <Card className="divide-y divide-line">
          {movements.length === 0 ? (
            <div className="p-4 text-sm text-muted">{t("No movements recorded.", "कोई मूवमेंट दर्ज नहीं है।")}</div>
          ) : (
            movements.map((m) => (
              <div key={m.id} className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-sm">
                  <div className="font-bold text-ink flex flex-wrap items-center gap-2">
                    <span>{m.type.replaceAll("_", " ")}</span>
                    <Badge tone={m.qtyDeltaBase > 0 ? "mint" : "red"} className="tabular-nums">
                      {m.qtyDeltaBase > 0 ? "+" : ""}
                      {m.qtyDeltaBase} {item.baseUnit}
                    </Badge>
                    {m.isReversed && <Badge tone="neutral">{t("Reversed", "रिवर्स किया गया")}</Badge>}
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {t("Batch", "बैच")} {m.batchLabel} · {m.actorName} · {formatDateTimeIST(m.createdAt)} · {m.reason}
                  </div>
                </div>
                {!m.isReversed && m.type !== "reversal" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setReverseTarget(m)}
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t("Reverse", "रिवर्स")}
                  </Button>
                )}
              </div>
            ))
          )}
        </Card>
      </section>

      {/* Pharmacist Rx verification modal */}
      <Modal
        open={rxOpen}
        onClose={() => setRxOpen(false)}
        title={t("Pharmacist Prescription Review", "फार्मासिस्ट पर्चा सत्यापन")}
      >
        <div className="space-y-4">
          <Field label={t("Schedule", "शेड्यूल")}>
            <select
              className={inputClass}
              value={rxForm.schedule}
              onChange={(e) => setRxForm((f) => ({ ...f, schedule: e.target.value }))}
            >
              <option value="">{t("None (not verified as OTC)", "कोई नहीं (OTC न मानें)")}</option>
              <option value="H">Schedule H (Rx)</option>
              <option value="H1">Schedule H1</option>
            </select>
          </Field>
          <label className="flex items-center gap-2.5 text-sm font-bold">
            <input
              type="checkbox"
              className="w-5 h-5 accent-brand-red"
              checked={rxForm.nrx}
              onChange={(e) => setRxForm((f) => ({ ...f, nrx: e.target.checked }))}
            />
            <span>{t("NRx controlled marking (can combine with H1)", "NRx चिह्न (H1 के साथ भी लागू हो सकता है)")}</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm font-bold">
            <input
              type="checkbox"
              className="w-5 h-5 accent-mint-ink"
              checked={rxForm.published}
              onChange={(e) => setRxForm((f) => ({ ...f, published: e.target.checked }))}
            />
            <span>{t("Publish on public Bloom website", "पब्लिक वेबसाइट पर दिखाएँ")}</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRxOpen(false)}>
              {t("Cancel", "रद्द करें")}
            </Button>
            <Button
              variant="mint"
              loading={rxMutation.isPending}
              onClick={() =>
                rxMutation.mutate({
                  schedule: rxForm.schedule,
                  nrx: rxForm.nrx,
                  verified: true,
                  published: rxForm.published,
                })
              }
            >
              {t("Confirm Verification", "सत्यापन सेव करें")}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Batch management modal */}
      <Modal
        open={Boolean(batchEdit)}
        onClose={() => setBatchEdit(null)}
        title={t("Manage Batch Lot", "बैच प्रबंधन")}
      >
        {batchEdit && (
          <div className="space-y-3.5">
            <Field label={t("Batch Number", "बैच संख्या")}>
              <input
                className={inputClass}
                value={batchEdit.batchNumber}
                onChange={(e) => setBatchEdit((b) => ({ ...b, batchNumber: e.target.value }))}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Expiry Month (1-12)", "एक्सपायरी माह")}>
                <input
                  type="number"
                  min="1"
                  max="12"
                  disabled={batchEdit.expiryNotApplicable}
                  className={inputClass}
                  value={batchEdit.expiryMonth}
                  onChange={(e) => setBatchEdit((b) => ({ ...b, expiryMonth: e.target.value }))}
                />
              </Field>
              <Field label={t("Expiry Year (YYYY)", "एक्सपायरी वर्ष")}>
                <input
                  type="number"
                  min="2000"
                  max="2100"
                  disabled={batchEdit.expiryNotApplicable}
                  className={inputClass}
                  value={batchEdit.expiryYear}
                  onChange={(e) => setBatchEdit((b) => ({ ...b, expiryYear: e.target.value }))}
                />
              </Field>
            </div>
            <Field label={t("Status", "स्थिति")}>
              <select
                className={inputClass}
                value={batchEdit.status}
                onChange={(e) => setBatchEdit((b) => ({ ...b, status: e.target.value }))}
              >
                <option value="active">{t("Active (sellable)", "सक्रिय (बिक्री योग्य)")}</option>
                <option value="review">{t("Review (hold)", "रिव्यू (होल्ड)")}</option>
                <option value="quarantined">{t("Quarantined (blocked)", "क्वारंटीन (बंद)")}</option>
                <option value="expired">{t("Expired (blocked)", "एक्सपायर (बंद)")}</option>
              </select>
            </Field>
            {isOwner && (
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("Batch MRP (₹)", "बैच MRP (₹)")}>
                  <input
                    className={inputClass}
                    inputMode="decimal"
                    value={batchEdit.mrpRupees}
                    onChange={(e) => setBatchEdit((b) => ({ ...b, mrpRupees: e.target.value }))}
                  />
                </Field>
                <Field label={t("Selling override (₹)", "मैन्युअल कीमत (₹)")}>
                  <input
                    className={inputClass}
                    inputMode="decimal"
                    value={batchEdit.sellingRupees}
                    onChange={(e) => setBatchEdit((b) => ({ ...b, sellingRupees: e.target.value }))}
                  />
                </Field>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setBatchEdit(null)}>
                {t("Cancel", "रद्द करें")}
              </Button>
              <Button
                variant="coral"
                loading={batchMutation.isPending}
                onClick={() =>
                  batchMutation.mutate({
                    batchId: batchEdit.id,
                    body: {
                      status: batchEdit.status,
                      batchNumber: batchEdit.batchNumber,
                      expiryNotApplicable: batchEdit.expiryNotApplicable,
                      expiryMonth: batchEdit.expiryNotApplicable || !batchEdit.expiryMonth ? null : Number(batchEdit.expiryMonth),
                      expiryYear: batchEdit.expiryNotApplicable || !batchEdit.expiryYear ? null : Number(batchEdit.expiryYear),
                      ...(isOwner
                        ? {
                            mrpPaise: batchEdit.mrpRupees ? rupeesToPaise(batchEdit.mrpRupees) : null,
                            sellingPricePaise: batchEdit.sellingRupees ? rupeesToPaise(batchEdit.sellingRupees) : null,
                          }
                        : {}),
                    },
                  })
                }
              >
                {t("Save Batch", "सेव करें")}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reverse movement modal */}
      <Modal
        open={Boolean(reverseTarget)}
        onClose={() => setReverseTarget(null)}
        title={t("Reverse Stock Movement", "स्टॉक एंट्री रिवर्स करें")}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            {t(
              "Posted history is never deleted. This creates a linked reversing movement in the ledger.",
              "पुरानी एंट्री कभी नहीं हटती। इसकी जगह एक जुड़ी हुई रिवर्सल एंट्री बनती है।",
            )}
          </p>
          <Field label={t("Reason", "कारण")} required>
            <input
              className={inputClass}
              value={reverseReason}
              onChange={(e) => setReverseReason(e.target.value)}
              placeholder={t("Entered wrong quantity", "गलत मात्रा दर्ज हो गई थी")}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReverseTarget(null)}>
              {t("Cancel", "रद्द करें")}
            </Button>
            <Button
              variant="danger"
              loading={reverseMutation.isPending}
              disabled={reverseReason.trim().length < 3}
              onClick={() =>
                reverseMutation.mutate({
                  movementId: reverseTarget.id,
                  reason: reverseReason.trim(),
                })
              }
            >
              {t("Confirm Reversal", "रिवर्सल कन्फ़र्म करें")}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
