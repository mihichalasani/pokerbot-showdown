import type { Metadata } from "next";
import { Screen } from "@/components/screen/Screen";

export const metadata: Metadata = { title: "Screen · Pokerbot Showdown" };

/** Open this on the projector laptop, full screen. */
export default function ScreenPage() {
  return <Screen />;
}
