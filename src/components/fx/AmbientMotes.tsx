"use client";

import { useEffect, useRef } from "react";
import { fxLevel, useFxChoice } from "@/lib/fx";

type Mote = { x: number; y: number; r: number; vx: number; vy: number; depth: number; hue: "gold" | "blue"; phase: number; glint: number };

/**
 * Slow dust behind the home page and the world map, on one canvas: gold motes and faint blue sparks in three
 * depths (far ones smaller, dimmer, slower), with a rare soft glint. About 30 frames a second, fewer motes on
 * phones, paused while the tab is hidden, and off when effects are reduced. It sits behind all content.
 */
export function AmbientMotes({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const choice = useFxChoice();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || fxLevel() === "reduced") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let motes: Mote[] = [];
    const make = (): Mote => {
      const depth = Math.random() < 0.5 ? 0.35 : Math.random() < 0.7 ? 0.65 : 1;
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
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 640 ? 14 : w < 1100 ? 24 : 34;
      motes = Array.from({ length: count }, make);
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
        // A rare glint: one mote briefly brightens, never a flash.
        if (m.glint <= 0 && Math.random() < 0.0006) m.glint = 1;
        if (m.glint > 0) m.glint -= s * 0.8;
        const twinkle = 0.55 + 0.45 * Math.sin(m.phase);
        const alpha = (0.12 + 0.28 * m.depth) * twinkle + Math.max(0, m.glint) * 0.35;
        ctx.beginPath();
        ctx.fillStyle = m.hue === "gold" ? `rgba(235,201,143,${alpha})` : `rgba(156,195,224,${alpha * 0.85})`;
        ctx.arc(m.x, m.y, m.r + Math.max(0, m.glint) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      ctx.clearRect(0, 0, w, h);
    };
  }, [choice]);

  return <canvas ref={ref} className={`h-full w-full ${className}`} aria-hidden />;
}
