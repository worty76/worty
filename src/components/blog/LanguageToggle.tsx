"use client";

import { FaGlobe } from "react-icons/fa";

export type BlogLang = "vi" | "en";

interface LanguageToggleProps {
  lang: BlogLang;
  onChange: (lang: BlogLang) => void;
  /** Compact shows EN / VI; full shows English / Tiếng Việt on sm+ screens */
  variant?: "compact" | "full";
  className?: string;
}

/**
 * Manga ink-on-paper segmented language switch for bilingual EN / VI articles.
 * Uses a single framed control with inverted solid-ink active segment so it
 * reads clearly as an interactive switcher (distinct from category badges).
 */
export function LanguageToggle({
  lang,
  onChange,
  variant = "compact",
  className = "",
}: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label="Article language"
      className={`inline-flex items-center rounded-[4px] border-2 border-[rgb(var(--primary-text-rgb)_/_0.85)] primary-color-bg shadow-[2px_2px_0_rgb(var(--primary-text-rgb)_/_0.65)] p-0.5 gap-0.5 ${className}`}
    >
      <span
        aria-hidden="true"
        className="px-1.5 secondary-color-text opacity-55 flex items-center"
      >
        <FaGlobe size={11} />
      </span>

      <button
        type="button"
        onClick={() => onChange("en")}
        aria-pressed={lang === "en"}
        title="Read in English"
        className={`px-2.5 py-1 rounded-[2px] font-heading text-xs font-bold tracking-wide transition-colors duration-150 ${
          lang === "en"
            ? "secondary-color-bg primary-color-text"
            : "secondary-color-text opacity-60 hover:opacity-100"
        }`}
      >
        {variant === "full" ? (
          <>
            <span className="sm:hidden">EN</span>
            <span className="hidden sm:inline">English</span>
          </>
        ) : (
          "EN"
        )}
      </button>

      <button
        type="button"
        onClick={() => onChange("vi")}
        aria-pressed={lang === "vi"}
        title="Đọc bằng Tiếng Việt"
        className={`px-2.5 py-1 rounded-[2px] font-heading text-xs font-bold tracking-wide transition-colors duration-150 ${
          lang === "vi"
            ? "secondary-color-bg primary-color-text"
            : "secondary-color-text opacity-60 hover:opacity-100"
        }`}
      >
        {variant === "full" ? (
          <>
            <span className="sm:hidden">VI</span>
            <span className="hidden sm:inline">Tiếng Việt</span>
          </>
        ) : (
          "VI"
        )}
      </button>
    </div>
  );
}
