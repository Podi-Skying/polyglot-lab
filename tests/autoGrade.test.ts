import { describe, expect, it } from "vitest";
import { gradeFromAnswer, gradeFromRecall } from "@/lib/review/autoGrade";
import { chunkPassage } from "@/lib/review/chunkTest";
import { scoreRecall } from "@/lib/evidence/recall";
import { gradePassage, passageResults } from "@/lib/cards/training";

describe("reviews graded by the answer, never by a self-rating", () => {
  it("never gives Easy; showing the answer is Again", () => {
    expect(gradeFromRecall("correct")).toBe("good");
    expect(gradeFromRecall("almost")).toBe("hard");
    expect(gradeFromRecall("incorrect")).toBe("again");
    expect(gradeFromRecall("correct", true)).toBe("again");
    expect(gradeFromAnswer("correct")).toBe("good");
    expect(gradeFromAnswer("typo")).toBe("hard");
    expect(gradeFromAnswer("synonym")).toBe("hard");
    expect(gradeFromAnswer("wrong")).toBe("again");
    expect(gradeFromAnswer(undefined)).toBe("again");
  });

  it("grades a corrected mistake by how close it is to the correction", () => {
    const fix = "The phone is ringing. I will answer it!";
    expect(gradeFromRecall(scoreRecall("The phone is ringing. I'll answer it!", fix).verdict)).toBe("good");
    expect(gradeFromRecall(scoreRecall("The phone is ringing. I have to answer it!", fix).verdict)).not.toBe("good");
  });

  it("asks a chunk in its own examples, one answer for the card", () => {
    const p = chunkPassage("c1", "make up your mind", ["You need to make up your mind today.", "Has she made up her mind?", "Make up your mind before Friday."], false)!;
    expect(p.gaps.map((g) => g.answer)).toEqual(["make up your mind", "Make up your mind"]);
    expect(passageResults(p, gradePassage(p, ["make up your mind", "decide"], false))[0].verdict).toBe("wrong");
    expect(passageResults(p, gradePassage(p, ["make up your mind", "make up your mind"], false))[0].verdict).toBe("correct");
    // No example holds it: dictation instead.
    expect(chunkPassage("c2", "by the way", ["Anyway, see you."], false)).toBeNull();
    // Japanese: as written; katakana and hiragana compare equal.
    const ja = chunkPassage("c3", "コーヒーをください", ["すみません、コーヒーをください。"], true)!;
    expect(gradePassage(ja, ["こーひーをください"], false)).toEqual(["correct"]);
  });
});
