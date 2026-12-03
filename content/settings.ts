// The "?" text for every setting: what it does, the tradeoff, an example hand.
// Must match what lib/bot/configBot.ts actually does. If the bot logic changes, change this too.

export interface SettingHelp {
  title: string;
  what: string;
  tradeoff: string;
  example: string;
  lesson: number; // the optional lesson that explains it in more depth
}

export type HelpTopic = "ranges" | "aggression" | "bluff" | "betSize" | "callThreshold" | "shortStackBB" | "rules";

export const SETTING_HELP: Record<HelpTopic, SettingHelp> = {
  ranges: {
    title: "Starting hands",
    what: "Which two-card starting hands your bot plays. Pick a style (Picky, Balanced or Loose) to set every seat at once, or fine-tune one hand group and one seat at a time. Raise: open with a raise, and re-raise once if someone raised first. Call: join in cheaply, or call a single raise. Fold: give the hand up.",
    tradeoff: "Play too few hands and the blinds eat you. Play too many and weak hands lose big pots after the flop.",
    example: "From the late seat, two high cards like K-J are often worth a raise. From an early seat, with several players still to act, they're often a fold.",
    lesson: 3,
  },
  aggression: {
    title: "Aggression",
    what: "How often your bot bets with a good hand (hand strength above your call threshold) when nobody has bet yet. Facing a bet with a strong hand (80%+), it's how often the bot raises instead of calling.",
    tradeoff: "Betting builds the pot when you're ahead and makes opponents fold, but it also tells them you're strong.",
    example: "Flop 60%: with a good hand on the flop and no bet yet, your bot bets about 6 times out of 10.",
    lesson: 5,
  },
  bluff: {
    title: "Bluff frequency",
    what: "How often your bot bets or raises anyway with a weak hand (hand strength below your call threshold).",
    tradeoff: "A few bluffs win pots you'd otherwise lose and keep opponents guessing. Too many, and callers take your chips.",
    example: "15%: about 1 in 7 weak hands bets. Works best against bots that fold to bets a lot.",
    lesson: 5,
  },
  betSize: {
    title: "Bet size",
    what: "How big your bot's bets are, as a share of the pot. Raises add the same share on top of what it takes to call.",
    tradeoff: "Big bets win more when called and push more folds, but cost more when you're wrong.",
    example: "The pot is 400. At 66%, your bot bets about 264.",
    lesson: 6,
  },
  callThreshold: {
    title: "Call threshold",
    what: "The hand strength your bot needs to keep going after the flop. Hand strength is how often your hand would beat one random hand by the river. Facing a bet, the bot calls only if its strength beats both this threshold and the pot odds.",
    tradeoff: "Higher means fewer bad calls but more pots given up. Lower means more showdowns, often as the loser.",
    example: "Threshold 35%, hand strength 44%, pot odds need 25%: it calls. With strength 30%, it folds.",
    lesson: 4,
  },
  shortStackBB: {
    title: "Short-stack mode",
    what: "Below this many big blinds, your bot keeps it simple before the flop: any hand in its range goes all-in, everything else folds. 0 turns it off.",
    tradeoff: "With a small stack, small raises just leak chips. All-in puts the most pressure on, but you can go out.",
    example: "Set to 12: with 900 chips and blinds of 50/100 (9 big blinds), AJo in your late range goes all-in.",
    lesson: 7,
  },
  rules: {
    title: "If/then rules",
    what: "Rules change a setting when an opponent's stats say something. \"The raiser\" is whoever bet or raised last on this street. \"The table\" is the average of everyone still in the hand. A rule waits until a bot has played 10 hands.",
    tradeoff: "Rules let you exploit one style without playing worse against everyone else. Too many can fight each other.",
    example: "If the raiser folds to a bet more than 60% of the time, add 20% to bluff frequency.",
    lesson: 8,
  },
};
