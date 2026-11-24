import type { Metadata } from "next";
import { GmConsole } from "@/components/gm/GmConsole";

export const metadata: Metadata = { title: "Game master · Pokerbot Showdown" };

export default function GmPage() {
  return (
    <main className="page">
      <h1 style={{ fontSize: 34 }} className="no-print">Game master</h1>
      <GmConsole />
    </main>
  );
}
