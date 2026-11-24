import type { Metadata } from "next";
import { GmRoster } from "@/components/gm/GmRoster";

export const metadata: Metadata = { title: "Game master · Pokerbot Showdown" };

export default function GmPage() {
  return (
    <main className="page">
      <h1 style={{ fontSize: 34 }} className="no-print">Game master</h1>
      <GmRoster />
    </main>
  );
}
