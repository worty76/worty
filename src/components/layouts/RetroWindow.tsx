"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/context/lang-context";

// Full-screen pages that bring their own chrome stay outside the window.
const BARE_ROUTES = ["/admin", "/journey", "/systems"];

const TITLES: Record<string, { en: string; vi: string }> = {
  "": { en: "Home", vi: "Trang chủ" },
  gallery: { en: "Gallery", vi: "Kỷ niệm" },
  projects: { en: "Projects", vi: "Dự án" },
  "bucket-list": { en: "Bucket List", vi: "Mục tiêu" },
  support: { en: "Support", vi: "Ủng hộ" },
  timeline: { en: "My Journey", vi: "Hành trình" },
  music: { en: "Favorite Music", vi: "Nhạc yêu thích" },
  unsubscribe: { en: "Unsubscribe", vi: "Hủy đăng ký" },
};

/**
 * Studio '95 window chrome around the page: striped title bar, close/zoom boxes and a
 * status bar showing the visit's retro palette. Purely decorative (aria-hidden).
 * In the manga style every part is display:none / display:contents, so the page
 * renders exactly as before.
 */
export function RetroWindow({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { lang } = useLang();
  const bare = BARE_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));

  useEffect(() => {
    const root = document.documentElement;
    if (bare) root.setAttribute("data-bare", "");
    else root.removeAttribute("data-bare");
  }, [bare]);

  if (bare) return <>{children}</>;

  const segment = pathname.split("/")[1] ?? "";
  const known = TITLES[segment];
  const page = known ? known[lang === "vi" ? "vi" : "en"] : lang === "vi" ? "Bài viết" : "Article";

  return (
    <div className="rw">
      <div className="rw-bar" aria-hidden="true">
        <span className="rw-box" />
        <span className="rw-title">worty — {page}</span>
        <span className="rw-box rw-zoom" />
      </div>
      <div className="rw-body">{children}</div>
      <div className="rw-status" aria-hidden="true">
        <span>worty.dev{pathname === "/" ? "" : pathname}</span>
        <span className="rw-palette" />
      </div>
    </div>
  );
}
