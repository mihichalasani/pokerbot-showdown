"use client";

import { P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { MIN_HANDS_FOR_RULES } from "@/lib/bot/rules";

const STATS: [name: string, what: string][] = [
  ["Plays hands (VPIP)", "How often it puts chips in before the flop by choice. High means loose, low means tight."],
  ["Raises preflop (PFR)", "How often it raises before the flop. Close to VPIP means it raises most hands it plays."],
  ["Bets or raises after the flop", "How aggressive it is once the flop is out."],
  ["Folds to a bet", "How often it gives up when someone bets after the flop. High means bluffs work on it."],
];

const STYLES: [name: string, look: string][] = [
  ["Tight", "low VPIP. When it plays, it means it."],
  ["Loose", "high VPIP, mostly calling."],
  ["Maniac", "high VPIP and PFR, bets and raises constantly."],
  ["Calling station", "high VPIP, rarely raises, rarely folds to a bet."],
];

export function Body() {
  return (
    <>
      <Section title="Four stats your bot tracks">
        <P>During a tournament, your bot keeps stats on every opponent. They&apos;re rates from 0% to 100%.</P>
        <dl style={{ margin: 0, display: "grid", gap: 8 }}>
          {STATS.map(([name, what]) => (
            <div key={name}><dt style={{ fontWeight: 700 }}>{name}</dt><dd style={{ margin: 0, fontSize: 15 }}>{what}</dd></div>
          ))}
        </dl>
      </Section>
      <Section title="Spotting styles">
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
          {STYLES.map(([name, look]) => <li key={name}><strong>{name}:</strong> {look}</li>)}
        </ul>
      </Section>
      <Section title="If/then rules">
        <P>A rule changes one setting while a stat says something: &quot;If <em>the raiser</em> folds to a bet more than 60% of the time, add 20% to bluff frequency.&quot; The raiser is whoever bet or raised last on this street. The table is the average of everyone still in the hand.</P>
        <P>Rules wait until an opponent has played {MIN_HANDS_FOR_RULES} hands, so a few lucky hands can&apos;t fool them. You can have up to 5.</P>
        <Tip>rules let your bot change its play against one style without playing worse against everyone else.</Tip>
      </Section>
    </>
  );
}

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question="The raiser folds to a bet 70% of the time. Which rule takes advantage of that?"
      options={["Add 20% to bluff frequency", "Add 20% to call threshold", "Subtract 20% from aggression"]}
      answer={0}
      explain="A bot that folds to most bets is the perfect target for bluffs: more of them win the pot right away."
      hint="If they fold to most bets, what kind of bet wins more often against them?"
    />
  );
}
