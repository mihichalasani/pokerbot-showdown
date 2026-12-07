import { test } from "node:test";
import assert from "node:assert/strict";
import { parseConfig, STARTER_CONFIG, type BotConfig, type Rule } from "../lib/bot/config";
import { configBot } from "../lib/bot/configBot";
import { handLabel } from "../lib/bot/hands";
import { HOUSE_BOTS } from "../lib/bot/house";
import { applyRules } from "../lib/bot/rules";
import { makeRng } from "../lib/poker/rng";
import { StatsBook } from "../lib/poker/stats";
import { runTournament } from "../lib/poker/tournament";
import type { Decision } from "../lib/poker/types";
import { newHand, play } from "./helpers";

const ctx = () => ({ rng: makeRng("bot-test"), handNo: 0, stats: new StatsBook(9) });
const decideFor = (cfg: BotConfig, hand: ReturnType<typeof newHand>): Decision => configBot(cfg)(hand.view(), ctx());
const withSettings = (patch: Partial<BotConfig>): BotConfig => ({ ...STARTER_CONFIG, ...patch });

test("starter and house configs pass validation untouched", () => {
  for (const cfg of [STARTER_CONFIG, ...HOUSE_BOTS.map((b) => b.config)]) {
    const { config, errors } = parseConfig(JSON.parse(JSON.stringify(cfg)));
    assert.deepEqual(errors, []);
    assert.deepEqual(config, cfg);
  }
});

test("bad config values are clamped or dropped, and reported", () => {
  const raw = { ...JSON.parse(JSON.stringify(STARTER_CONFIG)), bluff: 7, betSize: "big", rules: [{ if: {}, then: {} }] };
  raw.ranges.late.ZZ = "raise";
  const { config, errors } = parseConfig(raw);
  assert.equal(config.bluff, 1);
  assert.equal(config.betSize, STARTER_CONFIG.betSize);
  assert.equal(config.ranges.late.ZZ, undefined);
  assert.equal(config.rules.length, 0);
  assert.equal(errors.length, 3);
});

test("a saved rule has only its recognized fields", () => {
  const expected: Rule = {
    if: { who: "raiser", stat: "foldToBet", op: ">", value: 0.6 },
    then: { setting: "bluff", op: "+", value: 0.2 },
  };
  const submitted = {
    if: { ...expected.if, extra: { label: "condition" } },
    then: { ...expected.then, extra: { label: "adjustment" } },
    extra: { label: "rule" },
  };
  const { config, errors } = parseConfig({ ...STARTER_CONFIG, rules: [submitted] });

  assert.deepEqual(errors, []);
  assert.deepEqual(JSON.parse(JSON.stringify(config)).rules, [expected]);
  assert.notStrictEqual(config.rules[0], submitted);
  assert.notStrictEqual(config.rules[0].if, submitted.if);
  assert.notStrictEqual(config.rules[0].then, submitted.then);
});

test("hand labels", () => {
  const h = newHand([1000, 1000, 1000], 0, { 0: "Ah Kh", 1: "7c 2d", 2: "9s 9d" });
  assert.equal(handLabel(h.hole[0]), "AKs");
  assert.equal(handLabel(h.hole[1]), "72o");
  assert.equal(handLabel(h.hole[2]), "99");
});

test("opens Raise hands to 2.5 big blinds and folds hands outside the range", () => {
  const strong = newHand([1000, 1000, 1000], 0, { 0: "As Ad" });
  const d = decideFor(STARTER_CONFIG, strong);
  assert.deepEqual(d.action, { type: "raise", to: 50 });
  assert.match(d.reason!.text, /^Raised to 50: AA is a Raise hand from the late seat/);
  const junk = newHand([1000, 1000, 1000], 0, { 0: "7c 2d" });
  assert.equal(decideFor(STARTER_CONFIG, junk).action.type, "fold");
});

test("short stack mode goes all-in with range hands", () => {
  const h = newHand([150, 1000, 1000], 0, { 0: "As Kd" }); // 7.5 big blinds
  const d = decideFor(withSettings({ shortStackBB: 12 }), h);
  assert.deepEqual(d.action, { type: "raise", to: 150 });
  assert.match(d.reason!.text, /^All-in: short stack/);
});

test("postflop: weak hands fold to a bet, strong hands raise when aggression is maxed", () => {
  const board = "Ks 8d 3c 2h 5s";
  const setup = (hero: string) => {
    const h = newHand([1000, 1000, 1000], 0, { 0: hero }, board);
    play(h, [0, "c"], [1, "c"], [2, "x"], [1, 40], [2, "f"]); // flop: seat 1 bets 40 into 60
    return h;
  };
  const passive = withSettings({ bluff: 0, aggression: { flop: 1, turn: 1, river: 1 } });
  const weak = decideFor(passive, setup("7c 6d"));
  assert.equal(weak.action.type, "fold");
  assert.match(weak.reason!.text, /hand strength \d+% is below its call threshold/);
  const strong = decideFor(passive, setup("Kd Kh"));
  assert.equal(strong.action.type, "raise");
  assert.match(strong.reason!.text, /is strong/);
});

test("rules fire on opponent stats and say so", () => {
  const h = newHand([1000, 1000, 1000], 0);
  play(h, [0, "c"], [1, "c"], [2, "x"], [1, 40]); // seat 1 is the raiser, seat 2 to act
  const stats = { line: () => ({ hands: 30, vpip: 0.5, pfr: 0.1, aggression: 0.2, foldToBet: 0.7, showdowns: 0, showdownWin: 0 }) } as unknown as StatsBook;
  const cfg = withSettings({ bluff: 0.1, rules: [{ if: { who: "raiser", stat: "foldToBet", op: ">", value: 0.6 }, then: { setting: "bluff", op: "+", value: 0.2 } }] });
  const { s, fired } = applyRules(cfg, h.view(), stats);
  assert.ok(Math.abs(s.bluff - 0.3) < 1e-9);
  assert.match(fired[0], /The raiser folds to a bet 70% \(> 60%\), so bluff frequency \+20%/);
});

test("house bots play full tournaments: legal, reproducible, every action explained", () => {
  const entrants = [...HOUSE_BOTS, { name: "Starter", config: STARTER_CONFIG }].map((b) => ({ name: b.name, bot: configBot(b.config) }));
  const a = runTournament(entrants, { seed: "house", record: true });
  const b = runTournament(entrants.map((e) => ({ ...e, bot: configBot(HOUSE_BOTS.find((h) => h.name === e.name)?.config ?? STARTER_CONFIG) })), { seed: "house" });
  assert.deepEqual(a.places, b.places);
  const acts = a.logs.flatMap((l) => l.events.filter((e) => e.t === "act"));
  assert.ok(acts.length > 100);
  assert.ok(acts.every((e) => e.t === "act" && e.reason && e.reason.text.length > 10));
});
