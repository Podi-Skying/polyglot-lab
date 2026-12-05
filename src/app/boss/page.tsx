"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Circle, Swords, Wand2 } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { BOSSES, bossById, themeById } from "@/data/realms";
import { autoDeck, gateStatus, isDeckEligible, type GateRequirement, canFight } from "@/lib/cards/battle";
import { saveDeck, startBattle } from "@/lib/db/cards";
import { isSkill, type SkillId } from "@/lib/cards/combat";
import { SkillPicker } from "@/components/battle/CombatHud";
import { bossStory } from "@/data/bossStory";
import { useAppData } from "@/components/layout/AppProvider";
import { CardTile, Meter, RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { BossPortrait } from "@/components/game/Art";
import { useGameData } from "@/components/game/useGameData";

const SKILL_KEY = "pl-battle-skill";

export default function BossPage() {
  return (
    <Suspense>
      <BossGate />
    </Suspense>
  );
}

function BossGate() {
  const { t, locale } = useI18n();
  const N = useNames();
  const G = t.learn.game;
  const router = useRouter();
  // /boss/ with no id opens the first boss rather than a dead end.
  const boss = bossById(useSearchParams().get("id") ?? BOSSES[0].id);
  const theme = boss && themeById(boss.themeId);
  const { data, today, english } = useGameData();
  const { languages } = useAppData();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  // The skill for the next fight; the last one chosen in this browser is offered first.
  const [skill, setSkillState] = useState<SkillId>(() => {
    try {
      const v = localStorage.getItem(SKILL_KEY);
      return isSkill(v) ? v : "heart";
    } catch {
      return "heart";
    }
  });
  const setSkill = (s: SkillId) => {
    setSkillState(s);
    try {
      localStorage.setItem(SKILL_KEY, s);
    } catch {
      // storage blocked: the choice lasts for this page
    }
  };

  const cards = useMemo(() => (data && theme ? data.vocabulary.filter((v) => v.themeIds?.includes(theme.id)) : []), [data, theme]);
  const saved = data?.decks.find((d) => d.themeId === theme?.id);

  // Start from the saved deck, or an automatic one.
  useEffect(() => {
    if (!data || !boss || picked) return;
    const valid = new Set(cards.filter((c) => isDeckEligible(data.mastery.get(c.id))).map((c) => c.id));
    const fromSaved = saved?.cardIds.filter((id) => valid.has(id));
    setPicked(fromSaved?.length ? fromSaved : autoDeck(cards, data.mastery, boss.recommendedDeckSize));
  }, [data, boss, picked, saved, cards]);

  if (!boss || !theme) return <RealmFrame>{G.noRun}</RealmFrame>;
  const story = bossStory(boss.id, locale);
  if (!data || !picked) return <RealmFrame><Loading label={t.loading} /></RealmFrame>;

  const deckIds = picked;
  const gate = gateStatus(boss, cards, data.mastery, deckIds.length);
  const wins = data.battleRuns.filter((r) => r.bossId === boss.id && r.status === "victory").length;
  const req = (k: GateRequirement["key"]) => gate.requirements.find((r) => r.key === k)!;
  const languageId = english?.id ?? languages[0]?.id ?? "";

  const persist = async (ids: string[]) => {
    setPicked(ids);
    await saveDeck({ id: saved?.id, languageId, name: boss.nameZh, themeId: theme.id, cardIds: ids });
  };
  const toggle = (id: string) => {
    const has = deckIds.includes(id);
    if (!has && deckIds.length >= boss.recommendedDeckSize) return;
    void persist(has ? deckIds.filter((x) => x !== id) : [...deckIds, id]);
  };
  const begin = async () => {
    setBusy(true);
    try {
      const deckId = await saveDeck({ id: saved?.id, languageId, name: boss.nameZh, themeId: theme.id, cardIds: deckIds });
      const deck = { id: deckId, languageId, name: boss.nameZh, themeId: theme.id, cardIds: deckIds, createdAt: "", updatedAt: "" };
      const runId = await startBattle(boss, deck, today, undefined, skill);
      router.push(`/battle/?run=${runId}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <RealmFrame>
      <Link href="/world/" className={`${realmGhost} -ml-4 mb-2`}>
        ← {G.backWorld}
      </Link>

      <section className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
        <BossPortrait className="mx-auto h-44 w-36 sm:h-52 sm:w-44" />
        <div>
          <p className="text-xs font-semibold tracking-widest text-[var(--gold)] uppercase">{G.gateTitle}</p>
          <h1 className="mt-1 text-2xl font-semibold">{N.boss(boss)}</h1>
          {!N.en && <p className="text-sm text-muted">{boss.name}</p>}
          <p className="mt-2 text-sm">{fmt(G.theme, { name: N.theme(theme) })}</p>
          <p className="mt-2 text-sm text-muted">{N.bossDescription(boss)}</p>
          {story && <p className="story-quote text-sm">{story.intro}</p>}
          <p className="mt-2 text-xs text-muted">
            {fmt(G.recommendedLevel, { n: boss.recommendedLevel })}
            {wins > 0 && <> · {fmt(G.clearedTimes, { n: wins })}</>}
          </p>
        </div>
      </section>

      <section className="mt-6 rune-panel rounded-2xl p-5">
        <ul className="divide-y divide-white/5">
          {(
            [
              ["collect", G.reqCollect],
              ["trained", G.reqTrained],
              ["skilled", G.reqSkilled],
              ["deck", G.reqDeck],
            ] as const
          ).map(([k, label]) => {
            const r = req(k);
            return (
              <li key={k} className="flex items-center gap-3 py-2.5 text-sm">
                {r.met ? <Check className="size-5 text-[var(--success)]" aria-label="✓" /> : <Circle className="size-5 text-muted" aria-hidden />}
                <span className="flex-1">{fmt(label, { l: r.level ?? 0 })}</span>
                <span className={`tabular-nums ${r.met ? "text-[var(--success)]" : ""}`}>
                  {r.have} / {r.need}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Meter label={G.readyCollection} value={gate.readiness.collection} />
          <Meter label={G.readyMastery} value={gate.readiness.mastery} />
          <Meter label={G.readyApplication} value={gate.readiness.application} tone="var(--success)" />
        </div>
      </section>

      {canFight(gate) && <SkillPicker value={skill} onChange={setSkill} />}

      {/* One clear next action: fight when ready, otherwise the practice that unlocks it. */}
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        {canFight(gate) ? (
          <button type="button" onClick={() => void begin()} disabled={busy} className={`${realmPrimary} shrink-0 sm:flex-1`}>
            <Swords className="size-5" aria-hidden />
            {G.startBattle}
          </button>
        ) : req("collect").met ? (
          <Link href={`/train/?theme=${theme.id}`} className={`${realmPrimary} shrink-0 sm:flex-1`}>
            {G.trainCards}
          </Link>
        ) : (
          <Link href="/world/" className={`${realmPrimary} shrink-0 sm:flex-1`}>
            {G.learnMissing}
          </Link>
        )}
        {!canFight(gate) && req("collect").met && (
          <Link href="/world/" className={realmSecondary}>
            {G.learnMissing}
          </Link>
        )}
      </div>
      {!canFight(gate) && <p className="mt-2 text-center text-xs text-muted">{G.gateLocked}</p>}

      {cards.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                {G.deck} <span className="text-sm font-normal tabular-nums text-muted">{deckIds.length} / {boss.recommendedDeckSize}</span>
              </h2>
              <p className="text-xs text-muted">{fmt(G.deckHint, { n: boss.recommendedDeckSize })}</p>
            </div>
            <button type="button" className={realmGhost} onClick={() => void persist(autoDeck(cards, data.mastery, boss.recommendedDeckSize))}>
              <Wand2 className="size-4" aria-hidden />
              {G.autoDeck}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {cards.map((c) => {
              const eligible = isDeckEligible(data.mastery.get(c.id));
              return (
                <div key={c.id} title={eligible ? undefined : G.notEligible}>
                  <CardTile card={c} mastery={data.mastery.get(c.id)} compact selected={deckIds.includes(c.id)} disabled={!eligible} onClick={() => toggle(c.id)} />
                </div>
              );
            })}
          </div>
        </section>
      )}
    </RealmFrame>
  );
}
