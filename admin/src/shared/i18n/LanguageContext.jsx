import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "bloom_admin_lang";
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage restrictions
    }
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      isHindi: lang === "hi",
      toggleLang: () => setLang((prev) => (prev === "hi" ? "en" : "hi")),
      t: (en, hi) => (lang === "hi" ? hi : en),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
