import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Lock } from "lucide-react";
import { useAuth } from "./AuthContext.jsx";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { Button, Card, ErrorBanner, Field, inputClass } from "../../shared/components/UI.jsx";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export function LoginPage() {
  const { login } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values) {
    setServerError("");
    try {
      await login(values.email, values.password);
      navigate("/", { replace: true });
    } catch (err) {
      setServerError(err.message);
    }
  }

  return (
    <div className="min-h-dvh bg-paper flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src="/assets/mark.svg" alt="" className="w-11 h-11" />
            <div>
              <h1 className="text-2xl font-bold text-ink leading-tight">A POLO PHARMACY</h1>
              <p className="text-xs font-bold text-brand-red">
                {t("Inventory & Counter Admin", "स्टॉक और काउंटर एडमिन")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-full bg-white border border-line text-xs font-bold cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{isHindi ? "English" : "हिन्दी"}</span>
          </button>
        </div>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4 text-ink">
            <Lock className="w-5 h-5 text-coral-btn" />
            <h2 className="text-lg font-bold">{t("Sign in to your counter", "काउंटर लॉग इन करें")}</h2>
          </div>

          <ErrorBanner error={serverError} className="mb-4" />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Field label={t("Email", "ईमेल")} htmlFor="login-email" error={errors.email?.message} required>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={inputClass}
                {...register("email")}
              />
            </Field>
            <Field
              label={t("Password", "पासवर्ड")}
              htmlFor="login-password"
              error={errors.password?.message}
              required
            >
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                className={inputClass}
                {...register("password")}
              />
            </Field>
            <Button
              type="submit"
              variant="coral"
              size="lg"
              loading={isSubmitting}
              className="w-full"
            >
              {t("Sign in", "लॉग इन करें")}
            </Button>
          </form>

          <p className="text-xs text-muted mt-5 leading-relaxed">
            {t(
              "First-time setup? Ask the store administrator to create the owner account using the server CLI (`npm run create-owner`).",
              "पहली बार सेटअप कर रहे हैं? सर्वर पर `npm run create-owner` कमांड से ओनर अकाउंट बनाएँ।",
            )}
          </p>
        </Card>
      </div>
    </div>
  );
}
