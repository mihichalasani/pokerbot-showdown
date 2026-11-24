import type { Card } from "./cards";
import { evaluate } from "./evaluate";
import type { Rng } from "./rng";

// "Hand strength" as the lessons define it: how often your hand beats ONE random hand
// if the rest of the board runs out (ties count half). Exact on the river, Monte Carlo before.

export const STRENGTH_SAMPLES = 300;

const hero = new Int32Array(7);
const opp = new Int32Array(7);
const live = new Int32Array(52);

export function handStrength(hole: Card[], board: Card[], rng: Rng, samples = STRENGTH_SAMPLES): number {
  let liveCount = 0;
  for (let c = 0; c < 52; c++) {
    if (c !== hole[0] && c !== hole[1] && !board.includes(c)) live[liveCount++] = c;
  }
  hero[0] = hole[0];
  hero[1] = hole[1];
  for (let i = 0; i < board.length; i++) hero[2 + i] = opp[2 + i] = board[i];

  if (board.length === 5) return riverExact(liveCount);

  const missing = 5 - board.length;
  let score = 0;
  for (let s = 0; s < samples; s++) {
    // Partial Fisher-Yates: draw 2 opponent cards plus the missing board cards.
    const need = 2 + missing;
    for (let k = 0; k < need; k++) {
      const j = k + rng.int(liveCount - k);
      const t = live[k];
      live[k] = live[j];
      live[j] = t;
    }
    opp[0] = live[0];
    opp[1] = live[1];
    for (let m = 0; m < missing; m++) hero[2 + board.length + m] = opp[2 + board.length + m] = live[2 + m];
    const h = evaluate(hero, 7);
    const o = evaluate(opp, 7);
    score += h > o ? 1 : h === o ? 0.5 : 0;
  }
  return score / samples;
}

function riverExact(liveCount: number): number {
  const h = evaluate(hero, 7);
  let score = 0;
  let total = 0;
  for (let i = 0; i < liveCount; i++) {
    for (let j = i + 1; j < liveCount; j++) {
      opp[0] = live[i];
      opp[1] = live[j];
      const o = evaluate(opp, 7);
      score += h > o ? 1 : h === o ? 0.5 : 0;
      total++;
    }
  }
  return score / total;
}
