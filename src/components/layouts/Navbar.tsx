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
} from "@fortawesome/free-solid-svg-icons";
import { usePathname } from "next/navigation";
import { useTheme } from "@/context/theme-context";

const NAV_LINKS = [
  { href: "/gallery", icon: faImages, label: "Gallery" },
  { href: "/projects", icon: faCode, label: "Projects" },
  { href: "/bucket-list", icon: faList, label: "Bucket List" },
  { href: "/support", icon: faHandshakeAngle, label: "Support" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { isReversed, toggleTheme } = useTheme();
  const isHome = pathname === "/";

  return (
    <nav
      aria-label="Primary navigation"
      className="w-full relative z-20 pt-4 pb-2"
    >
      <div className="w-[95%] max-w-[1100px] mx-auto px-5 flex items-center justify-between gap-3">
        {/* Left: Theme toggle + Home brand mark */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="mg-nav-btn w-10 px-0 group"
            aria-label={isReversed ? "Switch to dark ink theme" : "Switch to paper light theme"}
            title={isReversed ? "Dark theme" : "Light theme"}
          >
            <FontAwesomeIcon
              icon={isReversed ? faMoon : faSun}
              className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12"
            />
          </button>

          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={`mg-nav-btn px-3.5 ${isHome ? "is-active" : ""}`}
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
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                aria-label={link.label}
                title={link.label}
                className={`mg-nav-btn w-10 px-0 sm:w-auto sm:px-3.5 ${
                  active ? "is-active" : ""
                }`}
              >
                <FontAwesomeIcon icon={link.icon} className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
