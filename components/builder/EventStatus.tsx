"use client";

import { ordinal } from "@/components/test/ChipChart";
import { clock, type useEvent } from "@/lib/client/useEvent";
import { scrimmageRates } from "@/lib/sim/scrimmageRates";

type Ev = ReturnType<typeof useEvent>;

/** The build clock as a sticker in the top bar, or "Locked". Nothing before the build starts. */
export function ClockSticker({ ev }: { ev: Ev }) {
  const { phase, data, now } = ev;
  if (phase !== "build" && phase !== "locked" && phase !== "final" && phase !== "results") return null;
  const ends = data?.event.buildEndsAt ?? now;
  const left = ends - now;
  const text = phase === "build" ? `${clock(left)} left` : "Locked";
  const urgent = phase === "build" && left < 5 * 60_000;
  return (
    <span role="timer" aria-live="off" style={{
      padding: "4px 14px", border: "var(--line)", borderRadius: 12, boxShadow: "var(--shadow-sm)", transform: "rotate(-2deg)",
      background: urgent ? "var(--tomato)" : phase === "build" ? "var(--sun)" : "var(--fold)",
      color: phase === "build" ? "var(--ink)" : "var(--text)",
      fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 20, fontVariantNumeric: "tabular-nums",
    }}>
      {text}
    </span>
  );
}

/** Lock notice and this team's place in the latest scrimmage. */
export function EventNotes({ ev, teamId }: { ev: Ev; teamId: string }) {
  const { data, phase } = ev;
  const locked = phase === "locked" || phase === "final" || phase === "results";
  const s = data?.scrimmage;
  const mine = s?.standings.findIndex((t) => t.id === teamId) ?? -1;
  const rates = s ? scrimmageRates(s.standings, s.games) : [];
  // The places just above and below whose luck ranges overlap this team's.
  const closeTo = mine < 0 ? [] : [mine - 1, mine + 1].filter((place) => (place < mine ? rates[mine]?.tooCloseToAbove : rates[place]?.tooCloseToAbove));
  return (
    <>
      {locked && (
        <div role="alert" className="panel" style={{ padding: "12px 16px", background: "var(--fold)", fontWeight: 700 }}>
          Bots are locked, so your settings are frozen. Watch the big screen! You can still run tests.
        </div>
      )}
      {s && mine >= 0 && (
        <div className="panel" style={{ padding: "10px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, background: "var(--tomato)" }}>
          <span style={{ fontFamily: "var(--display-font)", fontWeight: 800, fontSize: 28 }}>{ordinal(mine + 1)}</span>
          <span>
            of {s.standings.length} in scrimmage {s.n}: won {rates[mine].winRate}% of {s.games.toLocaleString()} games.
            {" "}Luck alone could put it anywhere from {rates[mine].lowest}% to {rates[mine].highest}%.
            {closeTo.length > 0 && <> Too close to call with {closeTo.map((place) => ordinal(place + 1)).join(" and ")}.</>}
          </span>
        </div>
      )}
    </>
  );
}
