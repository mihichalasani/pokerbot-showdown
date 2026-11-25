"use client";

import type { Phase } from "@/lib/event";
import { RobotFace } from "@/components/RobotFace";
import { Sticker, TeamGrid, useHost } from "./bits";

/** Setup and lesson time: the title, where to log in, and who's playing. */
export function WelcomeView({ phase, teams }: { phase: Phase; teams: { id: string; name: string; color: string }[] }) {
  const host = useHost();
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28, padding: 40, boxSizing: "border-box", textAlign: "center" }}>
      <RobotFace color="var(--sun)" size={110} />
      <h1 style={{ fontSize: 76, lineHeight: 1, textShadow: "5px 5px 0 var(--ink)" }}>Pokerbot Showdown</h1>
      {phase === "learn" ? (
        <Sticker>New to poker? Try the lessons. Know it already? Start building!</Sticker>
      ) : (
        <Sticker>Log in at {host || "this site"} with your team&apos;s join code</Sticker>
      )}
      {teams.length > 0 && <TeamGrid teams={teams} />}
    </div>
  );
}
