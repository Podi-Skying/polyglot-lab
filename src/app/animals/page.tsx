"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { LangSay } from "@/components/game/SayButton";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { AnimalTurnaround, animalArt } from "@/components/learning/AnimalTurnaround";
import { shuffle } from "@/lib/cards/battle";
import { TAS_ANIMALS, type TasAnimal } from "@/data/tasAnimals";
import { ANIMALS_WITH_ART } from "@/data/tasAnimalArt";
import { TAS_ANIMAL_TRAITS } from "@/data/tasAnimalTraits";

/**
 * Tasmanian animals: word cards that turn. Pick an animal to see it from every side and hear its name,
 * or test yourself: an animal turns and you pick its English name. Animals still being painted show
 * as a silhouette tile.
 */

const TEXT = {
  en: {
    back: "World map", title: "Tasmanian Animals", lore: "Learn the English names of the animals you'll meet in Tasmania. Watch each one turn, drag it to turn it yourself, and tap it to hear its name.",
    ready: "{n} of {total} ready", painting: "Being painted", quiz: "Name that animal", learn: "Back to the cards",
    front: "Front", side: "Side", back3: "Back", pause: "Pause", turn: "Turn", hint: "Drag to turn · tap to hear",
    look: "Look for", fact: "Did you know?", traits: "What makes it special", aka: "Also called", extinct: "Extinct", next: "Next animal", score: "{n} / {total} right",
  },
  "zh-Hant": {
    back: "世界地圖", title: "塔斯馬尼亞動物", lore: "學會在塔斯馬尼亞會遇到的動物英文名字。看牠轉一圈、自己拖著轉，點一下聽牠的名字。",
    ready: "已完成 {n}／{total} 隻", painting: "繪製中", quiz: "考考你：這是誰？", learn: "回到卡片",
    front: "正面", side: "側面", back3: "背面", pause: "暫停", turn: "轉動", hint: "拖曳轉動 · 點一下聽發音",
    look: "怎麼認", fact: "你知道嗎", traits: "牠的特色", aka: "也叫", extinct: "已滅絕", next: "下一隻", score: "答對 {n}／{total}",
  },
} as const;

