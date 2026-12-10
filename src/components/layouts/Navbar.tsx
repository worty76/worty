"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHandshakeAngle,
  faImages,
  faSun,
  faMoon,
  faList,
  faCode,
  faPalette,
} from "@fortawesome/free-solid-svg-icons";
import { usePathname } from "next/navigation";
import { useTheme } from "@/context/theme-context";
import { useLang } from "@/context/lang-context";
import { useSiteStyle } from "@/context/style-context";
import { FlagEN, FlagVN } from "@/components/blog/LanguageToggle";

const NAV_LINKS = [
  // `color` is the Studio '95 category color for the link; the manga style ignores it
  { href: "/gallery", icon: faImages, en: "Gallery", vi: "Kỷ niệm", color: "rose" },
  { href: "/projects", icon: faCode, en: "Projects", vi: "Dự án", color: "amber" },
  { href: "/bucket-list", icon: faList, en: "Bucket List", vi: "Mục tiêu", color: "sage" },
  { href: "/support", icon: faHandshakeAngle, en: "Support", vi: "Ủng hộ", color: "lavender" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { isReversed, toggleTheme } = useTheme();
  const { lang, toggleLang } = useLang();
  const { siteStyle, toggleSiteStyle } = useSiteStyle();
  const isStudio = siteStyle === "studio95";
  const isHome = pathname === "/";

  return (
    <nav
      aria-label="Primary navigation"
      className="site-nav w-full relative z-20 pt-4 pb-2"
    >
      <div className="w-[95%] max-w-[1100px] mx-auto px-5 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Theme toggle + Global EN/VI toggle + Home brand mark */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSiteStyle}
            className="mg-nav-btn style-switch px-2.5 gap-1.5"
            aria-pressed={isStudio}
            aria-label={lang === "vi" ? "Phong cách Studio '95" : "Studio '95 style"}
            title={isStudio ? "Style: Studio '95" : "Style: Manga"}
          >
            <FontAwesomeIcon icon={faPalette} className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-mono text-xs font-bold uppercase tracking-wider">
              {isStudio ? "S'95" : "Manga"}
            </span>
          </button>

          {/* Studio '95 is a light-only style, so the dark/light switch is hidden there */}
          {!isStudio && (
          <button
            type="button"
            onClick={toggleTheme}
            className="mg-nav-btn w-10 px-0 group"
            aria-label={
              isReversed
                ? "Switch to dark ink theme"
                : "Switch to paper light theme"
            }
            title={isReversed ? "Dark theme" : "Light theme"}
          >
            <FontAwesomeIcon
              icon={isReversed ? faMoon : faSun}
              className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12"
            />
          </button>
          )}

          <button
            type="button"
            onClick={toggleLang}
            className="mg-nav-btn px-2.5 gap-1.5"
            aria-label={
              lang === "vi" ? "Switch site to English" : "Chuyển sang Tiếng Việt"
            }
            title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
          >
            {lang === "vi" ? <FlagVN /> : <FlagEN />}
            <span className="font-mono text-xs font-bold uppercase tracking-wider">
              {lang === "vi" ? "VI" : "EN"}
            </span>
          </button>

          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={`mg-nav-btn px-3 sm:px-3.5 ${isHome ? "is-active" : ""}`}
            aria-label="Home"
          >
            <span className="font-heading font-bold tracking-tight text-sm">
              worty
            </span>
          </Link>
        </div>

        {/* Right: Section navigation buttons */}
        <div className="flex items-center gap-2">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname?.startsWith(`${link.href}/`);
            const label = lang === "vi" ? link.vi : link.en;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                data-color={link.color}
                title={label}
                className={`mg-nav-btn w-10 px-0 md:w-auto md:px-3.5 ${
                  active ? "is-active" : ""
                }`}
              >
                <FontAwesomeIcon icon={link.icon} className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
