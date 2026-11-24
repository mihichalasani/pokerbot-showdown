"use client";

import { BetSize } from "@/components/learn/BetSize";
import { P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Body() {
  return (
    <>
      <Section title="Bet size is a share of the pot">
        <P>Your bot bets the same share of the pot every time. With a pot of 400, 50% is a bet of 200 and 100% is 400. A raise adds that share on top of what it costs to call.</P>
        <BetSize />
      </Section>
      <Section title="Pressure vs risk">
        <P>Bigger bets win more when called, push more hands to fold, and give callers worse pot odds. But when your bot is wrong, it loses more.</P>
        <P>Smaller bets risk less and keep weaker hands in, which is good when you&apos;re ahead and want to be called.</P>
        <Tip>bet size applies to both good hands and bluffs. If it&apos;s huge, your bluffs get expensive.</Tip>
      </Section>
    </>
  );
}

const POT = 200;
const BET = POT; // 100% of the pot
const NEED = BET / (POT + 2 * BET);
const OPTIONS = [0.2, 0.25, 1 / 3, 0.5];

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question={`The pot is ${POT} and your bot bets 100% of the pot. What share of the time does a caller need to win?`}
      options={OPTIONS.map(pct)}
      answer={OPTIONS.findIndex((o) => Math.abs(o - NEED) < 1e-9)}
      explain={`The bet is ${BET}. The caller pays ${BET} to win ${POT + 2 * BET} (the pot, your bet, their call): ${BET} / ${POT + 2 * BET} = ${pct(NEED)}.`}
      hint="It's the same pot odds math as lesson 4, from the caller's side. Add the pot, your bet and their call."
    />
  );
}
