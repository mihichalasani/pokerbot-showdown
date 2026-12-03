"use client";

import { P, Section, Tip } from "@/components/learn/bits";
import { GROUP_COLORS, GROUP_NAMES, groupsFor, MiniTable } from "@/components/learn/MiniTable";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import type { SeatGroup } from "@/lib/poker/types";

const GROUPS: SeatGroup[] = ["early", "middle", "late", "blinds"];

export function Body() {
  return (
    <>
      <Section title="Acting last is an advantage">
        <P>The bot that acts last sees what everyone else did first: who bet, who checked, who folded. It decides with more information.</P>
        <P>After the flop, the dealer acts last on every street. So the seats just before the dealer are the best seats, and the ones right after the blinds are the worst.</P>
      </Section>
      <Section title="The four seat groups">
        <MiniTable players={8} button={4} />
        <ul style={{ margin: 0, paddingLeft: 0, listStyle: "none", display: "grid", gap: 6 }}>
          {GROUPS.map((g) => (
            <li key={g} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 4, border: "2px solid var(--ink)", background: GROUP_COLORS[g] }} />
              <strong style={{ width: 64 }}>{GROUP_NAMES[g]}</strong>
              <span style={{ fontSize: 15 }}>{{
                early: "First to act before the flop, with many bots still to come. Play only strong hands.",
                middle: "A few bots still to act. A bit more room.",
                late: "The dealer and the seat before it. Play the most hands here.",
                blinds: "Already paid in, but act first after the flop. Defend sometimes, carefully.",
              }[g]}</span>
            </li>
          ))}
        </ul>
        <Tip>every starting-hand style in the builder already plays tighter early and looser late. To change that yourself, open Fine-tune by seat: it has one tab per seat group.</Tip>
      </Section>
    </>
  );
}

// The seat right before the dealer (the "cutoff"). Groups come from the same rule the bots use.
const PLAYERS = 8;
const BUTTON = 2;
const SEAT = (BUTTON - 1 + PLAYERS) % PLAYERS;
const ANSWER = GROUPS.indexOf(groupsFor(PLAYERS, BUTTON)[SEAT]);

export function Check({ onPass }: CheckProps) {
  return (
    <MultipleChoice
      onPass={onPass}
      question={<div style={{ display: "grid", gap: 8 }}><span>Which seat group is the highlighted bot in?</span><MiniTable players={PLAYERS} button={BUTTON} highlight={SEAT} showGroups={false} /></div>}
      options={GROUPS.map((g) => GROUP_NAMES[g])}
      answer={ANSWER}
      explain="It sits right before the dealer, so only the dealer acts after it before the blinds. That counts as a late seat."
      hint="Count how many bots act after it before the blinds. The dealer and the seat just before it are late."
    />
  );
}
