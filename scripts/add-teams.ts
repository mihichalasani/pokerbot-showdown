// Adds the real teams from a roster file through the GM API and prints each join code.
// The roster stays out of the repo (it lists people's names). Format: [{ "name": "Ana & Bo", "members": ["Ana Lee", "Bo Kim"] }]
// Run: GM_KEY=... npx tsx scripts/add-teams.ts --roster /path/to/roster.json [--url http://localhost:3000]
import { readFileSync } from "node:fs";

const arg = (name: string, fallback: string) => {
  const index = process.argv.indexOf(`--${name}`);
  return index > 0 ? process.argv[index + 1] : fallback;
};
const BASE_URL = arg("url", "http://localhost:3000");
const ROSTER = arg("roster", "");
const GM_KEY = process.env.GM_KEY ?? "";

interface Entry { name: string; members: string[] }

async function main() {
  if (!ROSTER || !GM_KEY) throw new Error("Give --roster <file> and set GM_KEY.");
  const roster = JSON.parse(readFileSync(ROSTER, "utf8")) as Entry[];
  for (const entry of roster) {
    const response = await fetch(`${BASE_URL}/api/gm/teams`, {
      method: "POST", headers: { "content-type": "application/json", "x-gm-key": GM_KEY }, body: JSON.stringify(entry),
    });
    const body = (await response.json().catch(() => ({}))) as { team?: { code: string }; error?: string };
    if (!response.ok || !body.team) throw new Error(`${entry.name}: ${response.status} ${body.error ?? ""}`);
    console.log(`${body.team.code}  ${entry.name}`);
  }
  console.log(`\nAdded ${roster.length} teams to ${BASE_URL}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
