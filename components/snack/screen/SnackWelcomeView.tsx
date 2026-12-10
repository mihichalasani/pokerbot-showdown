"use client";

import { useHost } from "@/components/screen/bits";
import type { Phase } from "@/lib/event";
import { ARCADE } from "../arcade";
import { ArcadeBar, ArcadeScreen, SnackRoster } from "./arcadeBits";

/** Setup and lesson time, arcade style. Same words as components/screen/WelcomeView.tsx. */
export function SnackWelcomeView({ phase, teams }: { phase: Phase; teams: { id: string; name: string; color: string }[] }) {
  const host = useHost();
  return (
    <ArcadeScreen style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, padding: 40, textAlign: "center" }}>
      <h1 style={{ font: "inherit", fontSize: 84, lineHeight: 1, fontWeight: 700, color: ARCADE.yellow, textShadow: `6px 6px 0 ${ARCADE.red}`, letterSpacing: 4 }}>Pokerbot Showdown</h1>
      <ArcadeBar size={26}>
        {phase === "learn" ? "New to poker? Try the lessons. Know it already? Start building!" : <>Log in at {host || "this site"} with your team&apos;s join code</>}
      </ArcadeBar>
      {teams.length > 0 && <SnackRoster teams={teams} />}
    </ArcadeScreen>
  );
}
