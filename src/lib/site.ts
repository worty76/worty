/** Canonical site URL — override with NEXT_PUBLIC_SITE_URL if the domain changes */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://worty.id.vn";

export const SITE_NAME = "Le Thanh Dat";

/** archived first version of the site (the `v1` git branch) */
export const OLD_SITE_URL = process.env.NEXT_PUBLIC_OLD_SITE_URL ?? "https://v1.worty.id.vn";

export const SITE_DESCRIPTION =
  "Blog and portfolio of Le Thanh Dat (Dat) — a Go developer writing about backend engineering, projects, music, and the journey of getting a little better every day.";

/** flip to true to bring back the /journey page and its homepage button */
export const JOURNEY_ENABLED = false;

/** flip to true to bring back the display hall (/systems) homepage button */
export const DISPLAY_HALL_ENABLED = false;

const NON_ARTICLE_SEGMENTS = new Set([
  "admin",
  "api",
  "bucket-list",
  "gallery",
  "journey",
  "music",
  "projects",
  "support",
  "systems",
  "timeline",
  "unsubscribe",
]);

/** True on individual blog article routes (`/[id]`) where quiet reading mode applies */
export function isBlogArticlePath(pathname: string | null): boolean {
  if (!pathname || pathname === "/") return false;
  const segments = pathname.split("/").filter(Boolean);
  return segments.length === 1 && !NON_ARTICLE_SEGMENTS.has(segments[0]);
}
