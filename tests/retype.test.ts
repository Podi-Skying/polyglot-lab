import { describe, expect, it } from "vitest";
import { retypeState } from "@/components/learning/RetypeDrill";

describe("retype drill", () => {
  it("follows the typing: on track, off track, done", () => {
    expect(retypeState("", "resilient")).toBe("empty");
    expect(retypeState("resil", "resilient")).toBe("on");
    expect(retypeState("resel", "resilient")).toBe("off");
    expect(retypeState("Resilient ", "resilient")).toBe("done");
    expect(retypeState("don’t", "don't")).toBe("done");
    expect(retypeState("give  up", "give up")).toBe("done");
  });
});
