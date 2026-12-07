// Seeds 10 teams, runs a real final with the app's own code and uploads it, to check the 10-seat projector layout.
import { STARTER_CONFIG } from "../../lib/bot/config";
import { configHash } from "../../lib/poker/version";
import { playGame, runSeries, typicalGame } from "../../lib/sim/series";
const B = "http://localhost:3100";
const GM = { "x-gm-key": "testgm", "content-type": "application/json" };
const NAMES = ["Alpha", "Bravo", "Charlie", "Delta Force Royale", "Echo", "Foxtrot", "Golf Club Gamblers", "Hotel", "India", "Juliet"];
(async () => {
  const existing = (await (await fetch(`${B}/api/gm/teams`, { headers: GM })).json()).teams as { id: string }[];
  for (const t of existing) await fetch(`${B}/api/gm/teams?id=${t.id}`, { method: "DELETE", headers: GM });
  for (const name of NAMES) await fetch(`${B}/api/gm/teams`, { method: "POST", headers: GM, body: JSON.stringify({ name, members: ["x"] }) });
  const teams = (await (await fetch(`${B}/api/gm/configs`, { headers: GM })).json()).teams as { id: string; name: string; color: string; v: number }[];
  const players = teams.map((t, i) => ({ name: t.name, config: { ...STARTER_CONFIG, bluff: 0.05 + i * 0.03 } }));
  const seed = "10-seat-check";
  const r = runSeries(players, { games: 200, seed });
  const game = typicalGame(r.handsPerGame);
  const featured = playGame(players, seed, game, true);
  await fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type: "lock" }) });
  const res = await fetch(`${B}/api/gm/final`, { method: "POST", headers: GM, body: JSON.stringify({
    seed, games: 200, places: r.places, game, seats: featured.seats, logs: featured.logs,
    teams: teams.map((t, i) => ({ id: t.id, name: t.name, color: t.color, v: t.v, hash: configHash(players[i].config) })),
  }) });
  await fetch(`${B}/api/gm/event`, { method: "POST", headers: GM, body: JSON.stringify({ type: "phase", phase: "final" }) });
  console.log("upload", res.status, "hands", featured.logs.length, "bytes", JSON.stringify(featured.logs).length);
})();
