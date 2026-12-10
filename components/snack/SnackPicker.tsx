"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { NavLinks } from "@/components/NavLinks";
import { TopBar } from "@/components/TopBar";
import { api } from "@/lib/client/api";
import { EXTRAS, FACES, FLAVOR_COUNT, FLAVOR_NAMES, HATS, type Look, SNACKS } from "@/lib/snackLook";
import { ARCADE, ARCADE_TEXT } from "./arcade";
import { SnackSprite } from "./SnackSprite";

// The snack picker, after the mockup's "Choose your snack" (docs/design/snack-squad/Main.dc.html),
// without its 3-letter tag (Jerome, Dec 10). Every pick saves at once, one save at a time, so the
// server always ends up with the newest pick. If two laptops pick, the last save wins.

const PREVIEW_PIXEL = 9;
const TILE_PIXEL = 3;
type Field = "flavor" | "face" | "hat" | "extra";
type Status = "idle" | "saving" | "saved" | "failed";

const title = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const step = <T,>(list: readonly T[], value: T, by: number) => list[(list.indexOf(value) + by + list.length) % list.length];
const plain = (snack: Look["snack"]): Look => ({ snack, flavor: 0, face: "dots", hat: "none", extra: "none" });

const arrow = { width: 44, height: 44, border: "none", background: ARCADE.plum, color: ARCADE.cream, fontSize: 20, fontWeight: 700, cursor: "pointer", boxShadow: `3px 3px 0 ${ARCADE.ink}`, ...ARCADE_TEXT } as const;

