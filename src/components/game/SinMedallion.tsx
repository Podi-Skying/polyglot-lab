"use client";

import type { SinDef } from "@/data/realms";
import { art } from "./Art";

/** A round seal for a sin: the face of its boss, ringed in the sin's element colour. */
export function SinMedallion({ sin, dim, className = "" }: { sin: SinDef; dim?: boolean; className?: string }) {
  return (
    <span
      className={`relative inline-flex overflow-hidden rounded-full bg-[#0e1522] ${className}`}
      style={{
        boxShadow: dim ? "inset 0 0 0 1px rgba(255,255,255,0.12)" : `0 0 0 1.5px ${sin.color}, 0 0 16px -4px ${sin.color}`,
        filter: dim ? "grayscale(0.8) brightness(0.7)" : undefined,
      }}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art(`sin-${sin.id}`)} alt="" draggable={false} decoding="async" className="size-full object-cover select-none" />
    </span>
  );
}
