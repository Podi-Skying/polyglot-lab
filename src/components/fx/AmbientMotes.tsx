"use client";

import { useEffect, useRef, useState } from "react";
import { fxLevel, useFxChoice } from "@/lib/fx";

type Mote = { x: number; y: number; r: number; vx: number; vy: number; depth: number; hue: "gold" | "blue"; phase: number; glint: number };

/** Three depths: far ones are smaller, dimmer and slower, so the layer reads as depth, not noise. */
const DEPTHS = [0.35, 0.65, 1] as const;

/** Few motes: phones get the fewest. */
const countFor = (w: number) => (w < 640 ? 12 : w < 1100 ? 22 : 32);

/**
 * Slow dust behind the home page and the world map, on one canvas: gold motes and faint blue sparks in three
 * depths, with a rare soft glimmer on a distant mote (a halo that fades in and out, never a flash).
 * About 30 frames a second, fewer motes and 1x resolution on phones, paused while the tab is hidden, and
 * off when effects are reduced, including when the system's reduced-motion setting changes while open.
 * It sits behind all content (pointer-events none, -z-10) and never covers text, buttons or cards.
 */
export function AmbientMotes({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const choice = useFxChoice();
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const on = () => setSystemReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || systemReduced || fxLevel() === "reduced") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0;
    let h = 0;
    let motes: Mote[] = [];
    const make = (): Mote => {
      const roll = Math.random();
      const depth = roll < 0.5 ? DEPTHS[0] : roll < 0.85 ? DEPTHS[1] : DEPTHS[2];
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: (0.6 + Math.random() * 1.1) * (0.6 + depth * 0.7),
        vx: (Math.random() - 0.5) * 4 * depth,
        vy: -(2 + Math.random() * 5) * depth,
        depth,
        hue: Math.random() < 0.68 ? "gold" : "blue",
        phase: Math.random() * Math.PI * 2,
        glint: 0,
      };
    };
    // Resizing (a phone's address bar showing or hiding while scrolling) keeps the motes where they are,
    // scaled to the new size, and only adds or drops a few: no reshuffle, no flicker.
    const resize = () => {
      const nw = canvas.clientWidth;
      const nh = canvas.clientHeight;
      const dpr = nw < 640 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w && h) {
        for (const m of motes) {
          m.x *= nw / w;
          m.y *= nh / h;
        }
      }
      w = nw;
      h = nh;
      const count = countFor(w);
      motes = motes.length > count ? motes.slice(0, count) : [...motes, ...Array.from({ length: count - motes.length }, make)];
    };
    resize();

    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = now - last;
      if (dt < 33) return; // ~30 fps is plenty for drifting dust
      last = now;
      const s = Math.min(dt, 100) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx * s;
        m.y += m.vy * s;
        m.phase += s * (0.6 + m.depth);
        if (m.y < -10) Object.assign(m, make(), { y: h + 10 });
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        const twinkle = 0.55 + 0.45 * Math.sin(m.phase);
        const alpha = (0.12 + 0.28 * m.depth) * twinkle;
        const rgb = m.hue === "gold" ? "235,201,143" : "156,195,224";
        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb},${m.hue === "gold" ? alpha : alpha * 0.85})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        // Occasional distant glimmer: only far motes, a soft halo rising and fading over ~2.5 s.
        if (m.depth < 0.5 && m.glint <= 0 && Math.random() < 0.0004) m.glint = 1;
        if (m.glint > 0) {
          m.glint -= s * 0.4;
          const g = Math.sin(Math.max(0, m.glint) * Math.PI) * 0.22;
          const halo = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 7);
          halo.addColorStop(0, `rgba(255,241,207,${g})`);
          halo.addColorStop(1, "rgba(255,241,207,0)");
          ctx.fillStyle = halo;
          ctx.fillRect(m.x - 7, m.y - 7, 14, 14);
        }
      }
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };
    if (!document.hidden) start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, w, h);
    };
  }, [choice, systemReduced]);

  return <canvas ref={ref} className={`pointer-events-none h-full w-full ${className}`} aria-hidden />;
}
