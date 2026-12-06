"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The core picture of each Core 30 word, drawn and moving: a gold thing (the "trajector") and the
 * landmark it relates to — a box for in, a surface for on, an arrow for to, the speaker for come.
 * One loop shows the whole idea. With reduced motion the picture holds its final frame.
 */

const GOLD = "var(--gold)";
const SKY = "#7cc4f5";
const MINT = "#6ee7b7";
const LINE = "rgb(255 255 255 / 0.55)";
const FAINT = "rgb(255 255 255 / 0.2)";
const DUR = "2.6s";

function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return still;
}

type Ctx = { still: boolean };

/** A dot that moves through the given points (the last one is its resting place). */
function Dot({ c, xs, ys, kt, r = 7, fill = GOLD, op }: { c: Ctx; xs: number[]; ys: number[]; kt?: string; r?: number; fill?: string; op?: number[] }) {
  const k = kt ?? xs.map((_, i) => (i / (xs.length - 1)).toFixed(2)).join(";");
  if (c.still) return <circle cx={xs.at(-1)} cy={ys.at(-1)} r={r} fill={fill} opacity={op?.at(-1)} />;
  return (
    <circle cx={xs[0]} cy={ys[0]} r={r} fill={fill}>
      <animate attributeName="cx" values={xs.join(";")} keyTimes={k} dur={DUR} repeatCount="indefinite" />
      <animate attributeName="cy" values={ys.join(";")} keyTimes={k} dur={DUR} repeatCount="indefinite" />
      {op && <animate attributeName="opacity" values={op.join(";")} keyTimes={k} dur={DUR} repeatCount="indefinite" />}
    </circle>
  );
}

/** Any attribute that loops through values (or holds the last one when still). */
function Anim({ c, attr, values, kt }: { c: Ctx; attr: string; values: (string | number)[]; kt?: string }) {
  if (c.still) return null;
  return <animate attributeName={attr} values={values.join(";")} keyTimes={kt} dur={DUR} repeatCount="indefinite" />;
}

const Label = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="9" fill="rgb(255 255 255 / 0.6)" fontFamily="system-ui, sans-serif">
    {children}
  </text>
);

const Arrow = ({ x1, y1, x2, y2, dash }: { x1: number; y1: number; x2: number; y2: number; dash?: boolean }) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={LINE} strokeWidth="2" strokeDasharray={dash ? "4 4" : undefined} markerEnd="url(#core-head)" />
);

const Person = ({ x, y, label, color = SKY }: { x: number; y: number; label: string; color?: string }) => (
  <g>
    <circle cx={x} cy={y} r="16" fill="none" stroke={color} strokeWidth="2" />
    <Label x={x} y={y + 28}>
      {label}
    </Label>
  </g>
);

function Gear({ c, x, y, r, dir = 1 }: { c: Ctx; x: number; y: number; r: number; dir?: 1 | -1 }) {
  const teeth = Array.from({ length: 8 }, (_, i) => <rect key={i} x={x - 3} y={y - r - 5} width="6" height="8" rx="1" fill={LINE} transform={`rotate(${i * 45} ${x} ${y})`} />);
  return (
    <g>
      {teeth}
      <circle cx={x} cy={y} r={r} fill="none" stroke={LINE} strokeWidth="3" />
      <circle cx={x} cy={y} r="3" fill={LINE} />
      {!c.still && <animateTransform attributeName="transform" type="rotate" values={`0 ${x} ${y};${dir * 360} ${x} ${y}`} dur="5s" repeatCount="indefinite" />}
    </g>
  );
}

