"use client";

import { useState } from "react";
import { CardRow, P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { CATEGORY_LABELS, SITUATION_LABELS } from "@/lib/bot/chartWords";
import { boardFor, ROW_EXAMPLES, rowOf } from "./chartExamples";

// "Your strategy chart" (v2): what the rows and columns mean, and a rule of thumb for each row.
// No ready-made chart (Jerome, Dec 10): teams still choose every square themselves.

const RULES_OF_THUMB: Record<string, string> = {
  monster: "A good start is to bet when it's checked to you, raise a small bet, and at least call a big one. You usually want the pot big.",
  strong: "A good start is to bet when it's checked to you and call bets. You're usually ahead.",
  medium: "A good start is to check or bet small when it's checked to you, call a small bet, and fold to a big one.",
  draw: "A good start is to check or bet small. A small bet is usually worth a call, a big one usually isn't.",
  nothing: "A good start is to check when you can and fold to bets.",
};

export function Body() {
  return (
    <>
      <Section title="Rows: what you're holding">
        <P>After the flop, your bot sorts its hand into one of five rows, using its two cards and the cards on the table.</P>
        {ROW_EXAMPLES.map((example) => {
          const board = boardFor(example.expected);
          return (
            <P key={example.hole}>
              <strong>{CATEGORY_LABELS[rowOf(example.hole, board)]}</strong>: <CardRow cards={example.hole} size="sm" label={example.label} /> on a board of <CardRow cards={board} size="sm" />. {RULES_OF_THUMB[example.expected]}
            </P>
          );
        })}
        <P>These are a starting point, not the best chart. Test changes: bluff some NOTHING hands, raise some draws, and see what your squares say.</P>
      </Section>
      <Section title="Columns: what the others did">
        <P><strong>{SITUATION_LABELS["checked-to"]}</strong>: nobody has bet yet on this card. <strong>{SITUATION_LABELS["small-bet"]}</strong>: someone bet half the pot or less. <strong>{SITUATION_LABELS["big-bet"]}</strong>: someone bet more than half the pot, or raised.</P>
        <Tip>each square is one choice. Change the squares your practice results say are losing chips, one or two at a time.</Tip>
      </Section>
    </>
  );
}

const QUESTIONS = [
  {
    question: "The board is K♦ 8♣ 2♥ and your bot holds K♠ 8♠. Which row is it in?",
    options: ["MONSTER", "STRONG", "MEDIUM"],
    answer: 0,
    explain: "Two pair, kings and eights, and both your cards help make it. That's a MONSTER.",
    hint: "Your cards pair both the king and the eight on the board.",
  },
  {
    question: "The pot is 300 and an opponent bets 200. Which column?",
    options: ["SMALL BET", "BIG BET"],
    answer: 1,
    explain: "Half of 300 is 150. 200 is more than that, so it's a BIG BET.",
    hint: "Compare the bet with half the pot before the bet.",
  },
  {
    question: "Your bot has a DRAW and faces a BIG BET. What does the rule of thumb say?",
    options: ["FOLD", "CALL", "RAISE 2/3"],
    answer: 0,
    explain: "A big bet usually asks a draw to pay too much for the cards it still needs, so a good start is to fold.",
    hint: "Look at the rule of thumb for the DRAW row.",
  },
];

/** Three questions in a row. The lesson counts as done once all three are right. */
export function Check({ onPass }: CheckProps) {
  const [right, setRight] = useState<number[]>([]);
  function passed(index: number) {
    const next = right.includes(index) ? right : [...right, index];
    setRight(next);
    if (next.length === QUESTIONS.length) onPass();
  }
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {QUESTIONS.map((question, index) => <MultipleChoice key={index} {...question} onPass={() => passed(index)} />)}
    </div>
  );
}
