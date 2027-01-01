import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronRight, Package, Plus, Search } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { formatINRPaise, rupeesToPaise } from "../../shared/utils/format.js";
import {
  Badge,
  Button,
  Card,
  ConfirmReceipt,
  EmptyState,
  ErrorBanner,
  Field,
  inputClass,
  LoadingState,
  Modal,
  PageHeader,
  RxBadge,
} from "../../shared/components/UI.jsx";

const itemSchema = z.object({
  code: z.string().min(1, "Item code is required"),
  name: z.string().min(1, "Item name is required"),
  nameHi: z.string().optional(),
  strength: z.string().optional(),
  dosageForm: z.string().optional(),
  manufacturer: z.string().optional(),
  category: z.enum(["tablets", "liquids", "first-aid", "devices"]),
  packSizeLabel: z.string().min(1, "Pack size label required"),
  packSizeLabelHi: z.string().optional(),
  baseUnit: z.string().min(1, "Base unit required"),
  packUnitLabel: z.string().min(1, "Pack unit required"),
  unitsPerPack: z.coerce.number().int().min(1, "Must be >= 1"),
  reorderLevel: z.coerce.number().int().min(0),
  priceGroup: z.enum(["none", "branded", "generic"]),
  mrpRupees: z.string().optional(),
  manualPriceRupees: z.string().optional(),
  expiryNotApplicable: z.boolean().optional(),
});

