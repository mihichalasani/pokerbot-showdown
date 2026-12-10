"use client";

import { useSyncExternalStore } from "react";

/** Every projector screen is laid out at this size, then scaled to fit, so it looks the same on any projector. */
export const STAGE_W = 1280;
export const STAGE_H = 720;
const NIGHT = "#14111f"; // components/snack/arcade.ts ARCADE.night, inlined so the stage loads no arcade code

const subscribe = (cb: () => void) => { window.addEventListener("resize", cb); return () => window.removeEventListener("resize", cb); };
const size = () => `${window.innerWidth}x${window.innerHeight}`;

/** `snack` swaps the blue dotted backdrop for the Snack Squad night color. */
export function Stage({ children, snack = false }: { children: React.ReactNode; snack?: boolean }) {
  const [w, h] = useSyncExternalStore(subscribe, size, () => `${STAGE_W}x${STAGE_H}`).split("x").map(Number);
  const scale = Math.min(w / STAGE_W, h / STAGE_H);
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: snack ? NIGHT : "var(--blue)" }}>
      <div
        style={{
          position: "absolute", left: (w - STAGE_W * scale) / 2, top: (h - STAGE_H * scale) / 2,
          width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: "0 0",
          backgroundColor: snack ? NIGHT : "var(--blue)", backgroundImage: snack ? "none" : "radial-gradient(rgba(255,255,255,0.14) 1.5px, transparent 1.5px)",
          backgroundSize: "22px 22px", color: "#fff", overflow: "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
