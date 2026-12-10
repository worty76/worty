"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { isBlogArticlePath } from "@/lib/site";

/**
 * Living distributed-systems schematic background (ink-on-paper edition).
 *
 * Replaces a generic constellation mesh with an engineering-notebook / manga
 * schematic:
 * - Whisper-quiet blueprint dot grid on paper
 * - Ink-framed square & diamond service nodes (matching .mg-panel / .mg-section)
 * - 45-degree chamfered schematic routes (PCB / architecture-diagram feel)
 * - Traveling request packets with ink tails, chaos-monkey node outages with
 *   automatic rerouting, and hover/click inspection brackets
 *
 * Readability first: fades down behind the reading column, blooms cleanly in
 * open margins, pauses when the tab is hidden, syncs with theme flips, and
 * renders a single crisp schematic frame under prefers-reduced-motion.
 */

type RGB = { r: number; g: number; b: number };

interface Node {
  x: number;
  y: number;
  bx: number;
  by: number;
  size: number;
  kind: "box" | "diamond";
  ph: number;
  load: number;
  down: number; // seconds left offline (0 = healthy)
  heal: number; // 0..1 pulse when it recovers
  label: string | null;
  nbrs: number[];
  fade: number; // 0..1 visibility (reading-column fade)
}

interface Packet {
  from: number;
  to: number;
  t: number;
  speed: number;
  hops: number;
  req: boolean; // user-triggered (brighter)
  dropped: number; // >0 while fizzling out
}

interface Ripple {
  x: number;
  y: number;
  age: number; // 0..1
}

const LABELS = [
  "api-gw", "grpc", "raft", "etcd", "nats", "redis", "postgres", "kafka",
  "worker", "auth", "orders", "events", "cache", "queue", "metrics", "cron",
  "ws-hub", "ledger", "search", "notify",
];

const MOUSE_R = 190;

/**
 * Computes a 45-degree chamfered polyline (3 points: A -> elbow -> B)
 * so links look like a clean architecture diagram / PCB schematic.
 */
function chamferElbow(ax: number, ay: number, bx: number, by: number): [number, number] {
  const dx = bx - ax;
  const dy = by - ay;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  if (adx > ady) {
    // horizontal then 45-deg diagonal
    const straight = adx - ady;
    return [ax + Math.sign(dx) * straight, ay];
  } else {
    // vertical then 45-deg diagonal
    const straight = ady - adx;
    return [ax, ay + Math.sign(dy) * straight];
  }
}

/** Evaluates a point at normalized distance t (0..1) along A -> E -> B */
function pointOnChamfer(
  ax: number,
  ay: number,
  ex: number,
  ey: number,
  bx: number,
  by: number,
  t: number
): [number, number] {
  const d1 = Math.hypot(ex - ax, ey - ay);
  const d2 = Math.hypot(bx - ex, by - ey);
  const total = d1 + d2;
  if (total < 1e-4) return [ax, ay];
  const dist = t * total;
  if (dist <= d1 && d1 > 0) {
    const u = dist / d1;
    return [ax + (ex - ax) * u, ay + (ey - ay) * u];
  }
  const u = d2 > 0 ? (dist - d1) / d2 : 1;
  return [ex + (bx - ex) * u, ey + (by - ey) * u];
}