const SCENES: Record<string, (c: Ctx) => ReactNode> = {
  in: (c) => (
    <>
      <path d="M55 40 V85 H105 V40" fill="rgb(255 255 255 / 0.05)" stroke={LINE} strokeWidth="2.5" />
      <Dot c={c} xs={[80, 80, 80]} ys={[12, 66, 66]} kt="0;0.5;1" />
    </>
  ),
  on: (c) => (
    <>
      <rect x="30" y="72" width="100" height="7" rx="2" fill={FAINT} stroke={LINE} />
      <Dot c={c} xs={[80, 80, 80]} ys={[14, 65, 65]} kt="0;0.5;1" />
    </>
  ),
  at: (c) => (
    <>
      <path d="M20 30 H140 M20 55 H140 M20 80 H140 M45 15 V95 M80 15 V95 M115 15 V95" stroke={FAINT} />
      <circle cx="80" cy="55" r="15" fill="none" stroke={LINE} strokeWidth="2" />
      <path d="M80 34 V44 M80 66 V76 M59 55 H69 M91 55 H101" stroke={LINE} strokeWidth="2" />
      <Dot c={c} xs={[24, 80, 80]} ys={[22, 55, 55]} kt="0;0.5;1" />
    </>
  ),
  to: (c) => (
    <>
      <Arrow x1={22} y1={55} x2={118} y2={55} />
      <path d="M130 30 V80 M130 30 L148 37 L130 44" fill={MINT} stroke={MINT} strokeWidth="2" />
      <Dot c={c} xs={[22, 120, 120]} ys={[55, 55, 55]} kt="0;0.6;1" />
    </>
  ),
  from: (c) => (
    <>
      <rect x="14" y="35" width="32" height="40" rx="3" fill={FAINT} stroke={LINE} strokeWidth="2" />
      <Arrow x1={50} y1={55} x2={142} y2={55} />
      <Dot c={c} xs={[30, 30, 140]} ys={[55, 55, 55]} kt="0;0.25;1" op={[1, 1, 0.3]} />
    </>
  ),
  for: (c) => (
    <>
      <path d="M134 40 l4 9 10 1 -8 6 3 10 -9-5 -9 5 3-10 -8-6 10-1z" fill={MINT} />
      <line x1="50" y1="55" x2="122" y2="55" stroke={GOLD} strokeWidth="2" strokeDasharray="5 5">
        <Anim c={c} attr="stroke-dashoffset" values={[20, 0]} />
      </line>
      <circle cx="40" cy="55" r="8" fill={GOLD} />
      <path d="M46 49 l6 6 -6 6" fill="none" stroke={GOLD} strokeWidth="2" />
    </>
  ),
  with: (c) => (
    <>
      <Dot c={c} xs={[22, 130, 130]} ys={[45, 45, 45]} kt="0;0.7;1" />
      <Dot c={c} xs={[22, 130, 130]} ys={[66, 66, 66]} kt="0;0.7;1" fill={SKY} />
    </>
  ),
  about: (c) => (
    <>
      <circle cx="80" cy="52" r="30" fill="none" stroke={FAINT} strokeDasharray="3 4" />
      <rect x="72" y="44" width="16" height="16" rx="3" fill={MINT} />
      {c.still ? (
        <circle cx="80" cy="22" r="7" fill={GOLD} />
      ) : (
        <circle r="7" fill={GOLD}>
          <animateMotion path="M80,22 a30,30 0 1,1 -0.1,0" dur={DUR} repeatCount="indefinite" />
        </circle>
      )}
    </>
  ),
  between: (c) => (
    <>
      <rect x="36" y="36" width="14" height="50" rx="3" fill={FAINT} stroke={LINE} />
      <rect x="110" y="36" width="14" height="50" rx="3" fill={FAINT} stroke={LINE} />
      <Dot c={c} xs={[80, 80, 80]} ys={[10, 70, 70]} kt="0;0.5;1" />
    </>
  ),
  under: (c) => (
    <>
      <rect x="40" y="34" width="80" height="8" rx="2" fill={FAINT} stroke={LINE} />
      <path d="M46 42 V86 M114 42 V86" stroke={LINE} strokeWidth="2" />
      <Dot c={c} xs={[146, 80, 80]} ys={[72, 72, 72]} kt="0;0.55;1" />
    </>
  ),

  go: (c) => (
    <>
      <path d="M36 70 l-6 -14 a7 7 0 1 1 12 0z" fill={SKY} />
      <Label x={36} y={86}>
        here
      </Label>
      <Label x={132} y={86}>
        there
      </Label>
      <Arrow x1={52} y1={52} x2={140} y2={52} dash />
      <Dot c={c} xs={[36, 36, 140]} ys={[52, 52, 52]} kt="0;0.2;1" op={[1, 1, 0.25]} />
    </>
  ),
  come: (c) => (
    <>
      <Person x={130} y={50} label="me (speaker)" />
      <path d="M112 38 q-6 -6 -12 0" fill="none" stroke={SKY} strokeWidth="2" />
      <Arrow x1={20} y1={50} x2={106} y2={50} dash />
      <Dot c={c} xs={[18, 108, 108]} ys={[50, 50, 50]} kt="0;0.7;1" />
    </>
  ),
  get: (c) => (
    <>
      <circle cx="110" cy="52" r="24" fill="rgb(124 196 245 / 0.1)" stroke={SKY} strokeWidth="2" />
      <Label x={110} y={92}>
        you
      </Label>
      <Dot c={c} xs={[22, 110, 110]} ys={[52, 52, 52]} kt="0;0.6;1" />
    </>
  ),
  make: (c) => (
    <>
      <Dot c={c} xs={[24, 70, 70]} ys={[24, 50, 50]} kt="0;0.5;1" r={6} />
      <Dot c={c} xs={[136, 90, 90]} ys={[26, 50, 50]} kt="0;0.5;1" r={6} />
      <Dot c={c} xs={[80, 80, 80]} ys={[92, 64, 64]} kt="0;0.5;1" r={6} />
      <path d="M58 58 L80 36 L102 58 V78 H58z" fill="none" stroke={MINT} strokeWidth="2.5" opacity={c.still ? 1 : 0}>
        <Anim c={c} attr="opacity" values={[0, 0, 1, 1]} kt="0;0.5;0.65;1" />
      </path>
    </>
  ),
  take: (c) => (
    <>
      <Person x={34} y={50} label="me" />
      <line x1="50" y1="50" x2="50" y2="50" stroke={SKY} strokeWidth="3" strokeLinecap="round">
        <Anim c={c} attr="x2" values={[50, 116, 52, 52]} kt="0;0.4;0.8;1" />
      </line>
      <Dot c={c} xs={[124, 124, 52, 52]} ys={[50, 50, 50, 50]} kt="0;0.4;0.8;1" />
    </>
  ),
  have: (c) => (
    <>
      <circle cx="80" cy="50" r="30" fill="rgb(124 196 245 / 0.1)" stroke={SKY} strokeWidth="2">
        <Anim c={c} attr="r" values={[30, 32, 30]} />
      </circle>
      <circle cx="80" cy="50" r="8" fill={GOLD} />
      <Label x={80} y={94}>
        your space
      </Label>
    </>
  ),
  do: (c) => (
    <>
      <Gear c={c} x={80} y={52} r={22} />
      <Label x={80} y={96}>
        the activity runs
      </Label>
    </>
  ),
  give: (c) => (
    <>
      <Person x={30} y={50} label="me" />
      <Person x={130} y={50} label="you" color={MINT} />
      <Dot c={c} xs={[30, 30, 130, 130]} ys={[50, 50, 50, 50]} kt="0;0.15;0.75;1" />
    </>
  ),
  put: (c) => (
    <>
      <rect x="92" y="74" width="50" height="6" rx="2" fill={FAINT} stroke={LINE} />
      <Label x={117} y={92}>
        the new place
      </Label>
      {c.still ? (
        <circle cx="117" cy="67" r="7" fill={GOLD} />
      ) : (
        <circle r="7" fill={GOLD}>
          <animateMotion path="M28,62 Q70,0 117,67" keyPoints="0;1;1" keyTimes="0;0.6;1" calcMode="linear" dur={DUR} repeatCount="indefinite" />
        </circle>
      )}
      <circle cx="28" cy="62" r="7" fill="none" stroke={FAINT} strokeDasharray="2 2" />
    </>
  ),
  keep: (c) => (
    <>
      <circle cx="80" cy="50" r="28" fill="rgb(124 196 245 / 0.1)" stroke={SKY} strokeWidth="2.5" />
      <Dot c={c} xs={[80, 84, 76, 80]} ys={[50, 50, 50, 50]} />
      <g opacity={c.still ? 0.5 : 0}>
        <Anim c={c} attr="opacity" values={[0, 0.8, 0]} />
        <Arrow x1={112} y1={50} x2={140} y2={50} />
        <Arrow x1={48} y1={50} x2={20} y2={50} />
      </g>
    </>
  ),
  want: (c) => (
    <>
      <Person x={30} y={50} label="me" />
      <circle cx="128" cy="50" r="10" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="3 3" />
      <line x1="48" y1="50" x2="114" y2="50" stroke={GOLD} strokeWidth="2" strokeDasharray="5 5">
        <Anim c={c} attr="stroke-dashoffset" values={[0, 20]} />
      </line>
      <Label x={128} y={78}>
        not mine yet
      </Label>
    </>
  ),
  need: (c) => (
    <>
      <circle cx="60" cy="50" r="28" fill="rgb(124 196 245 / 0.1)" stroke={SKY} strokeWidth="2" />
      <circle cx="60" cy="50" r="9" fill="none" stroke="#fca5a5" strokeWidth="2" strokeDasharray="3 2">
        <Anim c={c} attr="opacity" values={[1, 0.2, 1]} />
      </circle>
      <Label x={60} y={92}>
        missing!
      </Label>
      <Dot c={c} xs={[132, 120, 132]} ys={[50, 50, 50]} />
    </>
  ),
  know: (c) => (
    <>
      <circle cx="80" cy="50" r="30" fill="none" stroke={SKY} strokeWidth="2" />
      <circle cx="80" cy="46" r="10" fill={GOLD}>
        <Anim c={c} attr="opacity" values={[0.75, 1, 0.75]} />
      </circle>
      <path d="M75 58 h10 M76 62 h8" stroke={GOLD} strokeWidth="2" />
      <Label x={80} y={94}>
        already in your head
      </Label>
    </>
  ),
  think: (c) => (
    <>
      <circle cx="50" cy="60" r="24" fill="none" stroke={SKY} strokeWidth="2" />
      {[
        [80, 40, 4, 0.15],
        [94, 30, 6, 0.35],
        [118, 22, 14, 0.55],
      ].map(([x, y, rr, t]) => (
        <circle key={x} cx={x} cy={y} r={rr} fill="none" stroke={GOLD} strokeWidth="2" opacity={c.still ? 1 : 0}>
          <Anim c={c} attr="opacity" values={[0, 0, 1, 1]} kt={`0;${t};${t + 0.1};1`} />
        </circle>
      ))}
    </>
  ),
  feel: (c) => (
    <>
      <circle cx="80" cy="50" r="32" fill="rgb(124 196 245 / 0.08)" stroke={SKY} strokeWidth="2" />
      {[0, 0.33, 0.66].map((d) => (
        <circle key={d} cx="80" cy="50" r="6" fill="none" stroke={GOLD} strokeWidth="2">
          {!c.still && (
            <>
              <animate attributeName="r" values="4;28" dur={DUR} begin={`${d * 2.6}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="1;0" dur={DUR} begin={`${d * 2.6}s`} repeatCount="indefinite" />
            </>
          )}
        </circle>
      ))}
      <Label x={80} y={96}>
        from the inside
      </Label>
    </>
  ),
  find: (c) => (
    <>
      <Dot c={c} xs={[120, 120, 120]} ys={[60, 60, 60]} kt="0;0.7;1" op={[0.15, 0.15, 1]} />
      <g>
        {!c.still && <animateTransform attributeName="transform" type="translate" values="0 0;60 -6;30 4;80 0;80 0" keyTimes="0;0.25;0.5;0.7;1" dur={DUR} repeatCount="indefinite" />}
        <g transform={c.still ? "translate(80 0)" : undefined}>
          <circle cx="40" cy="60" r="14" fill="none" stroke={LINE} strokeWidth="3" />
          <line x1="30" y1="70" x2="18" y2="84" stroke={LINE} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </>
  ),
  look: (c) => (
    <>
      <path d="M18 50 Q34 34 50 50 Q34 66 18 50z" fill="none" stroke={SKY} strokeWidth="2" />
      <circle cx="34" cy="50" r="5" fill={SKY} />
      <line x1="54" y1="50" x2="54" y2="50" stroke={GOLD} strokeWidth="2" strokeDasharray="4 3">
        <Anim c={c} attr="x2" values={[54, 118, 118]} kt="0;0.6;1" />
      </line>
      {c.still && <line x1="54" y1="50" x2="118" y2="50" stroke={GOLD} strokeWidth="2" strokeDasharray="4 3" />}
      <circle cx="128" cy="50" r="8" fill={MINT} />
    </>
  ),
  use: (c) => (
    <>
      <rect x="110" y="40" width="28" height="28" rx="4" fill="none" stroke={MINT} strokeWidth="2" />
      <rect x="110" y="40" width="28" height="28" rx="4" fill={MINT} opacity={c.still ? 0.6 : 0}>
        <Anim c={c} attr="opacity" values={[0, 0, 0.6, 0.6]} kt="0;0.55;0.7;1" />
      </rect>
      <g>
        {!c.still && <animateTransform attributeName="transform" type="translate" values="0 0;62 0;0 0" keyTimes="0;0.55;1" dur={DUR} repeatCount="indefinite" />}
        <rect x="20" y="50" width="30" height="8" rx="3" fill={GOLD} />
        <path d="M50 46 h8 v16 h-8" fill="none" stroke={GOLD} strokeWidth="3" />
      </g>
      <Label x={124} y={86}>
        job done
      </Label>
    </>
  ),
  work: (c) => (
    <>
      <Gear c={c} x={58} y={48} r={18} />
      <Gear c={c} x={100} y={48} r={18} dir={-1} />
      <Label x={80} y={94}>
        it runs
      </Label>
    </>
  ),
  say: (c) => (
    <>
      <Person x={30} y={60} label="me" />
      <path d="M58 20 h80 a8 8 0 0 1 8 8 v28 a8 8 0 0 1 -8 8 h-60 l-14 12 v-12 h-6 a8 8 0 0 1 -8 -8 v-28 a8 8 0 0 1 8 -8z" fill="rgb(255 255 255 / 0.06)" stroke={LINE} strokeWidth="2" />
      {[32, 42, 52].map((y, i) => (
        <rect key={y} x="66" y={y - 3} width={i === 2 ? 44 : 64} height="5" rx="2" fill={GOLD} opacity={c.still ? 1 : 0}>
          <Anim c={c} attr="opacity" values={[0, 0, 1, 1]} kt={`0;${0.15 + i * 0.2};${0.25 + i * 0.2};1`} />
        </rect>
      ))}
    </>
  ),
};

export function CoreImage({ id, className = "" }: { id: string; className?: string }) {
  const still = useStill();
  const scene = SCENES[id];
  if (!scene) return null;
  return (
    <svg viewBox="0 0 160 100" className={className} role="img" aria-hidden>
      <defs>
        <marker id="core-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10z" fill={LINE} />
        </marker>
      </defs>
      {scene({ still })}
    </svg>
  );
}

export const CORE_IMAGE_IDS = Object.keys(SCENES);
