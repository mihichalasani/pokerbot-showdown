"use client";

import { CardRow, P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { PotOdds } from "@/components/learn/PotOdds";
import { PREFLOP_EQUITY } from "@/lib/bot/preflopEquity";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Body() {
  return (
    <>
      <Section title="Hand strength">
        <P>Your bot asks one question at every decision: how often would this hand beat one random hand if all the cards were dealt out? That number is its <strong>hand strength</strong>.</P>
        <P>Before the flop, <CardRow cards="As Ah" size="sm" label="pair of aces" /> is about {pct(PREFLOP_EQUITY.AA)} and <CardRow cards="7d 2c" size="sm" label="seven, two offsuit" /> is about {pct(PREFLOP_EQUITY["72o"])}. Hand strength changes as the board comes out.</P>
      </Section>
      <Section title="Pot odds">
        <P>Pot odds compare what a call costs with what you could win. The pot is 300 and an opponent bets 100. You call 100 to win a pot of 500 (300 + their 100 + your 100). So the call only needs to win 100 / 500 = 20% of the time to pay off.</P>
        <PotOdds />
      </Section>
      <Section title="Your call threshold">
        <P>Facing a bet, your bot calls only if its hand strength beats <strong>both</strong> your call threshold and the pot odds. With no bet to face, hands above the threshold count as good hands (more on that in lesson 5).</P>
        <Tip>a low threshold calls a lot, which is good against bluffers. A high one gives up more, which is good against bots that only bet strong hands.</Tip>
      </Section>
    </>
  );
}

const POT = 600;
const BET = 200;
const NEED = BET / (POT + BET + BET);
const OPTIONS = [0.2, 0.25, 1 / 3, 0.5];

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question={`The pot is ${POT} and an opponent bets ${BET}. Your hand strength is 30%. What share of the time does a call need to win to pay off?`}
      options={OPTIONS.map(pct)}
      answer={OPTIONS.findIndex((o) => Math.abs(o - NEED) < 1e-9)}
      explain={`You call ${BET} to win a pot of ${POT + BET + BET}: ${BET} / ${POT + BET + BET} = ${pct(NEED)}. Your 30% beats that, so if your call threshold is 30% or lower, your bot calls.`}
      hint={`Add up the whole pot after you call: ${POT}, their ${BET}, and your ${BET}. Then divide your call by that.`}
    />
  );
}
