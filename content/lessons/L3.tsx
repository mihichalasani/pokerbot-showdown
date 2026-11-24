"use client";

import { useState } from "react";
import { RangeGrid } from "@/components/builder/RangeGrid";
import { CardRow, P, Section, Tip } from "@/components/learn/bits";
import type { CheckProps } from "@/components/learn/MultipleChoice";
import { handLabel } from "@/lib/bot/hands";
import { playShare, seatRange } from "@/lib/bot/ranges";
import { parseCards } from "@/lib/poker/cards";

const noop = () => {};
const EARLY = seatRange(0.08, 0.04);
const LATE = seatRange(0.2, 0.12);

function Grid({ title, range }: { title: string; range: ReturnType<typeof seatRange> }) {
  return (
    <figure style={{ margin: 0, flex: "1 1 260px", minWidth: 0, display: "grid", gap: 6 }}>
      <figcaption style={{ fontWeight: 700 }}>{title}</figcaption>
      <div inert style={{ maxWidth: 360 }}><RangeGrid range={range} tool="raise" onPaint={noop} /></div>
    </figure>
  );
}

export function Body() {
  return (
    <>
      <Section title="169 kinds of starting hands">
        <P>There are 1,326 ways to be dealt two cards, but only 169 kinds that matter. The suits themselves don&apos;t matter, only whether your two cards share one.</P>
        <P>On the grid, <strong>pairs</strong> run down the diagonal (AA, KK, ...). Above it are <strong>suited</strong> hands, marked s, like <CardRow cards="Ah Kh" size="sm" label="ace and king of hearts" /> = AKs. Below it are <strong>offsuit</strong> hands, marked o, like <CardRow cards="Ah Kd" size="sm" label="ace of hearts, king of diamonds" /> = AKo.</P>
      </Section>
      <Section title="Paint what your bot plays">
        <P><strong>Raise</strong> hands (red) open with a raise, and re-raise once if someone raised first. <strong>Call</strong> hands (yellow) limp in or call one raise. Everything else folds.</P>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
          <Grid title={`A tight early-seat range (${Math.round(playShare(EARLY) * 100)}% of hands)`} range={EARLY} />
          <Grid title={`A wider late-seat range (${Math.round(playShare(LATE) * 100)}% of hands)`} range={LATE} />
        </div>
        <Tip>big pairs and big aces win most often. Suited, connected hands like 98s make straights and flushes, so they&apos;re worth playing from late seats where they&apos;re cheap to try.</Tip>
      </Section>
    </>
  );
}

const DEALT = "Qs Js";
const TARGET = handLabel(parseCards(DEALT));

export function Check({ onPass }: CheckProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const right = picked === TARGET;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ fontSize: 17, fontWeight: 600 }}>
        Your bot is dealt <CardRow cards={DEALT} size="sm" label="queen of spades, jack of spades" />. Click its cell on the grid.
      </div>
      <div style={{ maxWidth: 420 }} inert={right}>
        <RangeGrid range={picked ? { [picked]: right ? "raise" : "call" } : {}} tool="raise" onPaint={(hand) => {
          setPicked(hand);
          if (hand === TARGET) onPass();
        }} />
      </div>
      {picked && (
        <p role="status" style={{ margin: 0, padding: "10px 14px", border: "2px solid var(--ink)", borderRadius: 14, background: right ? "#ddf6ea" : "#ffe7e1" }}>
          <strong>{right ? "Right! " : `That's ${picked}. `}</strong>
          {right ? "Queen and jack of the same suit: row Q, column J, above the diagonal." : "Find row Q and column J. Same suit means above the diagonal."}
        </p>
      )}
    </div>
  );
}
