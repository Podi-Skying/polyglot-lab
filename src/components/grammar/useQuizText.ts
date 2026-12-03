"use client";

import { useMemo } from "react";
import { useI18n } from "@/i18n";
import { grammarEn } from "@/i18n/grammar.en";

/**
 * Text inside a workshop quiz (prompts, glosses, rules, feedback, hints) is
 * Japanese plus English whatever the interface language: Chinese is never a
 * go-between in a quiz (Kai, 2026-12-03). Chrome outside quizzes keeps the
 * interface language.
 */
export function useQuizText() {
  const { t } = useI18n();
  return useMemo(() => ({ ...t, grammar: grammarEn }), [t]);
}