export function SnackPicker({ team, initial, done }: { team: { name: string; color: string }; initial: Look; done: number }) {
  const [look, setLook] = useState(initial);
  const [status, setStatus] = useState<Status>("idle");
  const sending = useRef(false);
  const waiting = useRef<Look | null>(null); // the newest pick not sent yet

  function save(next: Look) {
    setLook(next);
    setStatus("saving");
    waiting.current = next;
    if (!sending.current) void sendWaiting();
  }

  // Saves go one at a time. Sent together, a slow one could land after a newer one and win.
  // Clicks made while a save is on its way become one save of the newest pick.
  async function sendWaiting() {
    sending.current = true;
    let failed = false;
    while (waiting.current) {
      const pick = waiting.current;
      waiting.current = null;
      failed = await api("/api/snack", { method: "POST", json: { look: pick } }).then(() => false, () => true);
    }
    sending.current = false;
    setStatus(failed ? "failed" : "saved");
  }

  // Leaving without touching anything keeps the color's snack as the pick, so the picker isn't shown again.
  const keepDefault = () => { if (status === "idle") void save(look); };

  const rows: { field: Field; label: string; value: string; move: (by: number) => Look }[] = [
    { field: "flavor", label: "Flavor", value: FLAVOR_NAMES[look.snack][look.flavor], move: (by) => ({ ...look, flavor: ((look.flavor + by + FLAVOR_COUNT) % FLAVOR_COUNT) as Look["flavor"] }) },
    { field: "face", label: "Face", value: title(look.face), move: (by) => ({ ...look, face: step(FACES, look.face, by) }) },
    { field: "hat", label: "Hat", value: title(look.hat), move: (by) => ({ ...look, hat: step(HATS, look.hat, by) }) },
    { field: "extra", label: "Extra", value: title(look.extra), move: (by) => ({ ...look, extra: step(EXTRAS, look.extra, by) }) },
  ];

  return (
    <div className="arcade">
      <main className="page" style={{ gap: 16 }}>
        <TopBar team={team} snack={look}><NavLinks current="snack" done={done} v2 /></TopBar>
        <section aria-labelledby="pick-title" style={{ display: "flex", flexWrap: "wrap", gap: 20, padding: 18, background: ARCADE.panel, border: `8px solid ${ARCADE.ink}`, color: ARCADE.cream, ...ARCADE_TEXT }}>
          <div style={{ flex: "1 1 300px", display: "grid", justifyItems: "center", alignContent: "center", gap: 14, padding: 20, background: ARCADE.night }}>
            <div style={{ animation: "snack-bob 1s steps(1, end) infinite" }}>
              <SnackSprite color={team.color} look={look} pixel={PREVIEW_PIXEL} label={`${team.name}'s snack`} />
            </div>
            <span style={{ padding: "4px 12px", background: ARCADE.ink, borderLeft: `6px solid ${team.color}`, fontSize: 22 }}>{team.name}</span>
            <span style={{ fontSize: 18, color: ARCADE.yellow }}>{FLAVOR_NAMES[look.snack][look.flavor]} {title(look.snack)}</span>
          </div>

          <div style={{ flex: "2 1 420px", display: "grid", gap: 10, alignContent: "start" }}>
            <h1 id="pick-title" style={{ margin: 0, ...ARCADE_TEXT, fontSize: 30, fontWeight: 700, color: ARCADE.orange, letterSpacing: 2 }}>Choose your snack</h1>
            <div role="radiogroup" aria-label="Snack" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(66px, 1fr))", gap: 6 }}>
              {SNACKS.map((snack) => {
                const picked = look.snack === snack;
                return (
                  <button key={snack} type="button" role="radio" aria-checked={picked} onClick={() => save({ ...look, snack, flavor: 0 })}
                    style={{ display: "grid", justifyItems: "center", gap: 4, padding: "6px 2px", border: `3px solid ${picked ? ARCADE.yellow : "transparent"}`, background: picked ? ARCADE.plum : ARCADE.night, color: picked ? ARCADE.yellow : ARCADE.cream, cursor: "pointer", fontSize: 13, ...ARCADE_TEXT }}>
                    <SnackSprite color={team.color} look={plain(snack)} pixel={TILE_PIXEL} label="" />
                    {title(snack)}
                  </button>
                );
              })}
            </div>
            {rows.map((row) => (
              <div key={row.field} style={{ display: "grid", gridTemplateColumns: "76px 44px 1fr 44px", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 16, color: ARCADE.muted }}>{row.label}</span>
                <button type="button" style={arrow} onClick={() => save(row.move(-1))} aria-label={`Previous ${row.label.toLowerCase()}`}>&lt;</button>
                <span aria-live="polite" style={{ height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: ARCADE.night, color: ARCADE.yellow, fontSize: 17, letterSpacing: 1 }}>{row.value}</span>
                <button type="button" style={arrow} onClick={() => save(row.move(1))} aria-label={`Next ${row.label.toLowerCase()}`}>&gt;</button>
              </div>
            ))}
            <p style={{ margin: 0, fontFamily: "var(--font-body), sans-serif", fontSize: 15, lineHeight: 1.45, color: ARCADE.muted }}>
              Your snack plays for your team in the scrimmages and the final on the big screen. It&apos;s just for looks: it doesn&apos;t change how your bot plays, and you can change it any time.
            </p>
            <p role="status" style={{ margin: 0, minHeight: 20, fontSize: 15, color: status === "failed" ? ARCADE.pink : ARCADE.green }}>
              {status === "saving" ? "Saving..." : status === "saved" ? "Saved" : status === "failed" ? "Couldn't save. Pick again to retry." : ""}
            </p>
          </div>
        </section>

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, color: ARCADE.muted, ...ARCADE_TEXT }}>
          <span style={{ fontSize: 15 }}>Pick a snack · dress it up · press start to build its strategy</span>
          <span style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <Link href="/learn" onClick={keepDefault} style={{ fontSize: 17, color: ARCADE.cream }}>Start with the lessons</Link>
            <Link href="/build" onClick={keepDefault} style={{ fontSize: 24, fontWeight: 700, color: ARCADE.yellow, textDecoration: "none", animation: "snack-blink 1.1s steps(1, end) infinite" }}>Press start &gt;</Link>
          </span>
        </div>
      </main>
      <style>{"@keyframes snack-bob{0%{transform:translateY(0)}50%{transform:translateY(-6px)}}@keyframes snack-blink{50%{opacity:0.35}}"}</style>
    </div>
  );
}
