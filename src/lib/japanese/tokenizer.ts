"use client";

import type { JaToken } from "@/lib/japanese/bookSentences";
import { toHiragana } from "@/lib/japanese/romaji";

/**
 * Japanese word splitting and readings, for furigana and chunks. kuromoji (a morphological analyser) and
 * its dictionary (~18 MB) load from the jsDelivr CDN the first time a page needs them, pinned to one
 * version with a Subresource Integrity hash; the browser then keeps them in its cache.
 */
const VERSION = "0.1.2";
const SCRIPT = `https://cdn.jsdelivr.net/npm/kuromoji@${VERSION}/build/kuromoji.js`;
const INTEGRITY = "sha384-LCHxvFGxgpk9Bl+0+OaV6Rf24HQamJPrNHIo6VGkXkVgGWRvl68eqUwCW5PWqfwh";
const DICT = `https://cdn.jsdelivr.net/npm/kuromoji@${VERSION}/dict/`;

interface KuromojiToken {
  surface_form: string;
  reading?: string;
  basic_form: string;
  pos: string;
  pos_detail_1: string;
}
interface Kuromoji {
  builder(o: { dicPath: string }): { build(cb: (err: unknown, t: { tokenize(s: string): KuromojiToken[] }) => void): void };
}

let ready: Promise<(s: string) => JaToken[]> | null = null;

function loadScript(): Promise<Kuromoji> {
  const w = window as unknown as { kuromoji?: Kuromoji };
  if (w.kuromoji) return Promise.resolve(w.kuromoji);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.integrity = INTEGRITY;
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => (w.kuromoji ? resolve(w.kuromoji) : reject(new Error("kuromoji missing")));
    s.onerror = () => reject(new Error("kuromoji failed to load"));
    document.head.appendChild(s);
  });
}

/** The tokenizer, loaded once per visit. Rejects when offline; callers then show the sentence without readings. */
export function jaTokenizer(): Promise<(s: string) => JaToken[]> {
  ready ??= loadScript()
    .then(
      (k) =>
        new Promise<(s: string) => JaToken[]>((resolve, reject) =>
          k.builder({ dicPath: DICT }).build((err, t) => {
            if (err) return reject(err);
            resolve((text: string) =>
              t.tokenize(text).map((x) => ({
                surface: x.surface_form,
                reading: x.reading && x.reading !== "*" ? toHiragana(x.reading) : "",
                basic: x.basic_form,
                pos: x.pos,
                detail: x.pos_detail_1,
              })),
            );
          }),
        ),
    )
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready;
}
