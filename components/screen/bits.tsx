"use client";

import { useSyncExternalStore } from "react";
import { RobotFace } from "@/components/RobotFace";

// Small pieces shared by the projector views.

/** The tilted yellow sticker title. */
export function Sticker({ children, size = 34 }: { children: React.ReactNode; size?: number }) {
  return (
    <div style={{ display: "inline-block", padding: "4px 18px", background: "var(--sun)", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 16, boxShadow: "5px 5px 0 var(--ink)", fontFamily: "var(--font-display)", fontWeight: 800, fontSize: size, transform: "rotate(-2deg)" }}>
      {children}
    </div>
  );
}

/** A white card with the ink outline. */
export function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ padding: "16px 18px", background: "#fff", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 20, boxShadow: "6px 6px 0 var(--ink)", ...style }}>
      {children}
    </div>
  );
}

export function TeamGrid({ teams }: { teams: { id: string; name: string; color: string }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center", maxWidth: 1100 }}>
      {teams.map((t) => (
        <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 14px 6px 8px", background: "#fff", color: "var(--ink)", border: "3px solid var(--ink)", borderRadius: 16, boxShadow: "4px 4px 0 var(--ink)" }}>
          <RobotFace color={t.color} size={36} />
          <strong style={{ fontSize: 18 }}>{t.name}</strong>
        </div>
      ))}
    </div>
  );
}

const noop = () => () => {};
/** The site's address, to put on screen for people logging in. */
export function useHost(): string {
  return useSyncExternalStore(noop, () => window.location.host, () => "");
}
