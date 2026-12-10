import { lessonsFor } from "@/lib/lessons";
import { pairs, redis } from "./store";
import { v2Enabled } from "./v2";

const isLesson = (n: number) => lessonsFor(v2Enabled()).some((lesson) => lesson.n === n);

// Lessons finished, per team, for the check marks. Lessons are optional and gate nothing.
// A hash (lesson -> time) so two laptops finishing at once can't overwrite each other.
export const progressKey = (team: string) => `pbs:progress:${team}`;
const key = progressKey;

export async function getProgress(team: string): Promise<number[]> {
  const [raw] = await redis(["HGETALL", key(team)]);
  return [...pairs(raw).keys()].map(Number).filter(isLesson).sort((a, b) => a - b);
}

export async function markDone(team: string, lesson: number): Promise<number[]> {
  if (!isLesson(lesson)) throw new Error(`no lesson ${lesson}`);
  await redis(["HSET", key(team), lesson, Date.now()]);
  return getProgress(team);
}
