import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Download, FileSpreadsheet, Upload } from "lucide-react";
import { apiRequest, apiUrl } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { formatDDMMYYYY, getIstDateString, rupeesToPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ConfirmReceipt,
  ErrorBanner,
  Field,
  inputClass,
  PageHeader,
} from "../../shared/components/UI.jsx";

export function OpeningCountPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [closingCountDate, setClosingCountDate] = useState(getIstDateString());
  const [tab, setTab] = useState("manual");
  const [errMsg, setErrMsg] = useState("");
  const [receipt, setReceipt] = useState(null);

  // Manual entry
  const [manual, setManual] = useState({
    itemId: "",
    batchNumber: "",
    expiryMonth: "",
    expiryYear: "",
    mrpRupees: "",
    quantity: "",
    unitMode: "pack",
  });

  // Spreadsheet import state
  const [selectedFile, setSelectedFile] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [sheetName, setSheetName] = useState("");
  const [mapping, setMapping] = useState({});
  const [preview, setPreview] = useState(null);

  const itemsQuery = useQuery({
    queryKey: ["items-for-opening"],
    queryFn: () => apiRequest("/api/v1/items?limit=100"),
  });
  const historyQuery = useQuery({
    queryKey: ["opening-history"],
    queryFn: () => apiRequest("/api/v1/opening/history"),
  });

  const manualMutation = useMutation({
    mutationFn: (body) =>
      apiRequest("/api/v1/opening/manual", { method: "POST", body }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setReceipt({
        title:
          data.status === "skipped_unknown"
            ? t("Blank quantity left as unknown (skipped)", "खाली मात्रा अज्ञात मानी गई")
            : data.status === "recorded_for_review"
              ? t("Opening saved to review lot", "ओपनिंग गिनती रिव्यू लॉट में सेव हुई")
              : t("Opening balance recorded", "ओपनिंग बैलेंस दर्ज हुआ"),
      });
      setManual((m) => ({ ...m, batchNumber: "", quantity: "", expiryMonth: "", expiryYear: "", mrpRupees: "" }));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const inspectMutation = useMutation({
    mutationFn: async (file) => {
      const fd = new FormData();
      fd.append("file", file);
      return apiRequest("/api/v1/opening/inspect", { method: "POST", body: fd, isFormData: true });
    },
    onSuccess: (data) => {
      setInspection(data);
      setSheetName(data.preferredSheetName || "");
      setMapping(data.suggestedMapping || {});
      setPreview(null);
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const previewMutation = useMutation({
    mutationFn: async () => {
      const sheetMeta = inspection.sheets.find((s) => s.name === sheetName);
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("sheetName", sheetName);
      fd.append("headerRowIndex", String(sheetMeta?.headerRowIndex || 1));
      fd.append("columnMapping", JSON.stringify(mapping));
      return apiRequest("/api/v1/opening/preview", { method: "POST", body: fd, isFormData: true });
    },
    onSuccess: (data) => {
      setPreview(data);
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const commitMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/v1/opening/commit", {
        method: "POST",
        body: {
          closingCountDate,
          sourceType: selectedFile?.name?.toLowerCase().endsWith(".csv") ? "csv" : "xlsx",
          filename: selectedFile?.name || "",
          fileHashSha256: inspection?.fileHashSha256 || null,
          sheetName,
          columnMapping: mapping,
          rows: preview.rows,
        },
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["opening-history"] });
      setReceipt({
        title: t("Opening import completed", "ओपनिंग इम्पोर्ट पूरा हुआ"),
        details: [
          { label: t("Imported", "इम्पोर्ट हुई"), value: res.importedCount },
          { label: t("Unknown/skipped", "अज्ञात/छोड़ी"), value: res.skippedCount },
          { label: t("Errors", "त्रुटियाँ"), value: res.errors?.length || 0 },
        ],
      });
      setPreview(null);
      setInspection(null);
      setSelectedFile(null);
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const items = itemsQuery.data?.items || [];
  const selectedSheetObj = inspection?.sheets?.find((s) => s.name === sheetName);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Opening Stock Count", "ओपनिंग स्टॉक गिनती")}
        subtitle={t(
          "Purchases dated on or before the closing count date are recorded as historical only (no new stock movement).",
          "क्लोज़िंग काउंट तारीख़ या उससे पहले की खरीद ऐतिहासिक मानी जाती है (स्टॉक दोबारा नहीं जुड़ता)।",
        )}
        actions={
          <div className="flex gap-2">
            <a
              href={apiUrl("/api/v1/opening/template?format=xlsx")}
              className="inline-flex items-center gap-2 min-h-10 px-4 rounded-full border border-[#301e3436] bg-white text-xs font-bold hover:bg-paper"
            >
              <Download className="w-4 h-4" /> XLSX
            </a>
            <a
              href={apiUrl("/api/v1/opening/template?format=csv")}
              className="inline-flex items-center gap-2 min-h-10 px-4 rounded-full border border-[#301e3436] bg-white text-xs font-bold hover:bg-paper"
            >
              <Download className="w-4 h-4" /> CSV
            </a>
          </div>
        }
      />

      {receipt && <ConfirmReceipt title={receipt.title} details={receipt.details} onDismiss={() => setReceipt(null)} />}
      <ErrorBanner error={errMsg} />

      <Card className="p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <Field label={t("Closing count date", "क्लोज़िंग काउंट तारीख़")} htmlFor="closing-date" required>
          <input
            id="closing-date"
            type="date"
            value={closingCountDate}
            onChange={(e) => setClosingCountDate(e.target.value)}
            className={`${inputClass} sm:w-52`}
          />
        </Field>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === "manual" ? "primary" : "outline"}
            onClick={() => setTab("manual")}
          >
            {t("Manual Entry", "मैन्युअल एंट्री")}
          </Button>
          <Button
            size="sm"
            variant={tab === "import" ? "primary" : "outline"}
            onClick={() => setTab("import")}
          >
            <FileSpreadsheet className="w-4 h-4" />
            {t("CSV / XLSX Import", "CSV / XLSX इम्पोर्ट")}
          </Button>
        </div>
      </Card>

      {tab === "manual" ? (
        <Card className="p-5 space-y-4">
          <p className="text-xs text-muted">
            {t(
              "Leave quantity blank if not counted (unknown). Enter 0 if counted and out of stock. Duplicate opening entries for the same item & batch are blocked.",
              "गिनती नहीं हुई तो मात्रा खाली छोड़ें (अज्ञात)। खत्म होने पर 0 लिखें। एक ही दवा व बैच की दोबारा ओपनिंग रोकी जाती है।",
            )}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label={t("Medicine item", "दवा चुनें")} required>
              <select
                className={inputClass}
                value={manual.itemId}
                onChange={(e) => setManual((m) => ({ ...m, itemId: e.target.value }))}
              >
                <option value="">{t("Select item...", "दवा चुनें...")}</option>
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.code} — {it.name} ({it.packSizeLabel})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("Batch number", "बैच संख्या")}>
              <input
                className={inputClass}
                value={manual.batchNumber}
                onChange={(e) => setManual((m) => ({ ...m, batchNumber: e.target.value }))}
                placeholder="B101"
              />
            </Field>
            <Field label={t("Counted quantity", "गिनी गई मात्रा")}>
              <input
                type="number"
                min="0"
                className={inputClass}
                value={manual.quantity}
                onChange={(e) => setManual((m) => ({ ...m, quantity: e.target.value }))}
                placeholder={t("Blank = unknown, 0 = out of stock", "खाली = अज्ञात, 0 = खत्म")}
              />
            </Field>
            <Field label={t("Unit", "इकाई")}>
              <select
                className={inputClass}
                value={manual.unitMode}
                onChange={(e) => setManual((m) => ({ ...m, unitMode: e.target.value }))}
              >
                <option value="pack">{t("Pack / Strip", "पैक / पत्ता")}</option>
                <option value="base">{t("Base unit (e.g. tablet)", "बेस यूनिट (जैसे गोली)")}</option>
              </select>
            </Field>
            <Field label={t("Expiry Month (1-12)", "एक्सपायरी माह")}>
              <input
                type="number"
                min="1"
                max="12"
                className={inputClass}
                value={manual.expiryMonth}
                onChange={(e) => setManual((m) => ({ ...m, expiryMonth: e.target.value }))}
              />
            </Field>
            <Field label={t("Expiry Year (YYYY)", "एक्सपायरी वर्ष")}>
              <input
                type="number"
                min="2000"
                max="2100"
                className={inputClass}
                value={manual.expiryYear}
                onChange={(e) => setManual((m) => ({ ...m, expiryYear: e.target.value }))}
              />
            </Field>
            <Field label={t("MRP (₹/pack)", "MRP (₹/पैक)")}>
              <input
                className={inputClass}
                inputMode="decimal"
                value={manual.mrpRupees}
                onChange={(e) => setManual((m) => ({ ...m, mrpRupees: e.target.value }))}
              />
            </Field>
          </div>
          <Button
            variant="coral"
            loading={manualMutation.isPending}
            disabled={!manual.itemId}
            onClick={() =>
              manualMutation.mutate({
                itemId: manual.itemId,
                closingCountDate,
                batchNumber: manual.batchNumber,
                expiryMonth: manual.expiryMonth ? Number(manual.expiryMonth) : null,
                expiryYear: manual.expiryYear ? Number(manual.expiryYear) : null,
                mrpPaise: manual.mrpRupees ? rupeesToPaise(manual.mrpRupees) : null,
                quantity: manual.quantity === "" ? null : Number(manual.quantity),
                unitMode: manual.unitMode,
              })
            }
          >
            {t("Save Opening Count", "ओपनिंग गिनती सेव करें")}
          </Button>
        </Card>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <label className="inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full bg-paper border border-dashed border-[#301e3450] text-sm font-bold cursor-pointer hover:bg-[#ffdfd4]">
              <Upload className="w-4 h-4" />
              <span>{selectedFile ? selectedFile.name : t("Choose CSV or XLSX", "CSV या XLSX चुनें")}</span>
              <input
                type="file"
                accept=".csv,.xlsx"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    inspectMutation.mutate(file);
                  }
                }}
              />
            </label>
          </div>

          {inspection && (
            <div className="space-y-4 pt-2 border-t border-line">
              <Field label={t("Sheet to import", "शीट चुनें")}>
                <select
                  className={inputClass}
                  value={sheetName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSheetName(next);
                    setPreview(null);
                  }}
                >
                  {inspection.sheets.map((s) => (
                    <option key={s.name} value={s.name} disabled={s.blockedAsPackingList}>
                      {s.name} ({s.rowCount} rows)
                      {s.blockedAsPackingList ? " — BLOCKED (Packing list / invoice)" : ""}
                    </option>
                  ))}
                </select>
              </Field>

              {selectedSheetObj?.blockedAsPackingList && (
                <div className="flex items-center gap-2 rounded-xl bg-[#ffe9e6] p-3 text-sm font-bold text-[#a32820]">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>
                    {t(
                      "Packing list sheets cannot be imported as opening stock.",
                      "पैकिंग लिस्ट शीट को ओपनिंग बैलेंस के रूप में इम्पोर्ट नहीं किया जा सकता।",
                    )}
                  </span>
                </div>
              )}

              {selectedSheetObj && !selectedSheetObj.blockedAsPackingList && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {["code", "name", "unit", "openingQty", "batchNumber", "expiry", "mrp", "unitsPerPack"].map((field) => (
                      <Field key={field} label={field}>
                        <select
                          className={inputClass}
                          value={mapping[field] || ""}
                          onChange={(e) =>
                            setMapping((m) => ({
                              ...m,
                              [field]: e.target.value ? Number(e.target.value) : undefined,
                            }))
                          }
                        >
                          <option value="">{t("— Skip —", "— छोड़ें —")}</option>
                          {selectedSheetObj.headers.map((h) => (
                            <option key={h.col} value={h.col}>
                              {h.text}
                            </option>
                          ))}
                        </select>
                      </Field>
                    ))}
                  </div>
                  <Button variant="primary" loading={previewMutation.isPending} onClick={() => previewMutation.mutate()}>
                    {t("Preview Mapping", "मैपिंग प्रीव्यू देखें")}
                  </Button>
                </>
              )}
            </div>
          )}

          {preview && (
            <div className="space-y-3 pt-3 border-t border-line">
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <Badge tone="mint">{t("Rows parsed", "मिली पंक्तियाँ")}: {preview.totalParsed}</Badge>
                <Badge tone="amber">{t("Formula skipped", "फ़ॉर्मूला छोड़े")}: {preview.skippedFormulas}</Badge>
                <Badge tone="neutral">{t("Totals skipped", "टोटल छोड़े")}: {preview.skippedTotals}</Badge>
                {preview.errors.length > 0 && (
                  <Badge tone="red">{t("Errors", "त्रुटियाँ")}: {preview.errors.length}</Badge>
                )}
              </div>

              {preview.errors.length > 0 && (
                <div className="rounded-xl bg-[#fff0ee] p-3 text-xs space-y-1 text-[#8c231c]">
                  {preview.errors.map((e, idx) => (
                    <div key={idx}>
                      Row {e.rowNumber} ({e.field}): {e.message}
                    </div>
                  ))}
                </div>
              )}

              <div className="max-h-64 overflow-auto border border-line rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-paper sticky top-0">
                    <tr>
                      <th className="p-2">Code</th>
                      <th className="p-2">Item</th>
                      <th className="p-2">Qty</th>
                      <th className="p-2">Batch</th>
                      <th className="p-2">Flags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {preview.rows.map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="p-2 font-bold">{r.code}</td>
                        <td className="p-2">{r.name}</td>
                        <td className="p-2 tabular-nums">
                          {r.openingQty === null ? <Badge tone="amber">Unknown</Badge> : r.openingQty}
                        </td>
                        <td className="p-2">{r.batchNumber || "—"}</td>
                        <td className="p-2 text-muted">{r.flags.join(", ") || "OK"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <Button variant="coral" loading={commitMutation.isPending} onClick={() => commitMutation.mutate()}>
                {t("Confirm & Import Opening Stock", "ओपनिंग स्टॉक इम्पोर्ट कन्फ़र्म करें")}
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Import History */}
      <section>
        <h2 className="text-lg font-bold mb-2.5">{t("Import History", "इम्पोर्ट इतिहास")}</h2>
        <Card className="divide-y divide-line">
          {!historyQuery.data?.imports?.length ? (
            <div className="p-4 text-sm text-muted">{t("No imports yet.", "अभी कोई इम्पोर्ट नहीं हुआ है।")}</div>
          ) : (
            historyQuery.data.imports.map((imp) => (
              <div key={imp._id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-bold">
                    {imp.filename || imp.sourceType} ({formatDDMMYYYY(imp.closingCountDate)})
                  </div>
                  <div className="text-xs text-muted">
                    {imp.importedCount} imported · {imp.skippedCount} skipped · {imp.errorCount} errors
                  </div>
                </div>
                <Badge tone={imp.status === "committed" ? "mint" : "amber"}>{imp.status}</Badge>
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  );
}
