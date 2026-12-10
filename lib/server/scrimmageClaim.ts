import { runScript, type Script } from "./store";

// One scrimmage per slot, however many /screen tabs are open (Jerome, Dec 10). Each screen asks to
// claim the slot before running it; the first one gets it and the rest skip. Without this, two open
// screens each ran one, and teams saw two scrimmages in a row with different luck.

export const CLAIM_KEY = "pbs:scrim:claim";

/**
 * Claim a slot in one Redis step: true for the first claim of this slot, false after that.
 * The key holds the last claimed slot, as "build start:slot", so a new build starts fresh.
 */
const CLAIM_SLOT: Script = {
  lua: `
if redis.call('GET', KEYS[1]) == ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[1])
return 1
`,
  inMemory: ([key], [slot], call) => {
    if (call("GET", key) === slot) return 0;
    call("SET", key, slot);
    return 1;
  },
};

export async function claimScrimmageSlot(buildStartedAt: number, slot: number): Promise<boolean> {
  return Number(await runScript(CLAIM_SLOT, [CLAIM_KEY], [`${buildStartedAt}:${slot}`])) === 1;
}
