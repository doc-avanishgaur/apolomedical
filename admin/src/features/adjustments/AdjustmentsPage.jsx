import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { expiryLabel } from "../../shared/utils/format.js";
import {
  Button,
  Card,
  ConfirmReceipt,
  ErrorBanner,
  Field,
  inputClass,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function AdjustmentsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    itemId: "",
    batchId: "",
    type: "damage",
    quantity: "1",
    unitMode: "base",
    reason: "",
  });
  const [notice, setNotice] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const itemsQuery = useQuery({
    queryKey: ["items-for-adj"],
    queryFn: () => apiRequest("/api/v1/items?limit=100"),
  });

  const detailQuery = useQuery({
    queryKey: ["adj-item-detail", form.itemId],
    queryFn: () => apiRequest(`/api/v1/items/${form.itemId}`),
    enabled: Boolean(form.itemId),
  });

  const adjMutation = useMutation({
    mutationFn: (body) =>
      apiRequest("/api/v1/adjustments", { method: "POST", body }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["adj-item-detail", form.itemId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setNotice(
        `${t("Adjustment recorded", "सुधार दर्ज हुआ")}: ${res.batch.qtyBase} ${res.item.baseUnit} remaining.`,
      );
      setForm((f) => ({ ...f, quantity: "1", reason: "" }));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const batches = detailQuery.data?.batches || [];

  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader
        title={t("Stock Adjustments", "स्टॉक सुधार")}
        subtitle={t(
          "Record returns, damaged stock, expiry removals or count corrections in the append-only ledger.",
          "वापसी, खराब स्टॉक, एक्सपायरी हटाना या गिनती सुधार दर्ज करें।",
        )}
      />

      {notice && <ConfirmReceipt title={notice} onDismiss={() => setNotice("")} />}
      <ErrorBanner error={errMsg} />

      <Card className="p-5 space-y-4">
        <Field label={t("Adjustment Type", "प्रकार")} required>
          <select
            className={inputClass}
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
          >
            <option value="return_in">{t("Customer Return (+ stock)", "ग्राहक वापसी (+ स्टॉक)")}</option>
            <option value="damage">{t("Damaged Stock (- stock)", "खराब स्टॉक (- स्टॉक)")}</option>
            <option value="expiry_removal">{t("Expiry Removal (- stock)", "एक्सपायर हटाना (- स्टॉक)")}</option>
            <option value="adjustment_in">{t("Count Correction (+ stock)", "गिनती सुधार (+ स्टॉक)")}</option>
            <option value="adjustment_out">{t("Count Correction (- stock)", "गिनती सुधार (- स्टॉक)")}</option>
          </select>
        </Field>

        <Field label={t("Item", "दवा चुनें")} required>
          <select
            className={inputClass}
            value={form.itemId}
            onChange={(e) => setForm((f) => ({ ...f, itemId: e.target.value, batchId: "" }))}
          >
            <option value="">{t("— Select item —", "— दवा चुनें —")}</option>
            {(itemsQuery.data?.items || []).map((it) => (
              <option key={it.id} value={it.id}>
                {it.code} — {it.name} ({it.cachedQtyBase} {it.baseUnit})
              </option>
            ))}
          </select>
        </Field>

        <Field label={t("Batch", "बैच चुनें")} required>
          <select
            className={inputClass}
            value={form.batchId}
            onChange={(e) => setForm((f) => ({ ...f, batchId: e.target.value }))}
          >
            <option value="">{t("— Select batch —", "— बैच चुनें —")}</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchNumber || b.batchKey} · Exp {expiryLabel(b.expiryMonth, b.expiryYear, b.expiryNotApplicable)} · {b.qtyBase} base · {b.status}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t("Quantity", "मात्रा")} required>
            <input
              type="number"
              min="1"
              className={inputClass}
              value={form.quantity}
              onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
            />
          </Field>
          <Field label={t("Unit", "इकाई")}>
            <select
              className={inputClass}
              value={form.unitMode}
              onChange={(e) => setForm((f) => ({ ...f, unitMode: e.target.value }))}
            >
              <option value="base">{t("Base unit", "बेस यूनिट")}</option>
              <option value="pack">{t("Pack / Strip", "पैक / पत्ता")}</option>
            </select>
          </Field>
        </div>

        <Field label={t("Reason (required)", "कारण (ज़रूरी)")} required>
          <input
            className={inputClass}
            value={form.reason}
            onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            placeholder={t("e.g. Blister damaged during handling", "उदाहरण: पैक फट गया")}
          />
        </Field>

        <Button
          variant="coral"
          size="lg"
          loading={adjMutation.isPending}
          disabled={!form.itemId || !form.batchId || form.reason.trim().length < 3}
          onClick={() =>
            adjMutation.mutate({
              itemId: form.itemId,
              batchId: form.batchId,
              type: form.type,
              quantity: Math.max(1, Number(form.quantity) || 1),
              unitMode: form.unitMode,
              reason: form.reason.trim(),
            })
          }
        >
          <SlidersHorizontal className="w-4 h-4" />
          {t("Record Adjustment", "सुधार दर्ज करें")}
        </Button>
      </Card>
    </div>
  );
}
