"use client";

import { useId, useState } from "react";
import type { HelpTopic } from "@/content/settings";
import { HelpButton, HelpPanel } from "./Help";

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  help?: HelpTopic;
}

/** A labeled slider with its value on the right and an optional "?" explainer. */
export function SliderField({ label, value, min, max, step = 1, format, onChange, help }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <label htmlFor={id} style={{ fontWeight: 700, fontSize: 15 }}>{label}</label>
        {help && <HelpButton topic={help} open={open} onClick={() => setOpen((o) => !o)} controls={`${id}-help`} />}
        <span style={{ marginLeft: "auto", fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 17, color: "var(--accent-text)" }}>
          {format(value)}
        </span>
      </div>
      {help && open && <HelpPanel topic={help} id={`${id}-help`} />}
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={format(value)}
        style={{ width: "100%", accentColor: "var(--accent-text)", minHeight: 28 }}
      />
    </div>
  );
}
