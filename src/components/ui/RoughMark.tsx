"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { annotate, annotationGroup } from "rough-notation";
import type { RoughAnnotation, RoughAnnotationType } from "rough-notation/lib/model";
import { useTheme } from "@/context/theme-context";

/**
 * Resolves the live theme ink color from CSS custom properties on :root.
 * Returns solid ink for strokes (underline/box/circle/bracket) or a soft
 * translucent ink wash for highlights so text stays legible in both themes.
 */
export function getThemeInkColor(alpha = 1): string {
  if (typeof window === "undefined") return "rgb(221, 198, 182)";
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--primary-text-rgb")
    .trim();
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 3) {
    return alpha < 1
      ? `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`
      : `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
  }
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--color-primary-text")
    .trim();
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface GroupEntry {
  order: number;
  annotation: RoughAnnotation;
}

interface RoughGroupContextValue {
  register: (order: number, annotation: RoughAnnotation) => () => void;
  version: number;
}

const RoughGroupContext = createContext<RoughGroupContextValue | null>(null);

/**
 * Coordinates child <RoughMark> annotations so they draw sequentially once
 * on page load, then stay in sync whenever the user toggles the theme.
 */
export function RoughGroup({
  children,
  delay = 320,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const { isReversed } = useTheme();
  const entriesRef = useRef<GroupEntry[]>([]);
  const [version, setVersion] = useState(0);
  const hasPlayedRef = useRef(false);

  const register = (order: number, annotation: RoughAnnotation) => {
    const entry = { order, annotation };
    entriesRef.current.push(entry);
    return () => {
      entriesRef.current = entriesRef.current.filter((e) => e !== entry);
    };
  };

  // Bump version when theme flips so children recreate their SVG with the new ink color
  useEffect(() => {
    setVersion((v) => v + 1);
  }, [isReversed]);

  useEffect(() => {
    const wait = hasPlayedRef.current ? 40 : delay;
    const timer = window.setTimeout(() => {
      const sorted = [...entriesRef.current]
        .sort((a, b) => a.order - b.order)
        .map((e) => e.annotation);

      if (sorted.length === 0) return;

      if (hasPlayedRef.current || prefersReducedMotion()) {
        sorted.forEach((a) => a.show());
      } else {
        const group = annotationGroup(sorted);
        group.show();
        hasPlayedRef.current = true;
      }
    }, wait);

    return () => window.clearTimeout(timer);
  }, [version, delay]);

  return (
    <RoughGroupContext.Provider value={{ register, version }}>
      {children}
    </RoughGroupContext.Provider>
  );
}

interface RoughMarkProps {
  children: React.ReactNode;
  type?: RoughAnnotationType;
  order?: number;
  strokeWidth?: number;
  padding?: number | [number, number] | [number, number, number, number];
  animationDuration?: number;
  iterations?: number;
  multiline?: boolean;
  /** Opacity of the ink stroke/fill (defaults to 0.16 for highlight, 0.85 for strokes) */
  alpha?: number;
  className?: string;
}

export function RoughMark({
  children,
  type = "underline",
  order = 0,
  strokeWidth = 1.6,
  padding = 2,
  animationDuration = 650,
  iterations = 2,
  multiline = true,
  alpha,
  className = "",
}: RoughMarkProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const groupCtx = useContext(RoughGroupContext);
  const { isReversed } = useTheme();

  const resolvedAlpha = alpha ?? (type === "highlight" ? 0.16 : 0.85);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const reduced = prefersReducedMotion();
    const annotation = annotate(el, {
      type,
      color: getThemeInkColor(resolvedAlpha),
      strokeWidth,
      padding,
      animationDuration: reduced ? 0 : animationDuration,
      animate: !reduced,
      iterations,
      multiline,
    });

    if (groupCtx) {
      const unregister = groupCtx.register(order, annotation);
      return () => {
        unregister();
        annotation.remove();
      };
    }

    const timer = window.setTimeout(() => annotation.show(), 200);
    return () => {
      window.clearTimeout(timer);
      annotation.remove();
    };
  }, [
    type,
    order,
    strokeWidth,
    padding,
    animationDuration,
    iterations,
    multiline,
    resolvedAlpha,
    isReversed,
    groupCtx,
  ]);

  return (
    <span ref={spanRef} className={className}>
      {children}
    </span>
  );
}
