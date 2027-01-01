import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { formatDateTimeIST } from "../../shared/utils/format.js";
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

export function SettingsPage() {
  const { t } = useLanguage();
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();
  const isOwner = hasRole("owner");

  const [tab, setTab] = useState("store");
  const [form, setForm] = useState(null);
  const [confirmDiscounts, setConfirmDiscounts] = useState(false);
  const [notice, setNotice] = useState("");
  const [errMsg, setErrMsg] = useState("");

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    roles: ["staff"],
  });

  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiRequest("/api/v1/settings"),
  });
  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: () => apiRequest("/api/v1/auth/users"),
    enabled: isOwner && tab === "users",
  });
  const auditQuery = useQuery({
    queryKey: ["audit"],
    queryFn: () => apiRequest("/api/v1/audit?limit=50"),
    enabled: isOwner && tab === "audit",
  });

  useEffect(() => {
    if (settingsQuery.data?.settings) {
      const s = settingsQuery.data.settings;
      setForm({
        nameEn: s.name?.en || "",
        nameHi: s.name?.hi || "",
        localityEn: s.locality?.en || "",
        localityHi: s.locality?.hi || "",
        addressEn: s.address?.en || "",
        addressHi: s.address?.hi || "",
        phone: s.phone || "",
        mapsUrl: s.mapsUrl || "",
        opening: s.opening || "08:00",
        closing: s.closing || "22:00",
        pharmacistEn: s.pharmacistName?.en || "",
        pharmacistHi: s.pharmacistName?.hi || "",
        registration: s.registration || "",
        qualification: s.qualification || "",
        holderEn: s.holder?.en || "",
        holderHi: s.holder?.hi || "",
        constitutionEn: s.constitution?.en || "",
        constitutionHi: s.constitution?.hi || "",
        form20: s.form20 || "",
        form21: s.form21 || "",
        issueDate: s.issueDate || "",
        validUpto: s.validUpto || "",
        fileNo: s.fileNo || "",
        siteId: s.siteId || "",
        authorityEn: s.authority?.en || "",
        authorityHi: s.authority?.hi || "",
        exactPublicQuantity: Boolean(s.exactPublicQuantity),
        discountsEnabled: Boolean(s.discounts?.enabled),
        brandedPercent: s.discounts?.brandedPercent ?? 10,
        genericPercent: s.discounts?.genericPercent ?? 40,
      });
    }
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (body) =>
      apiRequest("/api/v1/settings", { method: "PATCH", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      setNotice(t("Store settings saved.", "दुकान की सेटिंग्स सेव हो गईं।"));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  const createUserMutation = useMutation({
    mutationFn: (body) =>
      apiRequest("/api/v1/auth/users", { method: "POST", body }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setNewUser({ name: "", email: "", password: "", roles: ["staff"] });
      setNotice(t("User account created.", "नया यूज़र अकाउंट बन गया।"));
      setErrMsg("");
    },
    onError: (err) => setErrMsg(err.message),
  });

  if (settingsQuery.isLoading || !form) return <LoadingState />;
  if (settingsQuery.error) return <ErrorBanner error={settingsQuery.error} onRetry={settingsQuery.refetch} />;

  return (
    <div className="space-y-4">
      <PageHeader title={t("Settings & Access", "सेटिंग्स व सुरक्षा")} />

      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setTab("store")} className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer ${tab === "store" ? "bg-ink text-white" : "bg-white border border-line"}`}>
          {t("Store & Pricing", "दुकान व कीमतें")}
        </button>
        {isOwner && (
          <>
            <button type="button" onClick={() => setTab("users")} className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer ${tab === "users" ? "bg-ink text-white" : "bg-white border border-line"}`}>
              {t("Users & Roles", "यूज़र व रोल")}
            </button>
            <button type="button" onClick={() => setTab("audit")} className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer ${tab === "audit" ? "bg-ink text-white" : "bg-white border border-line"}`}>
              {t("Audit Log", "ऑडिट लॉग")}
            </button>
          </>
        )}
      </div>

      {notice && <ConfirmReceipt title={notice} onDismiss={() => setNotice("")} />}
      <ErrorBanner error={errMsg} />

      {tab === "store" && (
        <Card className="p-5 space-y-4 max-w-3xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t("Store Name (EN)", "दुकान का नाम (EN)")}>
              <input disabled={!isOwner} className={inputClass} value={form.nameEn} onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))} />
            </Field>
            <Field label={t("Store Name (HI)", "दुकान का नाम (HI)")}>
              <input disabled={!isOwner} className={inputClass} value={form.nameHi} onChange={(e) => setForm((f) => ({ ...f, nameHi: e.target.value }))} />
            </Field>
            <Field label={t("Locality (EN)", "इलाका (EN)")}>
              <input disabled={!isOwner} className={inputClass} value={form.localityEn} onChange={(e) => setForm((f) => ({ ...f, localityEn: e.target.value }))} />
            </Field>
            <Field label={t("Locality (HI)", "इलाका (HI)")}>
              <input disabled={!isOwner} className={inputClass} value={form.localityHi} onChange={(e) => setForm((f) => ({ ...f, localityHi: e.target.value }))} />
            </Field>
            <Field label={t("Phone (+91...)", "फ़ोन (+91...)")}>
              <input disabled={!isOwner} className={inputClass} placeholder="+919876543210" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </Field>
            <Field label={t("Google Maps HTTPS URL", "मैप लिंक (https://)")}>
              <input disabled={!isOwner} className={inputClass} placeholder="https://maps.google.com/..." value={form.mapsUrl} onChange={(e) => setForm((f) => ({ ...f, mapsUrl: e.target.value }))} />
            </Field>
            <Field label={t("Opening Time (IST)", "खुलने का समय")}>
              <input disabled={!isOwner} type="time" className={inputClass} value={form.opening} onChange={(e) => setForm((f) => ({ ...f, opening: e.target.value }))} />
            </Field>
            <Field label={t("Closing Time (IST)", "बंद होने का समय")}>
              <input disabled={!isOwner} type="time" className={inputClass} value={form.closing} onChange={(e) => setForm((f) => ({ ...f, closing: e.target.value }))} />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("Full Address (EN)", "पूरा पता (EN)")}>
                <input disabled={!isOwner} className={inputClass} value={form.addressEn} onChange={(e) => setForm((f) => ({ ...f, addressEn: e.target.value }))} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label={t("Full Address (HI)", "पूरा पता (HI)")}>
                <input disabled={!isOwner} className={inputClass} value={form.addressHi} onChange={(e) => setForm((f) => ({ ...f, addressHi: e.target.value }))} />
              </Field>
            </div>
          </div>

          <div className="pt-3 border-t border-line space-y-3">
            <h2 className="text-sm font-bold text-ink">
              {t("Pharmacist & Drug Licences (shown publicly)", "फार्मासिस्ट और औषधि लाइसेंस")}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t("Pharmacist Name (EN)", "फार्मासिस्ट नाम (EN)")}>
                <input disabled={!isOwner} className={inputClass} value={form.pharmacistEn} onChange={(e) => setForm((f) => ({ ...f, pharmacistEn: e.target.value }))} />
              </Field>
              <Field label={t("Pharmacist Name (HI)", "फार्मासिस्ट नाम (HI)")}>
                <input disabled={!isOwner} className={inputClass} value={form.pharmacistHi} onChange={(e) => setForm((f) => ({ ...f, pharmacistHi: e.target.value }))} />
              </Field>
              <Field label={t("Qualification", "योग्यता")}>
                <input disabled={!isOwner} className={inputClass} value={form.qualification} onChange={(e) => setForm((f) => ({ ...f, qualification: e.target.value }))} />
              </Field>
              <Field label={t("Registration / Member ID", "पंजीकरण / सदस्य संख्या")}>
                <input disabled={!isOwner} className={inputClass} value={form.registration} onChange={(e) => setForm((f) => ({ ...f, registration: e.target.value }))} />
              </Field>
              <Field label={t("Licence Holder (EN)", "लाइसेंस धारक (EN)")}>
                <input disabled={!isOwner} className={inputClass} value={form.holderEn} onChange={(e) => setForm((f) => ({ ...f, holderEn: e.target.value }))} />
              </Field>
              <Field label={t("Licence Holder (HI)", "लाइसेंस धारक (HI)")}>
                <input disabled={!isOwner} className={inputClass} value={form.holderHi} onChange={(e) => setForm((f) => ({ ...f, holderHi: e.target.value }))} />
              </Field>
              <Field label={t("Constitution (EN)", "संस्था प्रकार (EN)")}>
                <input disabled={!isOwner} className={inputClass} value={form.constitutionEn} onChange={(e) => setForm((f) => ({ ...f, constitutionEn: e.target.value }))} />
              </Field>
              <Field label={t("Constitution (HI)", "संस्था प्रकार (HI)")}>
                <input disabled={!isOwner} className={inputClass} value={form.constitutionHi} onChange={(e) => setForm((f) => ({ ...f, constitutionHi: e.target.value }))} />
              </Field>
              <Field label={t("Form 20 Number", "फ़ॉर्म 20 संख्या")}>
                <input disabled={!isOwner} className={inputClass} value={form.form20} onChange={(e) => setForm((f) => ({ ...f, form20: e.target.value }))} />
              </Field>
              <Field label={t("Form 21 Number", "फ़ॉर्म 21 संख्या")}>
                <input disabled={!isOwner} className={inputClass} value={form.form21} onChange={(e) => setForm((f) => ({ ...f, form21: e.target.value }))} />
              </Field>
              <Field label={t("Issue Date", "जारी तिथि")}>
                <input disabled={!isOwner} className={inputClass} value={form.issueDate} onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))} />
              </Field>
              <Field label={t("Valid Upto", "वैधता तिथि")}>
                <input disabled={!isOwner} className={inputClass} value={form.validUpto} onChange={(e) => setForm((f) => ({ ...f, validUpto: e.target.value }))} />
              </Field>
              <Field label={t("File No.", "फ़ाइल संख्या")}>
                <input disabled={!isOwner} className={inputClass} value={form.fileNo} onChange={(e) => setForm((f) => ({ ...f, fileNo: e.target.value }))} />
              </Field>
              <Field label={t("Site ID", "साइट आईडी")}>
                <input disabled={!isOwner} className={inputClass} value={form.siteId} onChange={(e) => setForm((f) => ({ ...f, siteId: e.target.value }))} />
              </Field>
              <div className="sm:col-span-2">
                <Field label={t("Licensing Authority (EN)", "लाइसेंस प्राधिकरण (EN)")}>
                  <input disabled={!isOwner} className={inputClass} value={form.authorityEn} onChange={(e) => setForm((f) => ({ ...f, authorityEn: e.target.value }))} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label={t("Licensing Authority (HI)", "लाइसेंस प्राधिकरण (HI)")}>
                  <input disabled={!isOwner} className={inputClass} value={form.authorityHi} onChange={(e) => setForm((f) => ({ ...f, authorityHi: e.target.value }))} />
                </Field>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-bold pt-2">
            <input
              type="checkbox"
              disabled={!isOwner}
              className="w-5 h-5 accent-mint-ink"
              checked={form.exactPublicQuantity}
              onChange={(e) => setForm((f) => ({ ...f, exactPublicQuantity: e.target.checked }))}
            />
            <span>{t("Show exact pack quantity on public website", "पब्लिक वेबसाइट पर सटीक पैक संख्या दिखाएँ")}</span>
          </label>

          <div className="rounded-2xl bg-mint-bg border border-[#c3e5d5] p-4 space-y-3">
            <div className="font-bold text-sm text-[#14533a]">
              {t("Optional Customer MRP Discounts", "ग्राहकों के लिए MRP छूट (वैकल्पिक)")}
            </div>
            <p className="text-xs text-[#2f6f54]">
              {t(
                "Off by default. Applies ONLY to explicitly tagged branded/generic packs when confirmed by the owner. Manual price overrides always take precedence.",
                "डिफ़ॉल्ट रूप से बंद है। केवल ओनर की पुष्टि के बाद चिह्नित पैक पर लागू होगी।",
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("Branded % off", "ब्रांडेड छूट %")}>
                <input disabled={!isOwner} type="number" min="0" max="100" className={inputClass} value={form.brandedPercent} onChange={(e) => setForm((f) => ({ ...f, brandedPercent: Number(e.target.value) }))} />
              </Field>
              <Field label={t("Generic % off", "जेनेरिक छूट %")}>
                <input disabled={!isOwner} type="number" min="0" max="100" className={inputClass} value={form.genericPercent} onChange={(e) => setForm((f) => ({ ...f, genericPercent: Number(e.target.value) }))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-bold text-[#14533a]">
              <input
                type="checkbox"
                disabled={!isOwner}
                className="w-5 h-5 accent-mint-ink"
                checked={form.discountsEnabled}
                onChange={(e) => setForm((f) => ({ ...f, discountsEnabled: e.target.checked }))}
              />
              <span>{t("Enable automatic MRP discounts", "स्वचालित MRP छूट चालू करें")}</span>
            </label>
            {form.discountsEnabled && !settingsQuery.data?.settings?.discounts?.enabled && (
              <label className="flex items-center gap-2 text-xs font-bold text-[#7d490d]">
                <input
                  type="checkbox"
                  checked={confirmDiscounts}
                  onChange={(e) => setConfirmDiscounts(e.target.checked)}
                />
                <span>
                  {t(
                    "I confirm these are customer discounts on MRP (not supplier margins).",
                    "मैं पुष्टि करता/करती हूँ कि ये ग्राहक MRP छूट हैं।",
                  )}
                </span>
              </label>
            )}
          </div>

          {isOwner && (
            <Button
              variant="coral"
              loading={saveMutation.isPending}
              onClick={() =>
                saveMutation.mutate({
                  name: { en: form.nameEn, hi: form.nameHi },
                  locality: { en: form.localityEn, hi: form.localityHi },
                  address: { en: form.addressEn, hi: form.addressHi },
                  phone: form.phone,
                  mapsUrl: form.mapsUrl,
                  opening: form.opening,
                  closing: form.closing,
                  pharmacistName: { en: form.pharmacistEn, hi: form.pharmacistHi },
                  registration: form.registration,
                  qualification: form.qualification,
                  holder: { en: form.holderEn, hi: form.holderHi },
                  constitution: { en: form.constitutionEn, hi: form.constitutionHi },
                  form20: form.form20,
                  form21: form.form21,
                  issueDate: form.issueDate,
                  validUpto: form.validUpto,
                  fileNo: form.fileNo,
                  siteId: form.siteId,
                  authority: { en: form.authorityEn, hi: form.authorityHi },
                  exactPublicQuantity: form.exactPublicQuantity,
                  discounts: {
                    enabled: form.discountsEnabled,
                    brandedPercent: form.brandedPercent,
                    genericPercent: form.genericPercent,
                    confirmApproval: confirmDiscounts,
                  },
                })
              }
            >
              {t("Save Settings", "सेटिंग्स सेव करें")}
            </Button>
          )}
        </Card>
      )}

      {tab === "users" && isOwner && (
        <div className="space-y-4 max-w-3xl">
          <Card className="p-5 space-y-3">
            <h2 className="text-base font-bold">{t("Add Staff or Pharmacist", "नया यूज़र जोड़ें")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label={t("Name", "नाम")}>
                <input className={inputClass} value={newUser.name} onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))} />
              </Field>
              <Field label={t("Email", "ईमेल")}>
                <input type="email" className={inputClass} value={newUser.email} onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))} />
              </Field>
              <Field label={t("Password (min 8 chars)", "पासवर्ड")}>
                <input type="password" className={inputClass} value={newUser.password} onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))} />
              </Field>
              <Field label={t("Roles", "भूमिका")}>
                <div className="flex flex-wrap gap-3 min-h-11 items-center text-sm font-bold">
                  {["staff", "pharmacist", "owner"].map((r) => (
                    <label key={r} className="flex items-center gap-1.5 capitalize">
                      <input
                        type="checkbox"
                        checked={newUser.roles.includes(r)}
                        onChange={(e) =>
                          setNewUser((u) => ({
                            ...u,
                            roles: e.target.checked
                              ? [...new Set([...u.roles, r])]
                              : u.roles.filter((x) => x !== r),
                          }))
                        }
                      />
                      {r}
                    </label>
                  ))}
                </div>
              </Field>
            </div>
            <Button
              variant="primary"
              loading={createUserMutation.isPending}
              disabled={!newUser.name || !newUser.email || newUser.password.length < 8 || !newUser.roles.length}
              onClick={() => createUserMutation.mutate(newUser)}
            >
              <UserPlus className="w-4 h-4" />
              {t("Create User", "यूज़र बनाएँ")}
            </Button>
          </Card>

          <Card className="divide-y divide-line">
            {(usersQuery.data?.users || []).map((u) => (
              <div key={u.id} className="p-3.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-bold">{u.name}</div>
                  <div className="text-xs text-muted">{u.email}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {u.roles.map((r) => (
                    <Badge key={r} tone={r === "owner" ? "violet" : r === "pharmacist" ? "mint" : "neutral"}>
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "audit" && isOwner && (
        <Card className="divide-y divide-line max-w-4xl">
          {(auditQuery.data?.logs || []).map((log) => (
            <div key={log.id} className="p-3.5 text-sm">
              <div className="font-bold text-ink">{log.summary}</div>
              <div className="text-xs text-muted">
                {log.action} · {log.actorName} · {formatDateTimeIST(log.createdAt)}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
