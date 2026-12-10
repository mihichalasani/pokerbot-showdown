import { BLINDS, blindsAt, HANDS_PER_LEVEL, type Level, MAX_HANDS, STARTING_STACK } from "./blinds";
import { type Card, shuffledDeck } from "./cards";
import { Hand } from "./hand";
import { normalize } from "./pots";
import { makeRng } from "./rng";
import { StatsBook } from "./stats";
import { addHand, type TagTally } from "./tagTally";
import type { Bot, Decision, HandEvent } from "./types";

export interface Entrant {
  name: string;
  bot: Bot;
}

/** Everything needed to replay a hand on the projector or the test page. */
export interface HandLog {
  handNo: number;
  button: number;
  sb: number;
  bb: number;
  ante: number;
  stacks: number[]; // at the start of the hand
  hole: Card[][];
  board: Card[];
  events: HandEvent[];
}

export interface TournamentOptions {
  seed: string | number;
  record?: boolean; // keep hand logs (costs memory; on for featured games and test samples)
  startingStack?: number;
  handsPerLevel?: number;
  schedule?: Level[];
  maxHands?: number;
}

/** The structure knobs, so a series can try a different structure without editing blinds.ts. */
export type Structure = Pick<TournamentOptions, "startingStack" | "handsPerLevel" | "schedule">;

export interface TournamentResult {
  places: number[];       // per entrant: 1 = winner
  bustHand: number[];     // per entrant: hand number they went out on, -1 if they never did
  hands: number;
  logs: HandLog[];
  stats: StatsBook;
  tags: TagTally[]; // per entrant: hand results for each tag it used in that hand
}

/** One single-table freezeout: play until one bot has every chip. Same seed and bots, same result. */
export function runTournament(entrants: Entrant[], opts: TournamentOptions): TournamentResult {
  const n = entrants.length;
  const handsPerLevel = opts.handsPerLevel ?? HANDS_PER_LEVEL;
  const schedule = opts.schedule ?? BLINDS;
  const maxHands = opts.maxHands ?? MAX_HANDS;
  let stacks: number[] = new Array(n).fill(opts.startingStack ?? STARTING_STACK);
  const stats = new StatsBook(n);
  const rngs = entrants.map((_, i) => makeRng(opts.seed, "bot", i));
  const out: number[] = []; // first out first
  const bustHand: number[] = new Array(n).fill(-1);
  const logs: HandLog[] = [];
  const tags: TagTally[] = entrants.map(() => ({}));
  let button = makeRng(opts.seed, "button").int(n);
  let handNo = 0;

  while (stacks.filter((s) => s > 0).length > 1 && handNo < maxHands) {
    const { sb, bb, ante } = blindsAt(handNo, handsPerLevel, schedule);
    const hand = new Hand({ stacks, button, sb, bb, ante, deck: shuffledDeck(makeRng(opts.seed, "deck", handNo)) });
    stats.startHand(hand.order);
    const usedTags: Set<string>[] = entrants.map(() => new Set());
    while (!hand.done) {
      const view = hand.view();
      const seat = view.seat;
      let d: Decision;
      try {
        d = entrants[seat].bot(view, { rng: rngs[seat], handNo, stats });
      } catch {
        d = { action: { type: "fold" }, reason: { text: "The bot hit an error, so it folded" } };
      }
      if (d.tag) usedTags[seat].add(d.tag);
      const action = normalize(d.action, view.legal);
      stats.record(view, action);
      hand.act(action, d.reason);
    }
    stats.endHand(hand.events);
    usedTags.forEach((used, seat) => {
      for (const tag of used) addHand(tags[seat], tag, (hand.stacks[seat] - hand.startStacks[seat]) / bb);
    });
    if (opts.record) {
      logs.push({ handNo, button, sb, bb, ante, stacks, hole: hand.hole, board: hand.board, events: hand.events });
    }

    // Busting in the same hand: whoever started the hand with fewer chips places lower.
    const busted = hand.order.filter((s) => hand.stacks[s] === 0).sort((a, b) => hand.startStacks[a] - hand.startStacks[b]);
    for (const s of busted) { out.push(s); bustHand[s] = handNo; }
    stacks = hand.stacks;
    handNo++;
    for (let k = 1; k <= n; k++) {
      if (stacks[(button + k) % n] > 0) { button = (button + k) % n; break; }
    }
  }

  // Normally just the winner is left. If maxHands hit, rank the rest by stack.
  const alive = stacks.flatMap((s, i) => (s > 0 ? [i] : [])).sort((a, b) => stacks[a] - stacks[b]);
  out.push(...alive);
  const places = new Array(n).fill(0);
  out.forEach((s, k) => (places[s] = n - k));
  return { places, bustHand, hands: handNo, logs, stats, tags };
}
