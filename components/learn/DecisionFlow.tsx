import { STRONG_HAND } from "@/lib/bot/configBot";

const pct = (x: number) => `${Math.round(x * 100)}%`;

function Box({ title, children, color }: { title: string; children: React.ReactNode; color: string }) {
  return (
    <div style={{ padding: "10px 12px", border: "2px solid var(--ink)", borderRadius: 14, background: color, display: "grid", gap: 4, fontSize: 14 }}>
      <strong style={{ fontSize: 15 }}>{title}</strong>
      {children}
    </div>
  );
}

/** How the bot decides after the flop, matching lib/bot/configBot.ts. */
export function DecisionFlow() {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Box title="1. Work out hand strength" color="var(--sky)">Compare it with your call threshold: above it is a <strong>good</strong> hand, below it is a <strong>weak</strong> one.</Box>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
        <Box title="2a. Nobody has bet yet" color="var(--paper)">
          <span>Good hand: bet, as often as your <strong>aggression</strong> for this street. Otherwise check.</span>
          <span>Weak hand: bet anyway as often as your <strong>bluff frequency</strong>. Otherwise check.</span>
        </Box>
        <Box title="2b. Facing a bet" color="var(--paper)">
          <span>Strength beats the threshold and the pot odds: call. If it&apos;s {pct(STRONG_HAND)} or more, raise as often as your <strong>aggression</strong>.</span>
          <span>Otherwise: raise as a bluff as often as your <strong>bluff frequency</strong>, or fold.</span>
        </Box>
      </div>
    </div>
  );
}
