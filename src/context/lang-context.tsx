"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type SiteLang = "en" | "vi";

interface LanguageContextValue {
  lang: SiteLang;
  setLang: (lang: SiteLang) => void;
  toggleLang: () => void;
}

const STORAGE_KEY = "blog-lang-preference";
const COOKIE_KEY = "worty-lang";
const VN_TIMEZONES = new Set(["Asia/Ho_Chi_Minh", "Asia/Saigon"]);

function readLangCookie(): SiteLang | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)worty-lang=(en|vi)(?:;|$)/);
  return match ? (match[1] as SiteLang) : null;
}

function writeLangCookie(next: SiteLang) {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_KEY}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

function detectVisitorLang(): SiteLang {
  // 1. Explicit saved user preference always wins
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "vi") return saved;
  } catch {
    // ignore storage errors
  }

  // 2. GeoIP / Accept-Language cookie set by middleware on Vercel or Cloudflare
  const fromCookie = readLangCookie();
  if (fromCookie) return fromCookie;

  // 3. Browser language list
  if (typeof navigator !== "undefined") {
    const langs =
      navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language];
    if (langs.some((l) => l?.toLowerCase().startsWith("vi"))) {
      return "vi";
    }
  }

  // 4. Vietnam timezone (catches Vietnamese devs using English browser UI)
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && VN_TIMEZONES.has(tz)) {
      return "vi";
    }
  } catch {
    // ignore Intl errors
  }

  // 5. Default to English for international visitors
  return "en";
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLang>("en");

  useEffect(() => {
    setLangState(detectVisitorLang());
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: SiteLang) => {
    setLangState(next);
    writeLangCookie(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: SiteLang = prev === "vi" ? "en" : "vi";
      writeLangCookie(next);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLang must be used within a LanguageProvider");
  }
  return ctx;
}
