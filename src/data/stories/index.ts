import type { Story } from "@/lib/japanese/story";
import { KASAJIZO } from "./kasajizo";
import { OMUSUBI } from "./omusubi";

/** Picture stories in reading order. Each is a public-domain tale retold in our own N5 Japanese. */
export const STORIES: Story[] = [KASAJIZO, OMUSUBI];
export const storyById = (id: string) => STORIES.find((s) => s.id === id);
