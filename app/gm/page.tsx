import type { Metadata } from "next";
import { GmConsole } from "@/components/gm/GmConsole";
import { v2Enabled } from "@/lib/server/v2";

export const metadata: Metadata = { title: "Game master · Pokerbot Showdown" };
export const dynamic = "force-dynamic"; // V2_ENABLED is read when the page is served, not at build

export default function GmPage() {
  const page = (
    <main className="page">
      <h1 style={{ fontSize: 34 }} className="no-print">Game master</h1>
      <GmConsole />
    </main>
  );
  // v2 shows the panel in the Snack Squad arcade look; printed code slips stay plain (see globals.css).
  return v2Enabled() ? <div className="arcade">{page}</div> : page;
}
