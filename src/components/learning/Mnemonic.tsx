"use client";

import { useState } from "react";
import { Lightbulb } from "lucide-react";
import { useI18n } from "@/i18n";
import type { Vocabulary } from "@/types";
import { setMnemonic } from "@/lib/db/learning";
import { realmGhost, realmSecondary } from "@/components/game/ui";

/**
 * A card's memory picture (Multiple Track Attack: Harry Lorayne's absurd association), shown and edited in
 * place. `prompt` replaces the title when it is offered after a miss.
 */
export function MnemonicField({ card, prompt, className = "" }: { card: Vocabulary; prompt?: string; className?: string }) {
  const { t } = useI18n();
  const G = t.learn.game;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(card.mnemonic ?? "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    await setMnemonic(card.id, text);
    setSaving(false);
    setEditing(false);
  };
  return (
    <div className={`rounded-xl bg-black/25 p-3 text-sm ${className}`}>
      <p className="flex items-center gap-1 text-xs text-muted">
        <Lightbulb className="size-3.5 text-[var(--gold)]" aria-hidden />
        {prompt && !card.mnemonic ? prompt : G.mnemonicTitle}
      </p>
      {editing ? (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <label className="sr-only" htmlFor={`mn-${card.id}`}>
            {G.mnemonicTitle}
          </label>
          <textarea
            id={`mn-${card.id}`}
            autoFocus
            rows={2}
            maxLength={300}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={G.mnemonicPh}
            className="w-full rounded-lg border border-white/15 bg-black/30 p-2 text-sm text-text placeholder:text-muted focus:border-[var(--primary)] focus:outline-none"
          />
          <div className="mt-2 flex gap-2">
            <button type="submit" disabled={saving} className={`${realmSecondary} flex-1`}>
              {G.mnemonicSave}
            </button>
            <button
              type="button"
              onClick={() => {
                setText(card.mnemonic ?? "");
                setEditing(false);
              }}
              className={realmGhost}
            >
              {G.mnemonicCancel}
            </button>
          </div>
        </form>
      ) : card.mnemonic ? (
        <div className="mt-1 flex items-start gap-2">
          <p className="flex-1 whitespace-pre-line">{card.mnemonic}</p>
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 shrink-0 rounded-full px-3 text-xs text-muted hover:bg-white/5 hover:text-text">
            {G.mnemonicEdit}
          </button>
        </div>
      ) : (
        <>
          {!prompt && <p className="mt-1 text-text/70">{G.mnemonicEmpty}</p>}
          <button type="button" onClick={() => setEditing(true)} className={`${realmGhost} mt-2`}>
            {G.mnemonicAdd}
          </button>
        </>
      )}
    </div>
  );
}
