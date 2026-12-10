import type { Metadata } from "next";
import { Screen } from "@/components/screen/Screen";
import { v2Enabled } from "@/lib/server/v2";

export const metadata: Metadata = { title: "Screen · Pokerbot Showdown" };

/** Open this on the projector laptop, full screen. */
export const dynamic = "force-dynamic"; // reads V2_ENABLED at request time

export default function ScreenPage() {
  // The Snack Squad look goes with v2 for now, so v2 off is exactly the old show. Waiting on Jerome.
  return <Screen snack={v2Enabled()} />;
}
