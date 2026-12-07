"use client";

export type BlogLang = "vi" | "en";

/** Crisp inline SVG Vietnam flag (renders identically across macOS, Windows, iOS, Android) */
export function FlagVN({ className = "w-4 h-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={`${className} shrink-0 rounded-[2px] block`}
    >
      <rect width="24" height="16" fill="#DA251D" />
      <polygon
        fill="#FFCD00"
        points="12,3.2 13.18,6.82 17,6.82 13.91,9.06 15.09,12.68 12,10.44 8.91,12.68 10.09,9.06 7,6.82 10.82,6.82"
      />
    </svg>
  );
}

/** Crisp inline SVG UK flag for English (renders identically across all OSes) */
export function FlagEN({ className = "w-4 h-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={`${className} shrink-0 rounded-[2px] block`}
    >
      <rect width="24" height="16" fill="#012169" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="3.2" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.8" />
      <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.8" />
    </svg>
  );
}

interface LanguageToggleProps {
  lang: BlogLang;
  onChange: (lang: BlogLang) => void;
  /** Compact shows EN / VI; full shows English / Tiếng Việt on sm+ screens */
  variant?: "compact" | "full";
  className?: string;
}

/**
 * Manga ink-on-paper segmented language switch for bilingual EN / VI articles.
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
      <button
        type="button"
        onClick={() => onChange("en")}
        aria-pressed={lang === "en"}
        title="Read in English"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] font-heading text-xs font-bold tracking-wide transition-colors duration-150 ${
          lang === "en"
            ? "secondary-color-bg primary-color-text"
            : "secondary-color-text opacity-65 hover:opacity-100"
        }`}
      >
        <FlagEN />
        {variant === "full" ? (
          <>
            <span className="sm:hidden">EN</span>
            <span className="hidden sm:inline">English</span>
          </>
        ) : (
          <span>EN</span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onChange("vi")}
        aria-pressed={lang === "vi"}
        title="Đọc bằng Tiếng Việt"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] font-heading text-xs font-bold tracking-wide transition-colors duration-150 ${
          lang === "vi"
            ? "secondary-color-bg primary-color-text"
            : "secondary-color-text opacity-65 hover:opacity-100"
        }`}
      >
        <FlagVN />
        {variant === "full" ? (
          <>
            <span className="sm:hidden">VI</span>
            <span className="hidden sm:inline">Tiếng Việt</span>
          </>
        ) : (
          <span>VI</span>
        )}
      </button>
    </div>
  );
}
