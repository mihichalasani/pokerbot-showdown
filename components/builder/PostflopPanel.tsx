"use client";

import { useId, useState } from "react";
import type { BotConfig } from "@/lib/bot/config";
import type { Feature } from "@/lib/lessons";
import { Gate } from "./Gate";
import { HelpButton, HelpPanel } from "./Help";
import { SliderField } from "./SliderField";

const pct = (v: number) => `${v}%`;
type Update = (fn: (c: BotConfig) => BotConfig) => void;

/** Everything after the flop, plus short-stack mode. Settings are stored 0-1; sliders show percents. */
export function PostflopPanel({ config, update, unlocked }: { config: BotConfig; update: Update; unlocked: Set<Feature> }) {
  const [help, setHelp] = useState(false);
  const helpId = useId();
  const toPct = (x: number) => Math.round(x * 100);
  const set = <K extends keyof BotConfig>(key: K, value: BotConfig[K]) => update((c) => ({ ...c, [key]: value }));
  const setStreet = (street: keyof BotConfig["aggression"], v: number) =>
    update((c) => ({ ...c, aggression: { ...c.aggression, [street]: v / 100 } }));

  return (
    <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
      <h3 style={{ fontSize: 19 }}>After the flop</h3>

      <Gate feature="aggression" unlocked={unlocked}>
      <div style={{ display: "grid", gap: 8, padding: 12, border: "2px solid var(--ink)", borderRadius: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Aggression</span>
          <HelpButton topic="aggression" open={help} onClick={() => setHelp((o) => !o)} controls={helpId} />
        </div>
        {help && <HelpPanel topic="aggression" id={helpId} />}
        {(["flop", "turn", "river"] as const).map((street) => (
          <SliderField
            key={street} label={street[0].toUpperCase() + street.slice(1)} value={toPct(config.aggression[street])}
            min={0} max={100} format={pct} onChange={(v) => setStreet(street, v)}
          />
        ))}
      </div>
      </Gate>

      <Gate feature="bluff" unlocked={unlocked}>
        <SliderField label="Bluff frequency" help="bluff" value={toPct(config.bluff)} min={0} max={100} format={pct} onChange={(v) => set("bluff", v / 100)} />
      </Gate>
      <Gate feature="betSize" unlocked={unlocked}>
        <SliderField label="Bet size" help="betSize" value={toPct(config.betSize)} min={25} max={150} step={5} format={(v) => `${v}% of pot`} onChange={(v) => set("betSize", v / 100)} />
      </Gate>
      <Gate feature="callThreshold" unlocked={unlocked}>
        <SliderField label="Call threshold" help="callThreshold" value={toPct(config.callThreshold)} min={0} max={100} format={pct} onChange={(v) => set("callThreshold", v / 100)} />
      </Gate>
      <Gate feature="shortStack" unlocked={unlocked}>
        <SliderField
          label="Short-stack mode" help="shortStackBB" value={config.shortStackBB} min={0} max={30}
          format={(v) => (v === 0 ? "Off" : `under ${v} BB`)} onChange={(v) => set("shortStackBB", v)}
        />
      </Gate>
    </div>
  );
}
