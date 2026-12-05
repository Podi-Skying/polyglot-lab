# Hero model sheet: the white cat explorer

`cat-turnaround.webp` (front, side, back) is the official model. Every new pose or expression is generated with this sheet attached and is reviewed against it before it ships. Anything off-model is rejected and regenerated.

## Model checklist (reject if any fails)

- Head: big and round, about 45% of body height. Both eyes sit inside the face; no eye on the silhouette edge.
- Ears: upright and pointed, pale pink inside, small fur tuft. They may tilt outward slightly for sad poses, but never fold flat.
- Eyes: solid black ovals with one white highlight. Closed eyes are simple curved lines. Tiny nose, thin dark whiskers.
- Scarf: deep crimson, wrapped at the neck, one long tail with a gold leaf emblem and frayed tips.
- Outfit: slate-grey tunic with gold trim, brown belt with a square gold buckle, brown short boots.
- Backpack: brown with brass buckles and a tan bedroll with a spiral end.
- Tail: white, curling out behind.
- Props: brass lantern with a warm glow; the golden quill is the weapon.
- Style: soft painterly chibi, thin warm-brown outline, muted cozy palette. No thick black outline and no sticker look.

## Generation rules

- Use a solid flat #FF00FF background, with no gradient, checkerboard, ground shadow or text.
- Show one character, full body, with margin on every side.
- Keep effects (sparkles, sweat drops) small and close to the body.
- Key out the background with the magenta keyer and export as webp, 512 px wide.

## Poses in use

| File | Where it shows |
| --- | --- |
| cat-explorer | default hero, battle idle |
| cat-attack | battle, correct answer |
| cat-hurt | battle, wrong answer |
| cat-victory / cat-defeat | battle end screen |
| cat-cheer / cat-oops | QuestHud on the train and review pages, after each answer |
| cat-discover | world map discovery reveal |
| cat-levelup, cat-rest, cat-retest, cat-teacher | level up, rest, retest, grammar teacher |
