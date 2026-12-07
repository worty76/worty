"use client";

import { SpriteMascot } from "./SpriteMascot";
import { useMascot } from "@/context/mascot-context";
import { usePathname } from "next/navigation";
import { isBlogArticlePath } from "@/lib/site";

export function MascotLayer() {
  const pathname = usePathname();
  const { characters, enabled } = useMascot();

  // Hide mascots on /admin, /journey, and blog articles for distraction-free reading
  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/journey") ||
    isBlogArticlePath(pathname)
  ) {
    return null;
  }

  const active = Object.values(characters).filter((c) => enabled[c.id]);

  return (
    <>
      {active.map((c, i) => (
        <SpriteMascot
          key={c.id}
          character={c}
          startX={40 + c.cellW + i * (c.cellW + 24)}
        />
      ))}
    </>
  );
}
