"use client";

import type { ReactNode } from "react";
import { Check, Lightbulb, X } from "lucide-react";
import { art } from "@/components/game/Art";

/**
 * The cat explorer answering the player right where the feedback is read: a full pose beside a speech
 * bubble that carries the verdict. Right shows the cheer, a miss the "oops", a shown answer the teacher.
 * The HUD avatar above is too small to read a face at a glance, so the reaction lives here, big.
 */
export type CatTone = "correct" | "assisted" | "wrong" | "revealed";

const POSE: Record<CatTone, string> = { correct: "cat-cheer", assisted: "cat-cheer", wrong: "cat-oops", revealed: "cat-teacher" };

export function CatVerdict({ tone, children, lang }: { tone: CatTone; children: ReactNode; lang?: string }) {
  const Icon = tone === "correct" || tone === "assisted" ? Check : tone === "revealed" ? Lightbulb : X;
  return (
    <div className={`cv cv--${tone}`} role="status">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art(POSE[tone])} alt="" aria-hidden draggable={false} className="cv__cat" />
      <p className="cv__bubble" lang={lang}>
        <span data-fx-mark className="cv__mark" aria-hidden>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">{children}</span>
      </p>
    </div>
  );
}
