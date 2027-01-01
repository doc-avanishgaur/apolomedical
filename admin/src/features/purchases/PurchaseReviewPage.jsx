import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { apiRequest, apiUrl, createIdempotencyKey } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { formatINRPaise, paiseToInput, rupeesToPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ConfirmReceipt,
  ErrorBanner,
  Field,
  inputClass,
  LoadingState,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function PurchaseReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [draftState, setDraftState] = useState(null);
  const [showImageMobile, setShowImageMobile] = useState(false);
  const [mobileMode, setMobileMode] = useState("card"); // 'card' | 'all'
  const [activeIndex, setActiveIndex] = useState(0);
  const [showRawText, setShowRawText] = useState(false);
  const [notice, setNotice] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [confirmKey] = useState(() => createIdempotencyKey(`purchase-${id}`));

  const draftQuery = useQuery({
    queryKey: ["purchase", id],
    queryFn: () => apiRequest(`/api/v1/purchases/${id}`),
  });
  const itemsQuery = useQuery({
    queryKey: ["items-for-match"],
    queryFn: () => apiRequest("/api/v1/items?limit=100"),
  });

  useEffect(() => {
    if (draftQuery.data?.draft) {
      const d = draftQuery.data.draft;
      setDraftState({
        documentType: d.documentType,
        supplier: d.supplier || "",
        documentNumber: d.documentNumber || "",
        documentDate: d.documentDate || "",
        printedTotals: {
          lineCount: d.printedTotals?.lineCount ?? "",
          totalQty: d.printedTotals?.totalQty ?? "",
          totalAmountRupees: paiseToInput(d.printedTotals?.totalAmountPaise),
        },
        reviewNotes: d.reviewNotes || "",
        lines: (d.lines || []).map((l, idx) => ({
          ...l,
          lineIndex: idx,
          mrpRupees: paiseToInput(l.mrpPaise),
          tradeRateRupees: paiseToInput(l.tradeRatePaise),
          lineAmountRupees: paiseToInput(l.lineAmountPaise),
          matchedItemId: l.matchedItemId || "",
        })),
      });
    }
  }, [draftQuery.data]);

  function serializePayload() {
    return {
      documentType: draftState.documentType,
      supplier: draftState.supplier,
      documentNumber: draftState.documentNumber,
      documentDate: draftState.documentDate || null,
      reviewNotes: draftState.reviewNotes,
      printedTotals: {
        lineCount: draftState.printedTotals.lineCount === "" ? null : Number(draftState.printedTotals.lineCount),
        totalQty: draftState.printedTotals.totalQty === "" ? null : Number(draftState.printedTotals.totalQty),
        totalAmountPaise: rupeesToPaise(draftState.printedTotals.totalAmountRupees),
      },
      lines: draftState.lines.map((l, idx) => ({
        lineIndex: idx,
        description: l.description || "Unnamed line",
        matchedItemId: l.createNewItem ? null : l.matchedItemId || null,
        matchConfirmed: Boolean(l.matchConfirmed),
        createNewItem: Boolean(l.createNewItem),
        newItemSpec: l.newItemSpec,
        packSizeLabel: l.packSizeLabel || "",
        unitMode: l.unitMode || "pack",
        quantity: l.quantity === "" || l.quantity === null ? null : Number(l.quantity),
        unitsPerPack: Math.max(1, Number(l.unitsPerPack) || 1),
        batchNumber: l.batchNumber || "",
        expiryMonth: l.expiryMonth === "" || l.expiryMonth === null ? null : Number(l.expiryMonth),
        expiryYear: l.expiryYear === "" || l.expiryYear === null ? null : Number(l.expiryYear),
        expiryRaw: l.expiryRaw || "",
        expiryNotApplicable: Boolean(l.expiryNotApplicable),
        mrpPaise: rupeesToPaise(l.mrpRupees),
        supplierDiscountPercent:
          l.supplierDiscountPercent === "" || l.supplierDiscountPercent === null || l.supplierDiscountPercent === undefined
            ? null
            : Number(l.supplierDiscountPercent),
        tradeRatePaise: rupeesToPaise(l.tradeRateRupees),
        gstPercent:
          l.gstPercent === "" || l.gstPercent === null || l.gstPercent === undefined
            ? null
            : Number(l.gstPercent),
        lineAmountPaise: rupeesToPaise(l.lineAmountRupees),
        flags: l.flags || [],
        allowReviewLot: Boolean(l.allowReviewLot),
      })),
    };
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/v1/purchases/${id}`, {
        method: "PATCH",
        body: serializePayload(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase", id] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      setNotice(t("Draft saved.", "ड्राफ़्ट सेव हुआ।"));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      // Always persist the latest reviewed edits before confirming.
      await apiRequest(`/api/v1/purchases/${id}`, {
        method: "PATCH",
        body: serializePayload(),
      });
      return apiRequest(`/api/v1/purchases/${id}/confirm`, {
        method: "POST",
        body: { idempotencyKey: confirmKey },
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["purchase", id] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setNotice(
        res.status === "historical_recorded"
          ? t(
              "Recorded as historical purchase (zero stock movement added).",
              "ऐतिहासिक खरीद के रूप में दर्ज (स्टॉक दोबारा नहीं जुड़ा)।",
            )
          : res.alreadyPosted
            ? t("Already posted earlier (no duplicate stock added).", "यह बिल पहले ही दर्ज हो चुका है।")
            : t(`Posted ${res.movementsCreated} lines to live stock.`, `${res.movementsCreated} पंक्तियाँ स्टॉक में जुड़ गईं।`),
      );
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  if (draftQuery.isLoading || !draftState) return <LoadingState />;
  if (draftQuery.error) return <ErrorBanner error={draftQuery.error} onRetry={draftQuery.refetch} />;

  const original = draftQuery.data.draft;
  const isLocked = original.status === "posted" || original.status === "historical_recorded";
  const allItems = itemsQuery.data?.items || [];

  const extractedQty = draftState.lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
  const extractedAmtPaise = draftState.lines.reduce(
    (sum, l) => sum + (rupeesToPaise(l.lineAmountRupees) || 0),
    0,
  );

  function updateLine(index, patch) {
    setDraftState((prev) => ({
      ...prev,
      lines: prev.lines.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    }));
  }

  function addLine() {
    setDraftState((prev) => {
      const next = [
        ...prev.lines,
        {
          lineIndex: prev.lines.length,
          description: "",
          matchedItemId: "",
          matchConfirmed: false,
          createNewItem: false,
          unitMode: "pack",
          quantity: 1,
          unitsPerPack: 1,
          batchNumber: "",
          expiryMonth: "",
          expiryYear: "",
          expiryNotApplicable: false,
          mrpRupees: "",
          tradeRateRupees: "",
          lineAmountRupees: "",
          allowReviewLot: true,
          flags: [],
        },
      ];
      setActiveIndex(next.length - 1);
      return { ...prev, lines: next };
    });
  }

  function removeLine(index) {
    setDraftState((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));
    setActiveIndex((idx) => Math.max(0, Math.min(idx, draftState.lines.length - 2)));
  }

  function renderLineCard(line, idx) {
    return (
      <Card key={idx} className="p-4 space-y-3 border-l-4 border-l-coral">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">#{idx + 1}</Badge>
            {line.flags?.map((f) => (
              <Badge key={f} tone="amber">{f.replaceAll("_", " ")}</Badge>
            ))}
          </div>
          {!isLocked && (
            <button
              type="button"
              onClick={() => removeLine(idx)}
              className="w-9 h-9 rounded-full hover:bg-[#ffe9e6] grid place-items-center text-brand-red cursor-pointer"
              aria-label={t("Remove row", "पंक्ति हटाएँ")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <Field label={t("Bill Description", "बिल का विवरण")}>
          <input
            disabled={isLocked}
            className={inputClass}
            value={line.description}
            onChange={(e) => updateLine(idx, { description: e.target.value })}
          />
        </Field>

        <div className="space-y-2 rounded-xl bg-paper p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink">{t("Match to Inventory Item", "स्टॉक की दवा से मिलान")}</span>
            <label className="text-xs font-bold flex items-center gap-1.5">
              <input
                type="checkbox"
                disabled={isLocked}
                checked={Boolean(line.createNewItem)}
                onChange={(e) =>
                  updateLine(idx, {
                    createNewItem: e.target.checked,
                    newItemSpec: line.newItemSpec || {
                      code: `NEW-${Date.now().toString().slice(-5)}`,
                      name: line.description,
                      category: "tablets",
                      baseUnit: "unit",
                      packUnitLabel: "pack",
                      unitsPerPack: 1,
                    },
                  })
                }
              />
              {t("Create new item", "नई दवा बनाएँ")}
            </label>
          </div>

          {!line.createNewItem ? (
            <select
              disabled={isLocked}
              className={inputClass}
              value={line.matchedItemId || ""}
              onChange={(e) => updateLine(idx, { matchedItemId: e.target.value })}
            >
              <option value="">{t("— Select matching item —", "— दवा चुनें —")}</option>
              {allItems.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.code} — {it.name} ({it.packSizeLabel})
                </option>
              ))}
            </select>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <input
                disabled={isLocked}
                className={inputClass}
                placeholder="Code (e.g. AMOX-500)"
                value={line.newItemSpec?.code || ""}
                onChange={(e) =>
                  updateLine(idx, {
                    newItemSpec: { ...line.newItemSpec, code: e.target.value },
                  })
                }
              />
              <input
                disabled={isLocked}
                className={inputClass}
                placeholder="Item Name"
                value={line.newItemSpec?.name || ""}
                onChange={(e) =>
                  updateLine(idx, {
                    newItemSpec: { ...line.newItemSpec, name: e.target.value },
                  })
                }
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-bold text-ink pt-1">
            <input
              type="checkbox"
              disabled={isLocked}
              className="w-4 h-4 accent-mint-ink"
              checked={Boolean(line.matchConfirmed)}
              onChange={(e) => updateLine(idx, { matchConfirmed: e.target.checked })}
            />
            <span>{t("I confirm this item match & pack unit", "मैं इस दवा व पैक की पुष्टि करता/करती हूँ")}</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <Field label={t("Qty", "मात्रा")}>
            <input
              type="number"
              min="1"
              disabled={isLocked}
              className={inputClass}
              value={line.quantity ?? ""}
              onChange={(e) => updateLine(idx, { quantity: e.target.value })}
            />
          </Field>
          <Field label={t("Unit mode", "इकाई")}>
            <select
              disabled={isLocked}
              className={inputClass}
              value={line.unitMode || "pack"}
              onChange={(e) => updateLine(idx, { unitMode: e.target.value })}
            >
              <option value="pack">{t("Pack / Strip", "पैक / पत्ता")}</option>
              <option value="base">{t("Base unit", "बेस यूनिट")}</option>
            </select>
          </Field>
          <Field label={t("Batch No.", "बैच संख्या")}>
            <input
              disabled={isLocked}
              className={inputClass}
              placeholder={t("Missing -> review", "खाली = रिव्यू")}
              value={line.batchNumber || ""}
              onChange={(e) => updateLine(idx, { batchNumber: e.target.value })}
            />
          </Field>
          <Field label={t("Exp MM", "माह")}>
            <input
              type="number"
              min="1"
              max="12"
              disabled={isLocked}
              className={inputClass}
              value={line.expiryMonth ?? ""}
              onChange={(e) => updateLine(idx, { expiryMonth: e.target.value })}
            />
          </Field>
          <Field label={t("Exp YYYY", "वर्ष")}>
            <input
              type="number"
              min="2000"
              max="2100"
              disabled={isLocked}
              className={inputClass}
              value={line.expiryYear ?? ""}
              onChange={(e) => updateLine(idx, { expiryYear: e.target.value })}
            />
          </Field>
          <Field label={t("MRP (₹)", "MRP (₹)")}>
            <input
              disabled={isLocked}
              inputMode="decimal"
              className={inputClass}
              value={line.mrpRupees}
              onChange={(e) => updateLine(idx, { mrpRupees: e.target.value })}
            />
          </Field>
          <Field label={t("Trade Rate (₹)", "ट्रेड रेट (निजी)")}>
            <input
              disabled={isLocked}
              inputMode="decimal"
              className={inputClass}
              value={line.tradeRateRupees}
              onChange={(e) => updateLine(idx, { tradeRateRupees: e.target.value })}
            />
          </Field>
          <Field label={t("Sup. Disc %", "सप्लायर छूट %")}>
            <input
              disabled={isLocked}
              inputMode="decimal"
              className={inputClass}
              value={line.supplierDiscountPercent ?? ""}
              onChange={(e) => updateLine(idx, { supplierDiscountPercent: e.target.value })}
            />
          </Field>
          <Field label={t("Line Amt (₹)", "राशि (₹)")}>
            <input
              disabled={isLocked}
              inputMode="decimal"
              className={inputClass}
              value={line.lineAmountRupees}
              onChange={(e) => updateLine(idx, { lineAmountRupees: e.target.value })}
            />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            disabled={isLocked}
            className="w-4 h-4 accent-brand-red"
            checked={Boolean(line.allowReviewLot)}
            onChange={(e) => updateLine(idx, { allowReviewLot: e.target.checked })}
          />
          <span>
            {t(
              "Hold missing batch/expiry lot in Review (cannot be sold until pharmacist verifies).",
              "बैच/एक्सपायरी न होने पर लॉट को रिव्यू में रोकें (बिक्री बंद रहेगी)।",
            )}
          </span>
        </label>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button size="sm" variant="ghost" onClick={() => navigate("/purchases")}>
          <ArrowLeft className="w-4 h-4" />
          {t("All Purchases", "सभी बिल")}
        </Button>
        {original.imageFilename && (
          <Button
            size="sm"
            variant="outline"
            className="lg:hidden"
            onClick={() => setShowImageMobile((v) => !v)}
          >
            {showImageMobile ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showImageMobile ? t("Hide Photo", "फ़ोटो छिपाएँ") : t("Show Photo", "फ़ोटो देखें")}
          </Button>
        )}
      </div>

      <PageHeader
        title={`${t("Bill Review", "बिल समीक्षा")} ${draftState.documentNumber || ""}`}
        subtitle={`${original.status.replaceAll("_", " ")} · OCR: ${original.ocrProvider || "manual"}`}
        actions={
          !isLocked && (
            <>
              <Button variant="outline" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                <Save className="w-4 h-4" />
                {t("Save Draft", "ड्राफ़्ट सेव")}
              </Button>
              <Button variant="mint" loading={confirmMutation.isPending} onClick={() => confirmMutation.mutate()}>
                <CheckCircle2 className="w-4 h-4" />
                {t("Confirm & Post", "कन्फ़र्म करें")}
              </Button>
            </>
          )
        }
      />

      {notice && <ConfirmReceipt title={notice} onDismiss={() => setNotice(null)} />}
      <ErrorBanner error={errMsg} />

      {original.ocrFailed && (
        <div className="rounded-2xl bg-[#fff4df] border border-[#ebd09c] p-3.5 text-sm text-[#7e4a0c] flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>
            {t(
              "OCR could not read this image reliably. Use the photo side-by-side and enter rows manually.",
              "OCR फ़ोटो नहीं पढ़ सका। फ़ोटो देखकर पंक्तियाँ मैन्युअल भरें।",
            )}{" "}
            ({original.ocrError})
          </span>
        </div>
      )}

      {original.isHistorical && (
        <div className="rounded-2xl bg-[#eaf3ff] border border-[#b9d6f8] p-3.5 text-sm font-bold text-[#1e5394]">
          {t(
            "Dated on/before closing count — confirming marks this bill as historical with ZERO new stock movement.",
            "क्लोज़िंग काउंट तारीख़ या उससे पहले का बिल — कन्फ़र्म करने पर नया स्टॉक नहीं जुड़ेगा।",
          )}
        </div>
      )}

      {/* Discrepancies vs Printed Totals */}
      {original.discrepancies?.length > 0 && (
        <div className="rounded-2xl bg-[#fff0ee] border border-[#f2c4be] p-3.5 text-xs text-[#8c231c] space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            {t("Printed total discrepancies (nothing changed silently):", "प्रिंटेड टोटल से अंतर:")}
          </div>
          {original.discrepancies.map((d, i) => (
            <div key={i}>• {d}</div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Desktop side-by-side image panel / Mobile toggled */}
        {original.imageFilename && (
          <Card
            className={`lg:col-span-5 lg:sticky lg:top-4 p-3 space-y-2 ${
              showImageMobile ? "block" : "hidden lg:block"
            }`}
          >
            <img
              src={apiUrl(`/api/v1/purchases/${id}/image`)}
              alt={t("Uploaded purchase document", "अपलोड किया गया बिल")}
              className="w-full rounded-xl object-contain max-h-[70dvh] bg-paper"
            />
            {original.ocrRawText && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowRawText((v) => !v)}
                  className="text-xs font-bold text-brand-red underline cursor-pointer"
                >
                  {showRawText ? t("Hide raw OCR text", "OCR टेक्स्ट छिपाएँ") : t("Show raw OCR text", "OCR टेक्स्ट देखें")}
                </button>
                {showRawText && (
                  <pre className="mt-2 p-2.5 rounded-xl bg-paper text-[11px] overflow-auto max-h-48 whitespace-pre-wrap">
                    {original.ocrRawText}
                  </pre>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Header metadata + editable lines */}
        <div className={`space-y-4 ${original.imageFilename ? "lg:col-span-7" : "lg:col-span-12"}`}>
          <Card className="p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label={t("Supplier", "सप्लायर")}>
                <input
                  disabled={isLocked}
                  className={inputClass}
                  value={draftState.supplier}
                  onChange={(e) => setDraftState((s) => ({ ...s, supplier: e.target.value }))}
                />
              </Field>
              <Field label={t("Document No.", "बिल नंबर")}>
                <input
                  disabled={isLocked}
                  className={inputClass}
                  value={draftState.documentNumber}
                  onChange={(e) => setDraftState((s) => ({ ...s, documentNumber: e.target.value }))}
                />
              </Field>
              <Field label={t("Document Date", "बिल तारीख़")}>
                <input
                  type="date"
                  disabled={isLocked}
                  className={inputClass}
                  value={draftState.documentDate}
                  onChange={(e) => setDraftState((s) => ({ ...s, documentDate: e.target.value }))}
                />
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-line text-xs">
              <div>
                <div className="text-muted font-bold">{t("Lines", "पंक्तियाँ")}</div>
                <div className="font-bold text-sm tabular-nums">
                  {draftState.lines.length} / {draftState.printedTotals.lineCount || "—"}
                </div>
              </div>
              <div>
                <div className="text-muted font-bold">{t("Total Qty", "कुल मात्रा")}</div>
                <div className="font-bold text-sm tabular-nums">
                  {extractedQty} / {draftState.printedTotals.totalQty || "—"}
                </div>
              </div>
              <div>
                <div className="text-muted font-bold">{t("Total Amt", "कुल राशि")}</div>
                <div className="font-bold text-sm tabular-nums">
                  {formatINRPaise(extractedAmtPaise)} / {draftState.printedTotals.totalAmountRupees ? `₹${draftState.printedTotals.totalAmountRupees}` : "—"}
                </div>
              </div>
            </div>
          </Card>

          {/* Mobile Previous / Next / Review all toggle */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <div className="flex gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={activeIndex <= 0 || mobileMode === "all"}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="w-4 h-4" />
                {t("Prev", "पिछला")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={activeIndex >= draftState.lines.length - 1 || mobileMode === "all"}
                onClick={() => setActiveIndex((i) => Math.min(draftState.lines.length - 1, i + 1))}
              >
                {t("Next", "अगला")}
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setMobileMode((m) => (m === "card" ? "all" : "card"))}
            >
              {mobileMode === "card" ? t("Review all", "सभी देखें") : t("One card", "एक कार्ड")}
            </Button>
          </div>

          <div className="space-y-3">
            {draftState.lines.length === 0 ? (
              <Card className="p-4 text-sm text-muted">
                {t("No lines yet. Add a row manually below.", "अभी कोई पंक्ति नहीं है। नीचे से पंक्ति जोड़ें।")}
              </Card>
            ) : (
              <>
                <div className="lg:hidden space-y-3">
                  {mobileMode === "card"
                    ? renderLineCard(draftState.lines[activeIndex] || draftState.lines[0], activeIndex)
                    : draftState.lines.map((line, idx) => renderLineCard(line, idx))}
                </div>
                <div className="hidden lg:block space-y-3">
                  {draftState.lines.map((line, idx) => renderLineCard(line, idx))}
                </div>
              </>
            )}

            {!isLocked && (
              <Button variant="outline" onClick={addLine} className="w-full">
                <Plus className="w-4 h-4" />
                {t("Add Medicine Line", "नई पंक्ति जोड़ें")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
