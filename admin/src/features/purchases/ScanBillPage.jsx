import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Camera, FilePlus2, RotateCw, Trash2, Upload } from "lucide-react";
import { apiRequest } from "../../shared/api/client.js";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { Button, Card, ErrorBanner, Field, inputClass, PageHeader } from "../../shared/components/UI.jsx";

export function ScanBillPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [rotateDeg, setRotateDeg] = useState(0);
  const [documentType, setDocumentType] = useState("packing_list");
  const [errMsg, setErrMsg] = useState("");
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleSelectFile(nextFile) {
    setErrMsg("");
    if (!nextFile) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(nextFile.type)) {
      setErrMsg(t("Please select a JPG, PNG or WebP image.", "केवल JPG, PNG या WebP फ़ोटो चुनें।"));
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(nextFile);
    setPreviewUrl(URL.createObjectURL(nextFile));
    setRotateDeg(0);
  }

  function handleClear() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl("");
    setRotateDeg(0);
    setErrMsg("");
  }

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentType", documentType);
      fd.append("rotateDeg", String(rotateDeg));
      return apiRequest("/api/v1/purchases/upload", {
        method: "POST",
        body: fd,
        isFormData: true,
      });
    },
    onSuccess: (data) => {
      navigate(`/purchases/${data.draft.id}`);
    },
    onError: (err) => setErrMsg(err.message),
  });

  const manualMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/v1/purchases", {
        method: "POST",
        body: {
          documentType: searchParams.get("manual") ? "manual" : documentType,
          supplier: "",
          documentNumber: "",
          lines: [
            {
              lineIndex: 0,
              description: "",
              quantity: 1,
              unitMode: "pack",
              unitsPerPack: 1,
              matchConfirmed: false,
              allowReviewLot: true,
            },
          ],
        },
      }),
    onSuccess: (data) => navigate(`/purchases/${data.draft.id}`),
    onError: (err) => setErrMsg(err.message),
  });

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <PageHeader
        title={t("Scan Purchase Bill", "खरीद बिल स्कैन करें")}
        subtitle={t(
          "Processed privately on your server using local OCR. Nothing is sent externally unless explicitly enabled.",
          "फ़ोटो आपके सर्वर पर निजी रूप से पढ़ी जाती है। जब तक अनुमति न दें, बाहर कुछ नहीं भेजा जाता।",
        )}
      />

      <ErrorBanner error={errMsg} />

      <Card className="p-5 space-y-4">
        <Field label={t("Document Type", "दस्तावेज़ का प्रकार")}>
          <select
            className={inputClass}
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
          >
            <option value="packing_list">{t("Packing list", "पैकिंग लिस्ट")}</option>
            <option value="tax_invoice">{t("Tax invoice", "टैक्स इनवॉइस")}</option>
            <option value="register_photo">{t("Stock register photo (draft)", "रजिस्टर फ़ोटो (ड्राफ़्ट)")}</option>
          </select>
        </Field>

        {!file ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Button
              variant="coral"
              size="lg"
              className="min-h-16"
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera className="w-5 h-5" />
              <span>{t("Take Photo (Camera)", "कैमरा से फ़ोटो लें")}</span>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="min-h-16"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-5 h-5" />
              <span>{t("Choose JPG / PNG / WebP", "गैलरी से फ़ोटो चुनें")}</span>
            </Button>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="sr-only"
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-paper rounded-2xl border border-line p-3 flex items-center justify-center overflow-hidden min-h-60">
              <img
                src={previewUrl}
                alt={t("Bill preview", "बिल प्रीव्यू")}
                style={{ transform: `rotate(${rotateDeg}deg)` }}
                className="max-h-[420px] w-auto object-contain rounded-lg transition-transform"
              />
            </div>

            <div className="flex flex-wrap gap-2 justify-between">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                >
                  <RotateCw className="w-4 h-4" />
                  {t("Rotate", "घुमाएँ")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => cameraInputRef.current?.click()}>
                  <Camera className="w-4 h-4" />
                  {t("Retake", "दोबारा लें")}
                </Button>
                <Button size="sm" variant="ghost" onClick={handleClear}>
                  <Trash2 className="w-4 h-4 text-brand-red" />
                  {t("Remove", "हटाएँ")}
                </Button>
              </div>
              <Button
                variant="coral"
                size="lg"
                loading={uploadMutation.isPending}
                onClick={() => uploadMutation.mutate()}
              >
                {t("Upload & Extract Draft", "अपलोड करें व बिल पढ़ें")}
              </Button>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
          <p className="text-xs text-muted">
            {t("Photo unclear or handwritten?", "फ़ोटो साफ़ नहीं है या हाथ से लिखी है?")}
          </p>
          <Button
            size="sm"
            variant="ghost"
            loading={manualMutation.isPending}
            onClick={() => manualMutation.mutate()}
          >
            <FilePlus2 className="w-4 h-4" />
            {t("Enter Manually", "मैन्युअल दर्ज करें")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
