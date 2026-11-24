import { LESSONS } from "@/lib/lessons";
import { pairs, redis } from "./store";

// Lessons finished, per team: both teammates share it, so one finishing a lesson unlocks it for both.
// A hash (lesson -> time) so two laptops finishing at once can't overwrite each other.
const key = (team: string) => `pbs:progress:${team}`;

export async function getProgress(team: string): Promise<number[]> {
  const [raw] = await redis(["HGETALL", key(team)]);
  return [...pairs(raw).keys()].map(Number).filter((n) => LESSONS.some((l) => l.n === n)).sort((a, b) => a - b);
}

export async function markDone(team: string, lesson: number): Promise<number[]> {
  if (!LESSONS.some((l) => l.n === lesson)) throw new Error(`no lesson ${lesson}`);
  await redis(["HSET", key(team), lesson, Date.now()]);
  return getProgress(team);
}
