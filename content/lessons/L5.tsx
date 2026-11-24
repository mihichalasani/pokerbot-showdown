"use client";

import { P, Section, Tip } from "@/components/learn/bits";
import { DecisionFlow } from "@/components/learn/DecisionFlow";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { HOUSE_BOTS } from "@/lib/bot/house";

export function Body() {
  return (
    <>
      <Section title="Why bet?">
        <P>Betting a good hand builds the pot while you&apos;re ahead, and makes weaker hands fold before they can catch up. Checking keeps the pot small and cheap.</P>
        <P>Betting a weak hand is a <strong>bluff</strong>. It wins when everyone else folds, so it works best against bots that fold to bets a lot, and worst against bots that call almost anything.</P>
      </Section>
      <Section title="How your bot decides after the flop">
        <DecisionFlow />
        <P>Aggression is set per street (flop, turn, river). Many players bet the flop often and slow down by the river, when calls cost more.</P>
        <Tip>a few bluffs keep opponents guessing. Too many, and callers take your chips. Coach notes after a test will tell you if that&apos;s happening.</Tip>
      </Section>
    </>
  );
}

const ANSWER = HOUSE_BOTS.findIndex((b) => b.id === "station");

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question="Against which house bot do bluffs work worst?"
      options={HOUSE_BOTS.map((b) => b.name)}
      answer={ANSWER}
      explain="A calling station calls almost every bet, so a bluff almost never makes it fold. Against it, bet your good hands and bluff less."
      hint="A bluff only wins if the other bot folds. Which bot hardly ever folds?"
    />
  );
}
