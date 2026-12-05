/**
 * Each boss's short story, told around the fight: one line as it appears, one as each phase begins, a
 * memory unlocked by a victory, and a line after a defeat. Original writing for Polyglot Lab, all ages.
 * Story only: nothing here changes the questions, damage or rewards.
 */

export interface BossStory {
  intro: string;
  /** One line per phase, in phase order. */
  phases: string[];
  victoryTitle: string;
  victory: string;
  defeat: string;
}

const STORIES: Record<string, { "zh-Hant": BossStory; en: BossStory }> = {
  "forgotten-guardian": {
    "zh-Hant": {
      intro: "「你又回來了……上一次，你把這些字留在這裡，連它們的名字都忘了。」",
      phases: [
        "「先說說看：那一刻，他們心裡是什麼感覺？」",
        "「霧變濃了。沒有選項，你還叫得出它們的名字嗎？」",
        "「最後一道封印。把字放回句子裡，它們才會真正醒來。」",
      ],
      victoryTitle: "回憶碎片：守衛的心願",
      victory:
        "霧散了。守衛放下石爪，聲音變得很輕：「很久以前，我也是一個學字的人。我怕忘記，所以把每個被遺忘的字都收在這裡守著。現在你記住它們了，帶它們走吧。」洞窟深處，一扇通往七宗罪之地的門亮了起來。",
      defeat: "「字還在霧裡等你。下次，帶更多記得的字回來。」",
    },
    en: {
      intro: "“You came back... Last time you left these words here, and forgot even their names.”",
      phases: [
        "“First, tell me: in that moment, what did they feel?”",
        "“The mist grows thicker. With no choices to lean on, can you still call them by name?”",
        "“The last seal. Put each word back into its sentence, and it will truly wake.”",
      ],
      victoryTitle: "Memory shard: the Guardian's wish",
      victory:
        "The mist clears. The Guardian lowers its stone claws and speaks softly: “Long ago, I was a learner of words too. I was afraid of forgetting, so I kept every forgotten word here and guarded it. Now you remember them. Take them with you.” Deep in the cavern, a gate to the lands of the seven sins begins to glow.",
      defeat: "“The words are still waiting in the mist. Next time, bring back more of them.”",
    },
  },
};

export function bossStory(bossId: string, locale: string): BossStory | undefined {
  const s = STORIES[bossId];
  return s && (locale === "en" ? s.en : s["zh-Hant"]);
}
