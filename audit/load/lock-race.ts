// #12 against a real Redis: every team saves as fast as it can from two laptops while the GM locks.
// Passes if every save sent after the lock reply is refused and the final plays each team's last
// accepted save. The app stamps the lock time when the GM clicks, and the lock reaches Redis one
// round trip later, so saves landing in that gap are stamped just after the lock time. They're
// reported, not failed: nothing is accepted once the lock is stored.
// Run against a server on the testing database: npx tsx audit/load/lock-race.ts [--teams 20]
import { STARTER_CHART } from "../../lib/bot/chartStarter";
import { SHORT_STACK_CHOICES } from "../../lib/bot/chartConfig";
import { addTeamAndLogin, arg, call, gmAction, removeAllTeams } from "./client";

const TEAMS = Number(arg("teams", "20"));
const LAPTOPS_PER_TEAM = 2;
const LOCK_AFTER_MS = 1500; // saves are flowing well before the lock
const KEEP_SAVING_MS = 1500; // and keep coming for a while after it

interface Save { team: string; sentAt: number; status: number; v?: number; savedAt?: number }

async function main() {
  await removeAllTeams();
  await gmAction({ type: "reset" });
  await gmAction({ type: "startBuild", minutes: 30 });
  const teams = await Promise.all(Array.from({ length: TEAMS }, (_, index) => addTeamAndLogin(`Lock Race ${index + 1}`)));

  const saves: Save[] = [];
  let lockRepliedAt = Infinity;
  const stopAt = Date.now() + LOCK_AFTER_MS + KEEP_SAVING_MS;
  const laptop = async (team: { id: string; cookie: string }, index: number) => {
    for (let round = 0; Date.now() < stopAt; round++) {
      const config = { ...STARTER_CHART, shortStackBB: SHORT_STACK_CHOICES[(round + index) % SHORT_STACK_CHOICES.length] };
      const sentAt = Date.now();
      const reply = await call("/api/config", { cookie: team.cookie, json: { config } });
      const saved = reply.body.saved as { v: number; savedAt: number } | undefined;
      saves.push({ team: team.id, sentAt, status: reply.status, v: saved?.v, savedAt: saved?.savedAt });
    }
  };
  const lock = (async () => {
    await new Promise((resolve) => setTimeout(resolve, LOCK_AFTER_MS));
    await gmAction({ type: "lock" });
    lockRepliedAt = Date.now();
  })();
  await Promise.all([lock, ...teams.flatMap((team) => Array.from({ length: LAPTOPS_PER_TEAM }, (_, index) => laptop(team, index)))]);

  const final = await call("/api/gm/configs", { gm: true });
  const lockedAt = final.body.lockedAt as number;
  const accepted = saves.filter((save) => save.status === 200);
  const refused = saves.filter((save) => save.status === 423);
  const other = saves.filter((save) => save.status !== 200 && save.status !== 423);
  const landedAfterLock = accepted.filter((save) => (save.savedAt ?? 0) > lockedAt);
  const acceptedAfterReply = accepted.filter((save) => save.sentAt > lockRepliedAt);
  const finalTeams = final.body.teams as { id: string; v: number }[];
  const wrongVersion = teams.filter((team) => {
    const last = Math.max(0, ...accepted.filter((save) => save.team === team.id).map((save) => save.v ?? 0));
    return finalTeams.find((entry) => entry.id === team.id)?.v !== last;
  });

  console.log(`${saves.length} saves from ${TEAMS} teams x ${LAPTOPS_PER_TEAM} laptops: ${accepted.length} accepted, ${refused.length} refused after the lock, ${other.length} other errors`);
  console.log(`accepted saves stamped after the lock time, before the lock reached Redis: ${landedAfterLock.length}, latest ${Math.max(0, ...landedAfterLock.map((save) => (save.savedAt ?? 0) - lockedAt))} ms`);
  console.log(`saves sent after the lock reply that were accepted: ${acceptedAfterReply.length}`);
  console.log(`teams whose final version isn't their last accepted save: ${wrongVersion.length}`);
  const pass = acceptedAfterReply.length === 0 && wrongVersion.length === 0 && other.length === 0 && refused.length > 0;
  console.log(pass ? "PASS" : "FAIL");
  await removeAllTeams();
  await gmAction({ type: "reset" });
  process.exit(pass ? 0 : 1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
