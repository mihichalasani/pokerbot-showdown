"use client";

import { CardRow, P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { groupOf, HAND_GROUPS } from "@/lib/bot/groups";
import { handLabel } from "@/lib/bot/hands";
import { parseCards } from "@/lib/poker/cards";

export function Body() {
  return (
    <>
      <Section title="Your two cards">
        <P>Before the flop, all your bot knows is its own two cards. Three things matter: how high they are, whether they&apos;re a pair, and whether they share a suit.</P>
        <P>
          <CardRow cards="Ah Kh" size="sm" label="ace and king of hearts" /> is an ace and a king of the <strong>same suit</strong>.{" "}
          <CardRow cards="Ah Kd" size="sm" label="ace of hearts, king of diamonds" /> is the same two ranks in <strong>different suits</strong>.
          Same suit is a little better, because it can turn into a flush.
        </P>
      </Section>
      <Section title="Hands come in groups">
        <P>The builder sorts hands into groups, the way players talk about them, strongest first:</P>
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
          {HAND_GROUPS.map((g) => (
            <li key={g.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px" }}>
              <CardRow cards={g.cards} size="sm" label={g.name} />
              <strong style={{ fontSize: 15 }}>{g.name}</strong>
              <span className="muted" style={{ fontSize: 14 }}>{g.examples}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Pick a style first">
        <P>
          The builder starts with one question: how picky is your bot? <strong>Picky</strong> plays only great hands, <strong>Balanced</strong> plays
          strong hands early and more from late seats, and <strong>Loose</strong> plays lots of hands. A style sets all four seats at once, and all
          three can win.
        </P>
        <P>Under it, a meter shows how often your bot plays, and <strong>Deal another hand</strong> shows what it does with a random hand from each seat.</P>
      </Section>
      <Section title="Raise, call or fold">
        <P>Want more control? Open <strong>Fine-tune by seat</strong> and pick what your bot does for each group, one seat at a time. <strong>Raise</strong> opens with a raise, and re-raises once if someone raised first. <strong>Call</strong> joins in cheaply, or calls a single raise. <strong>Fold</strong> gives the hand up.</P>
        <Tip>big pairs and an ace with a big card win most often, so raise them. Small pairs and suited connectors are cheap tries: worth calling with from late seats, where you see what everyone else did first.</Tip>
      </Section>
    </>
  );
}

// Worked out from the real groups, so the answer can't drift from the builder.
const DEALT = "Ac 6d";
const ANSWER_NAME = groupOf(handLabel(parseCards(DEALT))).name;
const OPTIONS = ["Ace with a big card", "Ace with a small card, same suit", "Ace with a small card, mixed suits", "Everything else"];

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question={<span>Your bot is dealt <CardRow cards={DEALT} size="sm" label="ace of clubs, six of diamonds" />. Which group is that?</span>}
      options={OPTIONS}
      answer={OPTIONS.indexOf(ANSWER_NAME)}
      explain="An ace with a 6 is an ace with a small card, and clubs and diamonds are different suits."
      hint="Is the second card big (10 or higher) or small? Then check whether the two suits match."
    />
  );
}
