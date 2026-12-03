import type { BotConfig } from "../bot/config";
import { TOO_FEW_HANDS, TOO_MANY_HANDS } from "../bot/styles";
import type { StatLine } from "../poker/stats";

// Coach notes after a test run: simple rules on the stats, written in the lessons' words. No AI.
// "fix" notes point at a setting to change; "good" notes say what's working.

export interface CoachNote {
  tone: "fix" | "good";
  text: string;
  setting?: "ranges" | "aggression" | "bluff" | "betSize" | "callThreshold" | "shortStackBB";
}

export interface RunSummary {
  stats: StatLine;
  games: number;
  players: number;
  winRate: number;
  avgFinish: number;
  placeCounts: number[]; // index 0 = times finished 1st
}

const MAX_FIX_NOTES = 4;
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function coachNotes(r: RunSummary, cfg: BotConfig): CoachNote[] {
  const s = r.stats;
  const fair = 1 / r.players; // win rate of a bot no better than the others
  const fix: CoachNote[] = [];
  const add = (cond: boolean, text: string, setting?: CoachNote["setting"]) => { if (cond) fix.push({ tone: "fix", text, setting }); };

  const middle = (r.players + 1) / 2;
  add(r.avgFinish < middle - 0.5 && r.winRate < fair,
    `You often last a long time (average finish ${r.avgFinish.toFixed(1)}) but win only ${pct(r.winRate)} of games. The final counts wins, so surviving isn't enough: you need to take some risks to win the last chips.`, "ranges");
  add(r.placeCounts[r.players - 1] / r.games > 2 * fair,
    `You were the first bot out in ${pct(r.placeCounts[r.players - 1] / r.games)} of games. Something loses big pots early: try a higher call threshold, or fold more hand groups.`, "callThreshold");
  add(s.vpip < TOO_FEW_HANDS,
    `You play only ${pct(s.vpip)} of hands. Waiting for monsters means the blinds slowly eat your stack. Pick a looser style, or set more hand groups to Call or Raise, especially from the late seat.`, "ranges");
  add(s.vpip > TOO_MANY_HANDS,
    `You play ${pct(s.vpip)} of hands. Weak hands lose chips after the flop. Pick a pickier style, or set your weakest hand groups to Fold, especially from early seats.`, "ranges");
  add(s.vpip - s.pfr > 0.15,
    `Before the flop you call much more than you raise (you play ${pct(s.vpip)} of hands but raise ${pct(s.pfr)}). Raising takes the lead and can win the blinds right away. Try switching some hand groups from Call to Raise.`, "ranges");
  add(s.aggression < 0.25,
    `After the flop you bet or raise only ${pct(s.aggression)} of the time, so you need the best hand to win. Try turning aggression up.`, "aggression");
  add(s.aggression > 0.65 && s.showdowns > 20 && s.showdownWin < 0.45,
    `You bet a lot after the flop (${pct(s.aggression)}) but win only ${pct(s.showdownWin)} at showdown. Opponents are calling you down. Bluff less, or bet smaller.`, "bluff");
  add(s.foldToBet > 0.6,
    `You fold to ${pct(s.foldToBet)} of bets after the flop. Aggressive bots will push you off pots. Lower your call threshold a little, or add a rule for raisers who bet a lot.`, "callThreshold");
  add(s.foldToBet < 0.25 && s.showdowns > 20 && s.showdownWin < 0.5,
    `You almost never fold to a bet (${pct(s.foldToBet)}) and win only ${pct(s.showdownWin)} at showdown. Raise your call threshold.`, "callThreshold");
  add(s.showdowns > 20 && s.showdownWin < 0.45 && s.foldToBet >= 0.25,
    `You win only ${pct(s.showdownWin)} of showdowns: you're getting there with weak hands. Raise your call threshold.`, "callThreshold");
  add(cfg.shortStackBB === 0,
    `Short-stack mode is off. Late in a tournament, going all-in or folding with a small stack is often the best play.`, "shortStackBB");

  const good: CoachNote[] = [];
  if (r.winRate >= 1.5 * fair) good.push({ tone: "good", text: `You win ${pct(r.winRate)} of games, well above the ${pct(fair)} an average bot would. Nice.` });
  else if (s.showdowns > 20 && s.showdownWin >= 0.6) good.push({ tone: "good", text: `You win ${pct(s.showdownWin)} of showdowns, so your call threshold picks good spots.` });

  return [...fix.slice(0, MAX_FIX_NOTES), ...good];
}
