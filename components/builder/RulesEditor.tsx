"use client";

import { useId, useState } from "react";
import { MAX_RULES, type Rule, type RuleSetting } from "@/lib/bot/config";
import { STAT_KEYS, STAT_LABELS, type StatKey } from "@/lib/poker/stats";
import { HelpButton, HelpPanel } from "./Help";

const SETTINGS: Record<RuleSetting, string> = { aggression: "aggression", bluff: "bluff frequency", betSize: "bet size", callThreshold: "call threshold" };
const OPS = { "+": "add", "-": "subtract", "=": "set to" } as const;
const NEW_RULE: Rule = { if: { who: "raiser", stat: "foldToBet", op: ">", value: 0.6 }, then: { setting: "bluff", op: "+", value: 0.2 } };
const small = { minHeight: 36, borderWidth: 2, fontSize: 14 } as const;

/** Up to 5 "if an opponent's stat is X, change a setting" rules. Values are edited as percents. */
export function RulesEditor({ rules, onChange }: { rules: Rule[]; onChange: (rules: Rule[]) => void }) {
  const [help, setHelp] = useState(false);
  const helpId = useId();
  const edit = (i: number, fn: (r: Rule) => Rule) => onChange(rules.map((r, j) => (j === i ? fn(r) : r)));
  const pctIn = (v: string, max: number) => Math.min(max, Math.max(0, Number(v) || 0)) / 100;

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3 style={{ fontSize: 19 }}>If/then rules</h3>
        <HelpButton topic="rules" open={help} onClick={() => setHelp((o) => !o)} controls={helpId} />
        <span className="muted" style={{ fontSize: 14 }}>{rules.length} of {MAX_RULES}</span>
      </div>
      {help && <HelpPanel topic="rules" id={helpId} />}
      {rules.map((r, i) => (
        <div key={i} role="group" aria-label={`Rule ${i + 1}`} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, padding: 10, border: "2px solid var(--ink)", borderRadius: 14, fontSize: 15 }}>
          <strong>If</strong>
          <select className="select" style={small} aria-label="Whose stats" value={r.if.who} onChange={(e) => edit(i, (x) => ({ ...x, if: { ...x.if, who: e.target.value as Rule["if"]["who"] } }))}>
            <option value="raiser">the raiser</option>
            <option value="table">the table</option>
          </select>
          <select className="select" style={small} aria-label="Stat" value={r.if.stat} onChange={(e) => edit(i, (x) => ({ ...x, if: { ...x.if, stat: e.target.value as StatKey } }))}>
            {STAT_KEYS.map((k) => <option key={k} value={k}>{STAT_LABELS[k]}</option>)}
          </select>
          <select className="select" style={small} aria-label="Comparison" value={r.if.op} onChange={(e) => edit(i, (x) => ({ ...x, if: { ...x.if, op: e.target.value as ">" | "<" } }))}>
            <option value=">">more than</option>
            <option value="<">less than</option>
          </select>
          <input className="input" style={{ ...small, width: 72 }} type="number" min={0} max={100} aria-label="Percent" value={Math.round(r.if.value * 100)} onChange={(e) => edit(i, (x) => ({ ...x, if: { ...x.if, value: pctIn(e.target.value, 100) } }))} />
          <span>% of the time,</span>
          <select className="select" style={small} aria-label="Change" value={r.then.op} onChange={(e) => edit(i, (x) => ({ ...x, then: { ...x.then, op: e.target.value as Rule["then"]["op"] } }))}>
            {Object.entries(OPS).map(([op, label]) => <option key={op} value={op}>{label}</option>)}
          </select>
          <input className="input" style={{ ...small, width: 72 }} type="number" min={0} max={150} aria-label="Amount in percent" value={Math.round(r.then.value * 100)} onChange={(e) => edit(i, (x) => ({ ...x, then: { ...x.then, value: pctIn(e.target.value, 150) } }))} />
          <span>% {r.then.op === "=" ? "for" : r.then.op === "+" ? "to" : "from"}</span>
          <select className="select" style={small} aria-label="Setting" value={r.then.setting} onChange={(e) => edit(i, (x) => ({ ...x, then: { ...x.then, setting: e.target.value as RuleSetting } }))}>
            {Object.entries(SETTINGS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <button type="button" className="btn btn-small" style={{ marginLeft: "auto" }} onClick={() => onChange(rules.filter((_, j) => j !== i))} aria-label={`Delete rule ${i + 1}`}>Delete</button>
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-small" disabled={rules.length >= MAX_RULES} onClick={() => onChange([...rules, NEW_RULE])}>+ Add a rule</button>
      </div>
    </div>
  );
}