export function NetworkBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const quietMode = isBlogArticlePath(pathname);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Quiet reading mode on blog articles: render only a calm static dot grid
    if (quietMode) {
      let inkRgb: RGB = { r: 221, g: 198, b: 182 };
      const readInk = () => {
        const c = getComputedStyle(document.documentElement)
          .getPropertyValue("--primary-text-rgb")
          .trim()
          .split(/\s+/)
          .map(Number);
        if (c.length === 3 && c.every((n) => !Number.isNaN(n))) {
          inkRgb = { r: c[0], g: c[1], b: c[2] };
        }
      };
      const drawQuietPaper = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const step = 32;
        ctx.fillStyle = `rgba(${inkRgb.r},${inkRgb.g},${inkRgb.b},0.05)`;
        for (let y = step / 2; y < h; y += step) {
          for (let x = step / 2; x < w; x += step) {
            ctx.fillRect(x, y, 1.2, 1.2);
          }
        }
      };

      readInk();
      drawQuietPaper();

      const themeObserver = new MutationObserver(() => {
        readInk();
        drawQuietPaper();
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-style"],
      });
      window.addEventListener("resize", drawQuietPaper);
      return () => {
        themeObserver.disconnect();
        window.removeEventListener("resize", drawQuietPaper);
      };
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motion.matches;
    let raf = 0;
    let w = 0;
    let h = 0;
    let last = 0;
    let time = 0;
    let nextFail = 6.5;
    let spawnAcc = 0;
    let inkRgb: RGB = { r: 221, g: 198, b: 182 };
    let paperRgb: RGB = { r: 38, g: 34, b: 35 };
    const mouse = { x: -9999, y: -9999 };
    let nodes: Node[] = [];
    let packets: Packet[] = [];
    let ripples: Ripple[] = [];

    const readTheme = () => {
      const style = getComputedStyle(document.documentElement);
      const parse = (prop: string, fallback: RGB): RGB => {
        const c = style
          .getPropertyValue(prop)
          .trim()
          .split(/\s+/)
          .map(Number);
        return c.length === 3 && c.every((n) => !Number.isNaN(n))
          ? { r: c[0], g: c[1], b: c[2] }
          : fallback;
      };
      inkRgb = parse("--primary-text-rgb", inkRgb);
      paperRgb = parse("--primary-bg-rgb", paperRgb);
    };

    const ink = (a: number) => `rgba(${inkRgb.r},${inkRgb.g},${inkRgb.b},${a.toFixed(3)})`;
    const paper = (a: number) => `rgba(${paperRgb.r},${paperRgb.g},${paperRgb.b},${a.toFixed(3)})`;

    /**
     * Softly fades behind the left-aligned reading column (~680px wide inside
     * the 1100px frame), while letting the right open space & outer margins
     * stay crisp and legible.
     */
    const fadeAt = (x: number, y: number) => {
      if (w < 768) return 0.36;
      const containerW = Math.min(w * 0.95, 1100);
      const containerLeft = (w - containerW) / 2;
      // Prose lives on the left ~680px of the container
      const proseLeft = containerLeft + 10;
      const proseRight = Math.min(containerLeft + 710, containerLeft + containerW - 40);
      const inY = y > 70 && y < h - 40;
      if (!inY) return 0.55;
      if (x >= proseLeft && x <= proseRight) return 0.22;
      const dist = x < proseLeft ? proseLeft - x : x - proseRight;
      return 0.22 + 0.78 * Math.min(1, dist / 140);
    };

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Jittered architectural grid
      const cell = w < 640 ? 124 : 158;
      const cols = Math.ceil(w / cell) + 1;
      const rows = Math.ceil(h / cell) + 1;
      nodes = [];
      let li = 0;

      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          if (Math.random() < 0.2) continue;
          const bx = (cx - 0.2 + Math.random() * 0.72) * cell;
          const by = (cy - 0.2 + Math.random() * 0.72) * cell;
          const fade = fadeAt(bx, by);
          const isHub = Math.random() < 0.28;
          nodes.push({
            x: bx,
            y: by,
            bx,
            by,
            size: isHub ? 5.2 : 3.6,
            kind: isHub ? "diamond" : "box",
            ph: Math.random() * Math.PI * 2,
            load: 0,
            down: 0,
            heal: 0,
            label:
              fade > 0.72 && w >= 960 && Math.random() < 0.42
                ? LABELS[li++ % LABELS.length]
                : null,
            nbrs: [],
            fade,
          });
        }
      }

      // Wire each service to its 2–3 nearest neighbours
      const maxD = cell * 1.85;
      nodes.forEach((n, i) => {
        const near = nodes
          .map((m, j) => ({ j, d: Math.hypot(m.bx - n.bx, m.by - n.by) }))
          .filter((o) => o.j !== i && o.d < maxD)
          .sort((a, b) => a.d - b.d)
          .slice(0, 2 + (Math.random() < 0.35 ? 1 : 0));
        near.forEach(({ j }) => {
          if (!n.nbrs.includes(j)) n.nbrs.push(j);
          if (!nodes[j].nbrs.includes(i)) nodes[j].nbrs.push(i);
        });
      });

      packets = [];
      ripples = [];
    };

    const healthyNbr = (at: number, avoid: number) => {
      const opts = nodes[at].nbrs.filter((j) => j !== avoid && nodes[j].down <= 0);
      return opts.length ? opts[Math.floor(Math.random() * opts.length)] : -1;
    };

    const spawn = (from: number, req = false, to = -1) => {
      if (nodes[from].down > 0) return;
      const dest = to >= 0 ? to : healthyNbr(from, -1);
      if (dest < 0) return;
      const dist = Math.max(48, Math.hypot(nodes[dest].bx - nodes[from].bx, nodes[dest].by - nodes[from].by));
      packets.push({
        from,
        to: dest,
        t: 0,
        speed: (req ? 220 : 88 + Math.random() * 64) / dist,
        hops: req ? 3 : 1 + Math.floor(Math.random() * 3),
        req,
        dropped: 0,
      });
    };

    const update = (dt: number) => {
      time += dt;

      for (const n of nodes) {
        n.x = n.bx + Math.sin(time * 0.22 + n.ph) * 3.5;
        n.y = n.by + Math.cos(time * 0.18 + n.ph) * 3.5;
        n.load = Math.max(0, n.load - dt * 1.5);
        n.heal = Math.max(0, n.heal - dt * 0.85);
        if (n.down > 0) {
          n.down -= dt;
          if (n.down <= 0) n.heal = 1;
        }
      }

      // Click shockwave ripples
      ripples = ripples
        .map((r) => ({ ...r, age: r.age + dt * 1.5 }))
        .filter((r) => r.age < 1);

      // Chaos monkey: occasionally take a service offline so traffic reroutes
      nextFail -= dt;
      if (nextFail <= 0 && nodes.length) {
        nextFail = 7 + Math.random() * 8;
        const n = nodes[Math.floor(Math.random() * nodes.length)];
        if (n.down <= 0) n.down = 3.5 + Math.random() * 2.2;
      }

      // Ambient traffic
      spawnAcc += dt * Math.min(11, nodes.length * 0.1);
      while (spawnAcc > 1) {
        spawnAcc -= 1;
        if (packets.length < 55 && nodes.length) {
          spawn(Math.floor(Math.random() * nodes.length));
        }
      }

      // Advance packets
      const next: Packet[] = [];
      for (const p of packets) {
        if (p.dropped > 0) {
          p.dropped -= dt * 2.2;
          if (p.dropped > 0) next.push(p);
          continue;
        }
        p.t += p.speed * dt;
        if (p.t < 1) {
          next.push(p);
          continue;
        }
        const at = nodes[p.to];
        if (at.down > 0) {
          p.t = 1;
          p.dropped = 1;
          next.push(p);
          continue;
        }
        at.load = Math.min(1, at.load + (p.req ? 1 : 0.72));
        if (p.hops > 1) {
          const nx = healthyNbr(p.to, p.from);
          if (nx >= 0) {
            const d = Math.max(48, Math.hypot(nodes[nx].bx - at.bx, nodes[nx].by - at.by));
            next.push({
              ...p,
              from: p.to,
              to: nx,
              t: 0,
              hops: p.hops - 1,
              speed: (p.req ? 220 : 88 + Math.random() * 64) / d,
            });
          }
        }
      }
      packets = next;
    };

    const drawDotGrid = () => {
      const step = 32;
      ctx.fillStyle = ink(0.055);
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          ctx.fillRect(x, y, 1.2, 1.2);
        }
      }
    };

    const drawBracket = (x: number, y: number, half: number, alpha: number) => {
      const leg = 4.5;
      ctx.strokeStyle = ink(alpha);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      // top-left
      ctx.moveTo(x - half, y - half + leg);
      ctx.lineTo(x - half, y - half);
      ctx.lineTo(x - half + leg, y - half);
      // top-right
      ctx.moveTo(x + half - leg, y - half);
      ctx.lineTo(x + half, y - half);
      ctx.lineTo(x + half, y - half + leg);
      // bottom-right
      ctx.moveTo(x + half, y + half - leg);
      ctx.lineTo(x + half, y + half);
      ctx.lineTo(x + half - leg, y + half);
      // bottom-left
      ctx.moveTo(x - half + leg, y + half);
      ctx.lineTo(x - half, y + half);
      ctx.lineTo(x - half, y + half - leg);
      ctx.stroke();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle engineering-notebook dot grid
      drawDotGrid();

      const glowAt = (x: number, y: number) =>
        Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / MOUSE_R);

      // Find closest node to cursor for subtle inspection bracket
      let hoveredIdx = -1;
      let hoverDist = 110;
      if (mouse.x > -9000) {
        for (let i = 0; i < nodes.length; i++) {
          const d = Math.hypot(nodes[i].x - mouse.x, nodes[i].y - mouse.y);
          if (d < hoverDist) {
            hoverDist = d;
            hoveredIdx = i;
          }
        }
      }

      // 2. 45-degree chamfered schematic links
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (const j of a.nbrs) {
          if (j < i) continue;
          const b = nodes[j];
          const [ex, ey] = chamferElbow(a.x, a.y, b.x, b.y);
          const g = Math.max(
            glowAt((a.x + b.x) / 2, (a.y + b.y) / 2),
            hoveredIdx === i || hoveredIdx === j ? 0.55 : 0
          );
          const dead = a.down > 0 || b.down > 0;
          const alpha = (0.085 + g * 0.28) * Math.min(a.fade, b.fade) * (dead ? 0.45 : 1);
          ctx.strokeStyle = ink(alpha);
          ctx.setLineDash(dead ? [3, 4] : []);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(ex, ey);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);

      // 3. Traveling request packets along chamfered routes
      for (const p of packets) {
        const a = nodes[p.from];
        const b = nodes[p.to];
        const [ex, ey] = chamferElbow(a.x, a.y, b.x, b.y);
        const f = Math.min(a.fade, b.fade);
        const [x, y] = pointOnChamfer(a.x, a.y, ex, ey, b.x, b.y, p.t);

        if (p.dropped > 0) {
          const s = 3 + (1 - p.dropped) * 5;
          ctx.strokeStyle = ink(0.55 * p.dropped * f);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x - s, y - s);
          ctx.lineTo(x + s, y + s);
          ctx.moveTo(x + s, y - s);
          ctx.lineTo(x - s, y + s);
          ctx.stroke();
          continue;
        }

        const tailT = Math.max(0, p.t - 0.16);
        const [tx, ty] = pointOnChamfer(a.x, a.y, ex, ey, b.x, b.y, tailT);
        const grad = ctx.createLinearGradient(tx, ty, x, y);
        grad.addColorStop(0, ink(0));
        grad.addColorStop(1, ink((p.req ? 0.85 : 0.46) * f));
        ctx.strokeStyle = grad;
        ctx.lineWidth = p.req ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        // If head and tail straddle the elbow, bend the trail cleanly through it
        const d1 = Math.hypot(ex - a.x, ey - a.y);
        const total = d1 + Math.hypot(b.x - ex, b.y - ey);
        const elbowT = total > 0 ? d1 / total : 0;
        if (tailT < elbowT && p.t > elbowT) {
          ctx.lineTo(ex, ey);
        }
        ctx.lineTo(x, y);
        ctx.stroke();

        // Crisp square ink packet head
        const s = p.req ? 4 : 2.8;
        ctx.fillStyle = ink((p.req ? 0.95 : 0.68) * f);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }

      // 4. Click ripples (dashed manga ink ring)
      for (const r of ripples) {
        const radius = 10 + r.age * 52;
        ctx.strokeStyle = ink((1 - r.age) * 0.38);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // 5. Ink-framed service nodes (squares & diamonds)
      ctx.font = '600 10px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const g = glowAt(n.x, n.y);
        const isHovered = i === hoveredIdx;
        const f = n.fade;

        if (n.down > 0) {
          const blink = 0.5 + 0.5 * Math.sin(time * 7);
          const s = n.size + 2.5;
          ctx.strokeStyle = ink((0.25 + 0.25 * blink) * f);
          ctx.lineWidth = 1.2;
          ctx.setLineDash([2, 2]);
          ctx.strokeRect(n.x - s, n.y - s, s * 2, s * 2);
          ctx.setLineDash([]);
        } else {
          const half = n.size + n.load * 1.1 + (isHovered ? 1.2 : 0);
          const borderAlpha = (0.32 + n.load * 0.45 + g * 0.42) * f;

          // Paper fill so schematic lines tuck cleanly behind each node
          ctx.fillStyle = paper(0.92);
          ctx.strokeStyle = ink(borderAlpha);
          ctx.lineWidth = 1.3;

          if (n.kind === "diamond") {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y - half);
            ctx.lineTo(n.x + half, n.y);
            ctx.lineTo(n.x, n.y + half);
            ctx.lineTo(n.x - half, n.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(n.x - half, n.y - half, half * 2, half * 2);
            ctx.strokeRect(n.x - half, n.y - half, half * 2, half * 2);
          }

          // Inner ink core dot
          const core = 1.3 + n.load * 1.1;
          ctx.fillStyle = ink((0.45 + n.load * 0.5 + g * 0.4) * f);
          ctx.fillRect(n.x - core, n.y - core, core * 2, core * 2);

          // Load pulse: crisp expanding square/diamond frame
          if (n.load > 0.06) {
            const pHalf = half + (1 - n.load) * 11;
            ctx.strokeStyle = ink(n.load * 0.28 * f);
            ctx.lineWidth = 1;
            ctx.strokeRect(n.x - pHalf, n.y - pHalf, pHalf * 2, pHalf * 2);
          }

          // Recovery pulse
          if (n.heal > 0) {
            const hHalf = half + (1 - n.heal) * 20;
            ctx.strokeStyle = ink(n.heal * 0.42 * f);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y - hHalf);
            ctx.lineTo(n.x + hHalf, n.y);
            ctx.lineTo(n.x, n.y + hHalf);
            ctx.lineTo(n.x - hHalf, n.y);
            ctx.closePath();
            ctx.stroke();
          }
        }

        // Hover inspection bracket
        if (isHovered && f > 0.2) {
          drawBracket(n.x, n.y, n.size + 7, 0.55 * Math.max(f, 0.5));
        }

        // Crisp monospace service tag in open margins
        if (n.label) {
          const text = n.down > 0 ? `${n.label} ✕` : n.label;
          const labelAlpha = (n.down > 0 ? 0.34 : 0.22 + g * 0.42 + (isHovered ? 0.25 : 0)) * f;
          ctx.fillStyle = ink(labelAlpha);
          ctx.fillText(text, n.x + n.size + 7, n.y + 3.5);
        }
      }
    };

    const loop = (now: number) => {
      if (document.hidden) {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      update(dt);
      draw();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      build();
      if (reduced) {
        draw();
      } else {
        for (let i = 0; i < 80; i++) update(1 / 30);
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    let resizeT: ReturnType<typeof setTimeout> | null = null;
    let lastW = window.innerWidth;
    const onResize = () => {
      if (Math.abs(window.innerWidth - lastW) < 2 && Math.abs(window.innerHeight - h) < 160) {
        h = window.innerHeight;
        return;
      }
      lastW = window.innerWidth;
      if (resizeT) clearTimeout(resizeT);
      resizeT = setTimeout(start, 150);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const onDown = (e: PointerEvent) => {
      if (reduced || !nodes.length) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("a,button,input,textarea,select,[role=button]")) return;
      let best = -1;
      let bd = Infinity;
      nodes.forEach((n, i) => {
        const d = Math.hypot(n.x - e.clientX, n.y - e.clientY);
        if (d < bd && n.down <= 0) {
          bd = d;
          best = i;
        }
      });
      if (best < 0 || bd > 260) return;
      nodes[best].load = 1;
      ripples.push({ x: nodes[best].x, y: nodes[best].y, age: 0 });
      nodes[best].nbrs.forEach((j) => spawn(best, true, j));
    };

    const onMotion = () => {
      reduced = motion.matches;
      start();
    };

    readTheme();
    const themeObserver = new MutationObserver(() => {
      readTheme();
      if (reduced) draw();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-style"],
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("blur", onLeave);
    motion.addEventListener("change", onMotion);
    start();

    return () => {
      cancelAnimationFrame(raf);
      if (resizeT) clearTimeout(resizeT);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
      motion.removeEventListener("change", onMotion);
      themeObserver.disconnect();
    };
  }, [quietMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="site-bg pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
}
