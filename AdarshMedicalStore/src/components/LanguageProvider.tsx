"use client";

import React, {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  readText as readTextHelper,
  t as translate,
  withLang as withLangHelper,
  type LangIndex,
} from "@/lib/pack";
import type { TextPair } from "@/data/store";

interface LanguageContextValue {
  lang: LangIndex;
  isHindi: boolean;
  t: (en: string, hi: string) => string;
  read: (value: TextPair | string) => string;
  href: (path: string) => string;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function SearchParamsLangSync({
  onChange,
}: {
  onChange: (lang: LangIndex) => void;
}) {
  const searchParams = useSearchParams();
  const nextLang: LangIndex = searchParams.get("lang") === "hi" ? 1 : 0;

  useEffect(() => {
    onChange(nextLang);
  }, [nextLang, onChange]);

  return null;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<LangIndex>(0);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = lang === 1 ? "hi" : "en";
  }, [lang]);

  const toggleLang = useCallback(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const nextLang: LangIndex = lang === 1 ? 0 : 1;
    if (nextLang === 1) {
      url.searchParams.set("lang", "hi");
    } else {
      url.searchParams.delete("lang");
    }
    setLang(nextLang);
    router.push(`${pathname}${url.search}${url.hash}`);
  }, [lang, pathname, router]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isHindi: lang === 1,
      t: (en: string, hi: string) => translate(lang, en, hi),
      read: (val: TextPair | string) => readTextHelper(val, lang),
      href: (path: string) => withLangHelper(path, lang),
      toggleLang,
    }),
    [lang, toggleLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      <Suspense fallback={null}>
        <SearchParamsLangSync onChange={setLang} />
      </Suspense>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
