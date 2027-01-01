import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "./AuthContext.jsx";
import { useLanguage } from "../../shared/i18n/LanguageContext.jsx";
import { Button, ErrorBanner } from "../../shared/components/UI.jsx";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export function LoginPage() {
  const { login } = useAuth();
  const { isHindi, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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
    <div className="min-h-dvh bg-[#fdf8f4] flex items-center justify-center px-3.5 py-6 sm:px-6 sm:py-10">
      <div className="w-full max-w-[980px] rounded-[28px] overflow-hidden border border-[#f0e2d8] bg-white shadow-[0_24px_64px_rgba(48,30,52,0.08)] grid grid-cols-1 md:grid-cols-2">
        {/* Left illustrated brand panel (desktop & tablet) */}
        <aside className="hidden md:flex flex-col justify-between bg-gradient-to-b from-[#feefe5] via-[#fdebe0] to-[#fce5d7] p-8 lg:p-10 relative overflow-hidden">
          <div className="flex items-center gap-3 z-10">
            <img
              src="/assets/logo.png"
              alt="A POLO PHARMACY logo"
              className="h-12 w-auto object-contain shrink-0 mix-blend-multiply"
            />
            <div className="min-w-0">
              <div className="font-display font-bold text-[1.35rem] tracking-[-0.015em] text-ink leading-tight whitespace-nowrap">
                A POLO PHARMACY
              </div>
              <div className="text-xs font-bold text-brand-red mt-0.5">
                {t("Inventory & Counter Admin", "स्टॉक और काउंटर एडमिन")}
              </div>
            </div>
          </div>

          <div className="my-6 flex items-center justify-center z-10">
            <img
              src="/assets/hero.webp"
              alt={t("A POLO PHARMACY storefront", "ए पोलो फ़ार्मेसी दुकान")}
              className="w-full max-w-[420px] h-auto object-contain drop-shadow-[0_18px_28px_rgba(48,30,52,0.12)] select-none pointer-events-none"
              draggable={false}
            />
          </div>

          <div className="flex items-center justify-center gap-1.5 text-sm font-medium text-[#4a374f] z-10">
            <MapPin className="w-4 h-4 text-ink shrink-0" />
            <span>
              {t(
                "Alipur Bazar, Kadipur, Sultanpur",
                "अलीपुर बाज़ार, कादीपुर, सुल्तानपुर",
              )}
            </span>
          </div>
        </aside>

        {/* Right sign-in panel */}
        <section className="p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-white">
          {/* Top row: mobile brand mark + language toggle */}
          <div className="flex items-center justify-between gap-3 mb-7 md:mb-6">
            <div className="flex md:hidden items-center gap-2.5 min-w-0">
              <img
                src="/assets/logo.png"
                alt="A POLO PHARMACY logo"
                className="h-9 w-auto object-contain shrink-0 mix-blend-multiply"
              />
              <div className="min-w-0">
                <div className="font-display font-bold text-base tracking-[-0.015em] text-ink leading-tight truncate">
                  A POLO PHARMACY
                </div>
                <div className="text-[11px] font-bold text-brand-red truncate">
                  {t("Inventory & Counter Admin", "स्टॉक और काउंटर एडमिन")}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleLang}
              className="ml-auto inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full bg-white border border-[#d6ccd2] text-xs font-bold text-ink hover:bg-paper transition cursor-pointer shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isHindi ? "English" : "हिन्दी"}</span>
            </button>
          </div>

          {/* Form body */}
          <div className="my-auto w-full max-w-[380px] mx-auto md:mx-0">
            <div className="inline-flex items-center gap-1.5 text-[#146745] text-xs font-bold tracking-[0.08em] uppercase mb-3">
              <ShieldCheck className="w-5 h-5" />
              <span>{t("Staff Access", "स्टाफ़ एक्सेस")}</span>
            </div>

            <h1 className="font-display text-[2.15rem] sm:text-[2.4rem] font-bold tracking-[-0.04em] text-ink leading-[1.08]">
              {t("Welcome back", "स्वागत है")}
              <span className="text-coral">.</span>
            </h1>
            <p className="text-sm sm:text-[0.95rem] text-muted mt-2 mb-7">
              {t(
                "Sign in to manage stock and sales.",
                "स्टॉक और बिक्री प्रबंधन के लिए लॉग इन करें।",
              )}
            </p>

            <ErrorBanner error={serverError} className="mb-4" />

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-bold text-ink mb-1.5"
                >
                  {t("Email address", "ईमेल पता")}
                </label>
                <div className="relative">
                  <Mail className="w-[18px] h-[18px] text-[#5c5060] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder={t("Enter your email", "अपना ईमेल लिखें")}
                    aria-invalid={Boolean(errors.email)}
                    className="w-full min-h-12 rounded-xl border border-[#cfc5ca] bg-white pl-11 pr-4 text-sm text-ink placeholder:text-[#867b86] focus:border-coral-btn focus:outline-none focus:ring-2 focus:ring-coral/25 transition"
                    {...register("email")}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs font-bold text-brand-red mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-bold text-ink mb-1.5"
                >
                  {t("Password", "पासवर्ड")}
                </label>
                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-[#5c5060] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder={t("Enter your password", "अपना पासवर्ड लिखें")}
                    aria-invalid={Boolean(errors.password)}
                    className="w-full min-h-12 rounded-xl border border-[#cfc5ca] bg-white pl-11 pr-11 text-sm text-ink placeholder:text-[#867b86] focus:border-coral-btn focus:outline-none focus:ring-2 focus:ring-coral/25 transition"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? t("Hide password", "पासवर्ड छिपाएँ")
                        : t("Show password", "पासवर्ड दिखाएँ")
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg grid place-items-center text-[#5c5060] hover:bg-paper cursor-pointer transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-[18px] h-[18px]" />
                    ) : (
                      <Eye className="w-[18px] h-[18px]" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-bold text-brand-red mt-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="coral"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full !rounded-2xl min-h-12 text-base shadow-[0_8px_20px_rgba(217,66,53,0.25)]"
                >
                  <span>{t("Sign in", "लॉग इन करें")}</span>
                  {!isSubmitting && <ArrowRight className="w-[18px] h-[18px]" />}
                </Button>
              </div>
            </form>

            <p className="text-center text-xs text-muted mt-6">
              {t(
                "Need access? Ask your store administrator.",
                "एक्सेस चाहिए? अपने स्टोर एडमिनिस्ट्रेटर से संपर्क करें।",
              )}
            </p>
          </div>

          <div className="md:hidden flex items-center justify-center gap-1.5 text-xs font-medium text-muted mt-6 pt-4 border-t border-line">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t(
                "Alipur Bazar, Kadipur, Sultanpur",
                "अलीपुर बाज़ार, कादीपुर, सुल्तानपुर",
              )}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
