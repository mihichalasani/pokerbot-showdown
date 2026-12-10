import type { Look } from "./spriteGrid";

// Each team's snack is fixed by its team color, so the room can follow it (Jerome, Dec 10: look only,
// no picker). Keyed by the colors in lib/server/teams.ts; test/snackLook.test.ts checks every one has
// its own look. The snack's own color roughly matches the team color where a snack comes in it.

const LOOKS: Record<string, Look> = {
  "#ffc93c": { snack: "taco", flavor: 0, face: "happy", hat: "cowboy", extra: "none" },
  "#ff5a36": { snack: "sushi", flavor: 1, face: "dots", hat: "beanie", extra: "none" },
  "#8b7cf6": { snack: "dumpling", flavor: 0, face: "dots", hat: "visor", extra: "chain" },
  "#31c48d": { snack: "dumpling", flavor: 1, face: "happy", hat: "chef", extra: "none" },
  "#ff8fb1": { snack: "donut", flavor: 0, face: "shades", hat: "none", extra: "bowtie" },
  "#5fb4ff": { snack: "donut", flavor: 2, face: "dots", hat: "crown", extra: "none" },
  "#ffa94d": { snack: "sushi", flavor: 0, face: "happy", hat: "none", extra: "cards" },
  "#2ec4b6": { snack: "boba", flavor: 1, face: "dots", hat: "chef", extra: "none" },
  "#c77dff": { snack: "onigiri", flavor: 2, face: "sleepy", hat: "beanie", extra: "none" },
  "#9aa1b9": { snack: "onigiri", flavor: 0, face: "shades", hat: "none", extra: "chain" },
  "#f4a261": { snack: "cookie", flavor: 0, face: "happy", hat: "crown", extra: "cards" },
  "#90be6d": { snack: "toast", flavor: 0, face: "sleepy", hat: "visor", extra: "bowtie" },
};

const FALLBACK: Look = { snack: "cookie", flavor: 1, face: "dots", hat: "none", extra: "none" };

export const lookFor = (teamColor: string): Look => LOOKS[teamColor.toLowerCase()] ?? FALLBACK;
export const LOOK_COLORS = Object.keys(LOOKS);