export function InventoryPage() {
  const { t, isHindi } = useLanguage();
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const filter = searchParams.get("filter") || "all";
  const [showAdd, setShowAdd] = useState(searchParams.get("new") === "1");
  const [receipt, setReceipt] = useState(null);
  const [formError, setFormError] = useState("");

  const itemsQuery = useQuery({
    queryKey: ["items", q, category, filter],
    queryFn: () =>
      apiRequest(
        `/api/v1/items?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&filter=${encodeURIComponent(filter)}&limit=100`,
      ),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      code: "",
      name: "",
      nameHi: "",
      strength: "",
      dosageForm: "Tablet",
      manufacturer: "",
      category: "tablets",
      packSizeLabel: "10 tablets",
      packSizeLabelHi: "10 गोलियाँ",
      baseUnit: "tablet",
      packUnitLabel: "strip",
      unitsPerPack: 10,
      reorderLevel: 20,
      priceGroup: "none",
      mrpRupees: "",
      manualPriceRupees: "",
      expiryNotApplicable: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest("/api/v1/items", { method: "POST", body: payload }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["items"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setReceipt({
        title: t("Item created (awaiting pharmacist verification)", "दवा जोड़ी गई (फार्मासिस्ट जाँच बाकी)"),
        details: [
          { label: t("Code", "कोड"), value: data.item.code },
          { label: t("Name", "नाम"), value: data.item.name },
        ],
        itemId: data.item.id,
      });
      setShowAdd(false);
      reset();
      setFormError("");
    },
    onError: (err) => setFormError(err.message),
  });

  function onSubmitItem(values) {
    setFormError("");
    const mrpPaise = rupeesToPaise(values.mrpRupees);
    const manualPricePaise = rupeesToPaise(values.manualPriceRupees);
    if (values.mrpRupees && mrpPaise === null) {
      setFormError(t("Invalid MRP format.", "MRP सही नहीं है।"));
      return;
    }
    if (values.manualPriceRupees && manualPricePaise === null) {
      setFormError(t("Invalid selling price format.", "बिक्री कीमत सही नहीं है।"));
      return;
    }
    createMutation.mutate({
      code: values.code,
      name: values.name,
      nameHi: values.nameHi || "",
      strength: values.strength || "",
      dosageForm: values.dosageForm || "",
      manufacturer: values.manufacturer || "",
      category: values.category,
      packSizeLabel: values.packSizeLabel,
      packSizeLabelHi: values.packSizeLabelHi || "",
      baseUnit: values.baseUnit,
      packUnitLabel: values.packUnitLabel,
      unitsPerPack: values.unitsPerPack,
      reorderLevel: values.reorderLevel,
      priceGroup: hasRole("owner") ? values.priceGroup : "none",
      mrpPaise,
      manualPricePaise: hasRole("owner") ? manualPricePaise : null,
      expiryNotApplicable: Boolean(values.expiryNotApplicable),
    });
  }

  function setFilter(nextFilter) {
    const next = new URLSearchParams(searchParams);
    next.set("filter", nextFilter);
    setSearchParams(next);
  }

  const filterTabs = [
    { id: "all", label: t("All", "सभी") },
    { id: "low", label: t("Low Stock", "कम स्टॉक") },
    { id: "out", label: t("Out", "खत्म") },
    { id: "expiring", label: t("Expiring", "एक्सपायरी") },
    { id: "review", label: t("Review", "रिव्यू") },
    { id: "unverified", label: t("Rx Unverified", "असत्यापित") },
  ];

  const items = itemsQuery.data?.items || [];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("Inventory", "दवा स्टॉक सूची")}
        subtitle={`${itemsQuery.data?.pagination?.total ?? 0} ${t("items", "उत्पाद")}`}
        actions={
          <Button variant="coral" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" />
            <span>{t("New Item", "नई दवा जोड़ें")}</span>
          </Button>
        }
      />

      {receipt && (
        <ConfirmReceipt
          title={receipt.title}
          details={receipt.details}
          onDismiss={() => setReceipt(null)}
          action={
            <Button size="sm" onClick={() => navigate(`/inventory/${receipt.itemId}`)}>
              {t("Open item & add stock", "दवा खोलें व स्टॉक जोड़ें")}
            </Button>
          }
        />
      )}

      {/* Search & filters */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Search by name, code or strength...", "नाम, कोड या शक्ति से खोजें...")}
              className={`${inputClass} pl-10`}
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={t("Category", "श्रेणी")}
            className={`${inputClass} sm:w-44 font-bold`}
          >
            <option value="all">{t("All categories", "सभी श्रेणियाँ")}</option>
            <option value="tablets">{t("Tablets", "गोलियाँ")}</option>
            <option value="liquids">{t("Liquids", "तरल दवाएँ")}</option>
            <option value="first-aid">{t("First aid", "प्राथमिक उपचार")}</option>
            <option value="devices">{t("Devices", "उपकरण")}</option>
          </select>
        </div>

        <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-0.5">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                filter === tab.id
                  ? "bg-gradient-to-b from-[#432949] to-[#2d1a32] text-white shadow-[0_2px_0_#1c0d20,0_6px_12px_-4px_rgba(48,30,52,0.38)]"
                  : "bg-paper text-ink border border-[#eaded8] hover:bg-[#ffdfd4]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {itemsQuery.isLoading && <LoadingState />}
      {itemsQuery.error && <ErrorBanner error={itemsQuery.error} onRetry={itemsQuery.refetch} />}

      {!itemsQuery.isLoading && !itemsQuery.error && items.length === 0 && (
        <EmptyState
          icon={Package}
          title={t("No medicines found", "कोई दवा नहीं मिली")}
          description={t("Try clearing filters or add a new medicine item.", "फ़िल्टर बदलें या नई दवा जोड़ें।")}
          action={
            <Button variant="coral" onClick={() => setShowAdd(true)}>
              <Plus className="w-4 h-4" />
              {t("Add Item", "नई दवा जोड़ें")}
            </Button>
          }
        />
      )}

      {/* Mobile card list */}
      {items.length > 0 && (
        <div className="md:hidden space-y-2.5">
          {items.map((item) => {
            const packsApprox = Math.floor(item.cachedQtyBase / Math.max(1, item.unitsPerPack || 1));
            const out = item.cachedQtyBase <= 0;
            const low = !out && item.reorderLevel > 0 && item.cachedQtyBase <= item.reorderLevel;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/inventory/${item.id}`)}
                className="w-full text-left bg-white/95 border border-white rounded-[20px] p-4 shadow-[0_10px_22px_-12px_rgba(48,30,52,0.14),0_2px_0_rgba(229,218,220,0.85),inset_0_1px_0_#fff] active:translate-y-[1px] transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-ink text-sm leading-snug">
                      {isHindi && item.nameHi ? item.nameHi : item.name}
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {item.code} · {item.packSizeLabel}
                    </div>
                  </div>
                  <Badge tone={out ? "red" : low ? "amber" : "mint"} className="tabular-nums">
                    {item.cachedQtyBase} {item.baseUnit}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-line">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <RxBadge schedule={item.schedule} nrx={item.nrx} rxVerified={item.rxVerified} />
                    {item.hasReviewLot && <Badge tone="amber">{t("Review lot", "रिव्यू लॉट")}</Badge>}
                    {item.published && <Badge tone="blue">{t("Public", "पब्लिक")}</Badge>}
                  </div>
                  <div className="text-xs font-bold text-ink tabular-nums flex items-center gap-1">
                    <span>
                      {formatINRPaise(item.pricing?.sellingPricePaise)} · {packsApprox} {item.packUnitLabel}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Desktop dense table */}
      {items.length > 0 && (
        <Card className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gradient-to-b from-[#fef7f2] to-[#fbeee6] text-ink border-b border-[#eaded8]">
                <th className="py-3 px-4 font-bold">{t("Item", "उत्पाद")}</th>
                <th className="py-3 px-3 font-bold">{t("Pack / Base Unit", "पैक / इकाई")}</th>
                <th className="py-3 px-3 font-bold">{t("Balance", "उपलब्ध मात्रा")}</th>
                <th className="py-3 px-3 font-bold">{t("MRP / Selling", "MRP / बिक्री मूल्य")}</th>
                <th className="py-3 px-3 font-bold">{t("Notices & Status", "सूचना व स्थिति")}</th>
                <th className="py-3 px-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => {
                const packsApprox = Math.floor(item.cachedQtyBase / Math.max(1, item.unitsPerPack || 1));
                const out = item.cachedQtyBase <= 0;
                const low = !out && item.reorderLevel > 0 && item.cachedQtyBase <= item.reorderLevel;
                return (
                  <tr
                    key={item.id}
                    onClick={() => navigate(`/inventory/${item.id}`)}
                    className="hover:bg-[#fcf6f2] cursor-pointer transition"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-ink">
                        {isHindi && item.nameHi ? item.nameHi : item.name}
                      </div>
                      <div className="text-xs text-muted">{item.code} · {item.category}</div>
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-bold">{item.packSizeLabel}</div>
                      <div className="text-muted">1 {item.packUnitLabel} = {item.unitsPerPack} {item.baseUnit}</div>
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      <Badge tone={out ? "red" : low ? "amber" : "mint"}>
                        {item.cachedQtyBase} {item.baseUnit}
                      </Badge>
                      <div className="text-xs text-muted mt-0.5">
                        {packsApprox} {item.packUnitLabel}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums text-xs">
                      <div className="font-bold text-ink text-sm">
                        {item.pricing?.sellingPricePaise !== null && item.pricing?.sellingPricePaise !== undefined
                          ? formatINRPaise(item.pricing.sellingPricePaise)
                          : t("Ask store", "पूछें")}
                      </div>
                      <div className="text-muted">
                        MRP {formatINRPaise(item.pricing?.mrpPaise)}
                        {item.pricing?.appliedDiscountPercent !== null && item.pricing?.appliedDiscountPercent !== undefined
                          ? ` (${item.pricing.appliedDiscountPercent}% off)`
                          : ""}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1">
                        <RxBadge schedule={item.schedule} nrx={item.nrx} rxVerified={item.rxVerified} />
                        {item.hasReviewLot && <Badge tone="amber">{t("Review", "रिव्यू")}</Badge>}
                        {item.published && <Badge tone="blue">{t("Public", "पब्लिक")}</Badge>}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <ChevronRight className="w-4 h-4 text-muted inline" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add Item Modal */}
      <Modal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        title={t("Add Medicine Item", "नई दवा जोड़ें")}
      >
        <ErrorBanner error={formError} className="mb-4" />
        <form onSubmit={handleSubmit(onSubmitItem)} className="space-y-3.5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t("Item Code", "आइटम कोड")} error={errors.code?.message} required>
              <input className={inputClass} placeholder="PARA-500" {...register("code")} />
            </Field>
            <Field label={t("Category", "श्रेणी")} required>
              <select className={inputClass} {...register("category")}>
                <option value="tablets">{t("Tablets", "गोलियाँ")}</option>
                <option value="liquids">{t("Liquids", "तरल दवाएँ")}</option>
                <option value="first-aid">{t("First aid", "प्राथमिक उपचार")}</option>
                <option value="devices">{t("Devices", "उपकरण")}</option>
              </select>
            </Field>
          </div>
          <Field label={t("Name (English)", "नाम (अंग्रेजी)")} error={errors.name?.message} required>
            <input className={inputClass} placeholder="Paracetamol 500 mg" {...register("name")} />
          </Field>
          <Field label={t("Name (Hindi)", "नाम (हिन्दी)")}>
            <input className={inputClass} placeholder="पैरासिटामोल 500 mg" {...register("nameHi")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("Strength", "शक्ति")}>
              <input className={inputClass} placeholder="500 mg" {...register("strength")} />
            </Field>
            <Field label={t("Dosage form", "रूप")}>
              <input className={inputClass} placeholder="Tablet" {...register("dosageForm")} />
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label={t("Base unit", "बेस यूनिट")} error={errors.baseUnit?.message} required>
              <input className={inputClass} placeholder="tablet" {...register("baseUnit")} />
            </Field>
            <Field label={t("Pack unit", "पैक यूनिट")} error={errors.packUnitLabel?.message} required>
              <input className={inputClass} placeholder="strip" {...register("packUnitLabel")} />
            </Field>
            <Field
              label={t("Units per pack", "प्रति पैक संख्या")}
              error={errors.unitsPerPack?.message}
              required
            >
              <input type="number" min="1" className={inputClass} {...register("unitsPerPack")} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label={t("Pack label (EN)", "पैक लेबल (EN)")} error={errors.packSizeLabel?.message} required>
              <input className={inputClass} placeholder="10 tablets" {...register("packSizeLabel")} />
            </Field>
            <Field label={t("Reorder level (base units)", "रीऑर्डर स्तर (बेस यूनिट)")}>
              <input type="number" min="0" className={inputClass} {...register("reorderLevel")} />
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label={t("MRP (₹/pack)", "MRP (₹/पैक)")}>
              <input className={inputClass} inputMode="decimal" placeholder="20" {...register("mrpRupees")} />
            </Field>
            {hasRole("owner") && (
              <>
                <Field label={t("Manual price (₹)", "मैन्युअल कीमत (₹)")}>
                  <input className={inputClass} inputMode="decimal" placeholder="18" {...register("manualPriceRupees")} />
                </Field>
                <Field label={t("Price group", "मूल्य वर्ग")}>
                  <select className={inputClass} {...register("priceGroup")}>
                    <option value="none">{t("Manual only", "केवल मैन्युअल")}</option>
                    <option value="branded">{t("Branded", "ब्रांडेड")}</option>
                    <option value="generic">{t("Generic", "जेनेरिक")}</option>
                  </select>
                </Field>
              </>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="w-4 h-4 accent-brand-red" {...register("expiryNotApplicable")} />
            <span>{t("Expiry not applicable (devices/consumables)", "एक्सपायरी लागू नहीं (उपकरण आदि)")}</span>
          </label>
          <p className="text-xs text-muted">
            {t(
              "New items start as Review. A pharmacist must verify prescription markings (H / H1 / NRx) before publishing.",
              "नई दवा पहले रिव्यू में रहेगी। पब्लिक करने से पहले फार्मासिस्ट को पर्चा चिह्न सत्यापित करना होगा।",
            )}
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowAdd(false)}>
              {t("Cancel", "रद्द करें")}
            </Button>
            <Button type="submit" variant="coral" loading={createMutation.isPending}>
              {t("Create Item", "सेव करें")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
