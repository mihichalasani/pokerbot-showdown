"use client";

import { CardRow, P, Section, Tip } from "@/components/learn/bits";
import { HandRankings } from "@/components/learn/HandRankings";
import { HandSteps } from "@/components/learn/HandSteps";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { parseCards } from "@/lib/poker/cards";
import { evaluate, handName } from "@/lib/poker/evaluate";
import { FINAL_GAMES } from "@/lib/sim/formats";

export function Body() {
  return (
    <>
      <Section title="The goal">
        <P>Every bot starts a tournament with 1,500 chips. A bot that runs out is out. The last bot with chips wins the tournament.</P>
        <P>In the final, every bot plays {FINAL_GAMES.toLocaleString("en-US")} tournaments against all the others. The bot that wins the most tournaments wins the event.</P>
      </Section>
      <Section title="One hand, step by step">
        <HandSteps />
      </Section>
      <Section title="Your choices on each turn">
        <P><strong>Fold</strong> to give up the hand. <strong>Check</strong> to pass when nobody has bet. <strong>Call</strong> to match a bet. <strong>Bet</strong> or <strong>raise</strong> to put in more and make others pay to stay.</P>
        <Tip>most hands never reach a showdown. Someone bets and everyone else folds. You can win a pot without the best cards.</Tip>
      </Section>
      <Section title="What beats what">
        <HandRankings />
      </Section>
    </>
  );
}

// Worked out with the real evaluator, so the answer can't disagree with the game.
const BOARD = "Ks 9h 9d 4c 2s";
const A = "Kh Qc";
const B = "9s 3h";
const value = (hole: string) => evaluate(parseCards(`${hole} ${BOARD}`));
const [va, vb] = [value(A), value(B)];
const ANSWER = va > vb ? 0 : vb > va ? 1 : 2;

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question={
        <div style={{ display: "grid", gap: 8 }}>
          <span>The board is <CardRow cards={BOARD} size="sm" label="king of spades, nine of hearts, nine of diamonds, four of clubs, two of spades" />. Who wins?</span>
          <span>Bot A has <CardRow cards={A} size="sm" label="king of hearts, queen of clubs" />. Bot B has <CardRow cards={B} size="sm" label="nine of spades, three of hearts" />.</span>
        </div>
      }
      options={["Bot A", "Bot B", "It's a tie"]}
      answer={ANSWER}
      explain={`Bot B has ${handName(vb).toLowerCase()} (three nines), which beats bot A's ${handName(va).toLowerCase()} (kings and nines).`}
      hint="Make each bot's best 5 cards from its own 2 plus the 5 on the board, then check the list above."
    />
  );
}