const f = (s: string, v: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function AnimalsPage() {
  const { locale } = useI18n();
  const zh = locale !== "en";
  const T = TEXT[zh ? "zh-Hant" : "en"];
  const ready = useMemo(() => TAS_ANIMALS.filter((a) => ANIMALS_WITH_ART.has(a.id)), []);
  const [pick, setPick] = useState<string>(ready[0]?.id ?? "");
  const [quiz, setQuiz] = useState(false);
  const animal = TAS_ANIMALS.find((a) => a.id === pick);
  const labels = { front: T.front, side: T.side, back: T.back3, pause: T.pause, turn: T.turn, hint: T.hint };

  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">{T.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
          {f(T.ready, { n: ready.length, total: TAS_ANIMALS.length })}
          {ready.length >= 4 && (
            <button type="button" className={quiz ? realmSecondary : realmPrimary} onClick={() => setQuiz(!quiz)}>
              {quiz ? T.learn : T.quiz}
            </button>
          )}
        </div>
      </section>

      {quiz ? (
        <Quiz pool={ready} T={T} labels={labels} />
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,26rem)_1fr]">
          {animal && ANIMALS_WITH_ART.has(animal.id) && (
            <section id="animal-card" className="scroll-mt-4 rounded-3xl border border-[var(--gold)]/35 bg-black/30 p-5">
              <AnimalTurnaround key={animal.id} id={animal.id} name={animal.name} labels={labels} />
              <h2 className="mt-3 flex items-center gap-2 font-display text-2xl" lang="en">
                {animal.name}
                <LangSay text={animal.name} lang="en" className="size-9" />
              </h2>
              <p className="text-sm text-muted">
                <span lang="en">{animal.ipa}</span> · <i lang="la">{animal.sci}</i>
                {zh && <span className="ml-2 text-text/80">{animal.zh}</span>}
              </p>
              {animal.aka && (
                <p className="text-sm">
                  <span className="text-muted">{T.aka}: </span>
                  <span lang="en">{animal.aka}</span>
                </p>
              )}
              {animal.extinct && <p className="mt-1 text-sm text-[var(--warning)]">{T.extinct}</p>}
              <dl className="mt-3 space-y-2 rounded-2xl bg-black/25 p-3 text-sm" lang="en">
                <div>
                  <dt className="text-xs text-[var(--gold)]">{T.look}</dt>
                  <dd>{animal.look}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--gold)]">{T.fact}</dt>
                  <dd>{animal.fact}</dd>
                </div>
              </dl>
              {TAS_ANIMAL_TRAITS[animal.id] && (
                <div className="mt-3 rounded-2xl bg-black/25 p-3 text-sm">
                  <h3 className="text-xs text-[var(--gold)]">{T.traits}</h3>
                  <ul className="mt-1 space-y-2">
                    {TAS_ANIMAL_TRAITS[animal.id].map(([en, zhLine]) => (
                      <li key={en} className="flex items-start gap-1">
                        <span className="flex-1">
                          <span lang="en">{en}</span>
                          {zh && <span className="block text-xs text-muted">{zhLine}</span>}
                        </span>
                        <LangSay text={en} lang="en" className="-my-1.5 size-9" />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
          <ul className="grid grid-cols-3 gap-2 self-start sm:grid-cols-5 xl:grid-cols-4">
            {TAS_ANIMALS.map((a) => {
              const has = ANIMALS_WITH_ART.has(a.id);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={!has}
                    aria-pressed={a.id === pick}
                    onClick={() => {
                      setPick(a.id);
                      document.getElementById("animal-card")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
                    }}
                    className={`flex h-full w-full flex-col items-center rounded-2xl border p-2 text-center text-xs transition ${a.id === pick ? "border-[var(--gold)] bg-[var(--gold)]/10" : "border-white/10 bg-black/25 hover:bg-white/5"} ${has ? "" : "opacity-50"}`}
                  >
                    {has ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={animalArt(a.id, "front")} alt="" className="h-14 object-contain" />
                    ) : (
                      <span className="flex h-14 items-center text-2xl text-muted" aria-hidden>
                        ?
                      </span>
                    )}
                    <span className="mt-1 break-words leading-tight [overflow-wrap:anywhere]" lang="en">
                      {a.name}
                    </span>
                    {!has && <span className="text-[10px] text-muted">{T.painting}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </RealmFrame>
  );
}

type Txt = (typeof TEXT)[keyof typeof TEXT];

function Quiz({ pool, T, labels }: { pool: TasAnimal[]; T: Txt; labels: Parameters<typeof AnimalTurnaround>[0]["labels"] }) {
  const [order] = useState(() => shuffle(pool));
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const animal = order[i % order.length];
  const options = useMemo(() => shuffle([animal, ...shuffle(pool.filter((a) => a.id !== animal.id)).slice(0, 3)]), [animal, pool]);
  const ok = picked === animal.id;
  return (
    <section className="mx-auto mt-5 max-w-md rounded-3xl border border-[var(--gold)]/35 bg-black/30 p-5">
      <p className="text-xs text-muted">{f(T.score, { n: right, total: i + (picked ? 1 : 0) })}</p>
      <AnimalTurnaround key={`${animal.id}-${i}`} id={animal.id} name={picked ? animal.name : ""} labels={labels} />
      <ul className="mt-3 grid gap-2" lang="en">
        {options.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              disabled={!!picked}
              onClick={() => {
                setPicked(o.id);
                if (o.id === animal.id) setRight((r) => r + 1);
              }}
              className={`w-full rounded-2xl border border-white/10 p-3 text-left ${picked ? (o.id === animal.id ? "ring-2 ring-emerald-300/70" : o.id === picked ? "ring-2 ring-red-300/70" : "opacity-50") : "hover:bg-white/5"}`}
            >
              {o.name}
            </button>
          </li>
        ))}
      </ul>
      {picked && (
        <div className="mt-4 space-y-3">
          <CatVerdict tone={ok ? "correct" : "wrong"} lang="en">
            <span className="inline-flex items-center gap-1">
              <b>{animal.name}</b>
              <LangSay text={animal.name} lang="en" className="-my-2 size-9" />
            </span>{" "}
            {animal.look}
          </CatVerdict>
          <button
            type="button"
            className={realmPrimary}
            onClick={() => {
              setPicked(null);
              setI(i + 1);
            }}
          >
            {T.next}
          </button>
        </div>
      )}
    </section>
  );
}
