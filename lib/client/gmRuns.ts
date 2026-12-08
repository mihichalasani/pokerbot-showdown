"use client";

import type { TeamConfig } from "@/lib/bot/teamConfig";
import type { ScrimmageSummary } from "@/lib/event";
import { checkpointsFrom } from "@/lib/finalTotals";
import { configHash } from "@/lib/poker/version";
import { FINAL_GAMES, SCRIMMAGE_GAMES } from "@/lib/sim/formats";
import type { PoolResult } from "@/lib/sim/pool";
import { type Contender, playGame, typicalGame } from "@/lib/sim/series";
import { api } from "./api";

// The two big runs, done on the projector laptop: a scrimmage and the final.

type Run = (contenders: Contender[], seed: string, games: number, featured: boolean) => Promise<PoolResult>;
interface SavedTeam { id: string; name: string; color: string; v: number; config: TeamConfig }
type Headers = Record<string, string>;

const teamConfigs = async (headers: Headers) => (await api<{ teams: SavedTeam[] }>("/api/gm/configs", { headers })).teams;
const contenders = (teams: SavedTeam[]) => teams.map((t) => ({ name: t.name, config: t.config }));

/** Every team that has saved a bot plays SCRIMMAGE_GAMES; the standings (never settings) are saved. */
export async function runScrimmage(headers: Headers, run: Run): Promise<ScrimmageSummary> {
  const teams = (await teamConfigs(headers)).filter((t) => t.v > 0);
  if (teams.length < 2) throw new Error("A scrimmage needs at least 2 teams that have saved a bot.");
  const r = await run(contenders(teams), `scrimmage-${Date.now()}`, SCRIMMAGE_GAMES, false);
  const standings = r.standings.map((s) => {
    const t = teams[s.index];
    return { id: t.id, name: t.name, color: t.color, wins: s.wins, avgFinish: s.avgFinish };
  });
  const { scrimmage } = await api<{ scrimmage: ScrimmageSummary }>("/api/gm/scrimmage", { method: "POST", headers, json: { games: SCRIMMAGE_GAMES, standings } });
  return scrimmage;
}

/**
 * Every team plays FINAL_GAMES from the seed picked in the room, then the most typical-length game
 * is replayed with hand logs to feature on the projector (games replay exactly from the seed).
 */
export async function runFinal(headers: Headers, run: Run, seed: string): Promise<void> {
  const teams = await teamConfigs(headers);
  if (teams.length < 2) throw new Error("The final needs at least 2 teams.");
  const players = contenders(teams);
  const r = await run(players, seed, FINAL_GAMES, false);
  const game = typicalGame(r.handsPerGame);
  const featured = playGame(players, seed, game, true);
  await api("/api/gm/final", {
    method: "POST", headers,
    json: {
      seed, games: FINAL_GAMES, checkpoints: checkpointsFrom(r.places), game, seats: featured.seats, logs: featured.logs,
      teams: teams.map((t) => ({ id: t.id, name: t.name, color: t.color, v: t.v, hash: configHash(t.config) })),
    },
  });
}
