"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * Visual style of the whole site, independent of the light/dark theme.
 * "manga" is the original ink-on-paper look; "studio95" applies the Studio '95 design system.
 * Each visit (browser tab session) starts with a 50/50 coin flip done before paint by
 * retroBootScript() in layout.tsx; a manual switch is kept for the rest of that session.
 * Mirrored on <html data-style>.
 */
export type SiteStyle = "manga" | "studio95";

export const STYLE_STORAGE_KEY = "style-preference";

interface StyleContextType {
  siteStyle: SiteStyle;
  setSiteStyle: (style: SiteStyle) => void;
  toggleSiteStyle: () => void;
}

const StyleContext = createContext<StyleContextType | undefined>(undefined);

function applyStyle(style: SiteStyle) {
  const root = document.documentElement;
  root.classList.add("theme-transition");
  window.setTimeout(() => root.classList.remove("theme-transition"), 400);
  if (style === "studio95") root.setAttribute("data-style", "studio95");
  else root.removeAttribute("data-style");
}

export function StyleProvider({ children }: { children: ReactNode }) {
  const [siteStyle, setStyleState] = useState<SiteStyle>("manga");

  useEffect(() => {
    if (document.documentElement.getAttribute("data-style") === "studio95") {
      setStyleState("studio95");
    }
  }, []);

  const setSiteStyle = useCallback((style: SiteStyle) => {
    setStyleState(style);
    applyStyle(style);
    try {
      sessionStorage.setItem(STYLE_STORAGE_KEY, style);
    } catch {
      // storage unavailable (private mode): the choice lasts for this page only
    }
  }, []);

  const toggleSiteStyle = useCallback(() => {
    setSiteStyle(siteStyle === "studio95" ? "manga" : "studio95");
  }, [siteStyle, setSiteStyle]);

  return (
    <StyleContext.Provider value={{ siteStyle, setSiteStyle, toggleSiteStyle }}>
      {children}
    </StyleContext.Provider>
  );
}

export function useSiteStyle() {
  const ctx = useContext(StyleContext);
  if (!ctx) throw new Error("useSiteStyle must be used within a StyleProvider");
  return ctx;
}
