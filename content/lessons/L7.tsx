"use client";

import { P, Section, Tip } from "@/components/learn/bits";
import { type CheckProps, MultipleChoice } from "@/components/learn/MultipleChoice";
import { SHORT_STACK_CHOICES } from "@/lib/bot/chartConfig";
import { BLINDS, HANDS_PER_LEVEL, STARTING_STACK } from "@/lib/poker/blinds";
import type { LessonProps } from ".";

const LEVELS_SHOWN = 8;
const CHOICES_TEXT = `${SHORT_STACK_CHOICES.slice(0, -1).join(", ")} or ${SHORT_STACK_CHOICES.at(-1)}`;

export function Body({ v2 }: LessonProps) {
  return (
    <>
      <Section title="Count your stack in big blinds">
        <P>What matters isn&apos;t how many chips you have but how many big blinds they cover. 900 chips with blinds of 50/100 is 9 big blinds: only a few orbits before the blinds eat you.</P>
        <P>Blinds go up every {HANDS_PER_LEVEL} hands, so stacks get shorter as the tournament goes on. Everyone starts with {STARTING_STACK.toLocaleString()} chips:</P>
        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr><th scope="col" style={{ textAlign: "left", padding: "4px 10px" }}>Hands</th><th scope="col" style={{ textAlign: "left", padding: "4px 10px" }}>Blinds</th><th scope="col" style={{ textAlign: "left", padding: "4px 10px" }}>{STARTING_STACK.toLocaleString()} chips is</th></tr></thead>
            <tbody>
              {BLINDS.slice(0, LEVELS_SHOWN).map((l, i) => (
                <tr key={i} style={{ borderTop: "1px solid var(--dot)" }}>
                  <td style={{ padding: "4px 10px" }}>{i * HANDS_PER_LEVEL + 1}-{(i + 1) * HANDS_PER_LEVEL}</td>
                  <td style={{ padding: "4px 10px" }}>{l.sb}/{l.bb}</td>
                  <td style={{ padding: "4px 10px" }}>{Math.floor(STARTING_STACK / l.bb)} big blinds</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="All-in or fold">
        <P>With a short stack, a normal raise followed by a fold throws away chips you can&apos;t spare. Going all-in puts the most pressure on, and often wins the blinds outright.</P>
        {v2
          ? <P>Pick {CHOICES_TEXT} big blinds from the <strong>Short stack</strong> dropdown. At or under that many, your bot goes all-in with any hand in its range for that seat and folds everything else.</P>
          : <P>In <strong>short-stack mode</strong>, once your bot is under the number of big blinds you set, it goes all-in with any hand in its range for that seat and folds everything else. Set it to 0 to turn it off.</P>}
        <Tip>a higher number means going all-in sooner, with more chips at risk. A lower one plays normally for longer.</Tip>
      </Section>
    </>
  );
}

export function Check({ onPass, v2 }: CheckProps & LessonProps) {
  if (v2) {
    return (
      <MultipleChoice
        onPass={onPass}
        question="Blinds are 100/200. Your bot has 2,000 chips, and Short stack is set to 10 BB. Is your bot short-stacked, so it plays all-in or fold before the flop?"
        options={["Yes", "No"]}
        answer={0}
        explain="2,000 chips / 200 big blind = 10 big blinds. That's at or under 10, so any hand in its range goes all-in and the rest fold."
        hint="Divide the chips by the big blind (the second number). At or under the number you picked counts."
      />
    );
  }
  return (
    <MultipleChoice
      onPass={onPass}
      question="Blinds are 100/200. Your bot has 2,000 chips, and short-stack mode is set to under 12 big blinds. Is your bot in short-stack mode?"
      options={["Yes", "No"]}
      answer={0}
      explain="2,000 chips / 200 big blind = 10 big blinds, which is under 12. Any hand in its range goes all-in; the rest fold."
      hint="Divide the chips by the big blind (the second number), then compare with 12."
    />
  );
}
