"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useAppData } from "@/components/layout/AppProvider";
import { getDB } from "@/lib/db";
import { GRAMMAR_PREFIX } from "@/data/japanese";

/** Grammar workshop answers (grammar card ids start with "jg:") and the Japanese profile. */
export function useGrammarData() {
  const { languages, today } = useAppData();
  const attempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(GRAMMAR_PREFIX).toArray(), []);
  const japanese = languages.find((l) => l.code === "ja");
  return { attempts, japanese, today };
}
