import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Served from the repo, not Google, so the backup laptop can build with no internet.
// Both are variable fonts (SIL Open Font License), so one latin file covers every weight used.
const display = localFont({ src: "./fonts/bricolage-grotesque-latin.woff2", weight: "600 800", variable: "--font-display", display: "swap" });
const body = localFont({ src: "./fonts/dm-sans-latin.woff2", weight: "400 700", variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Pokerbot Showdown",
  description: "Build a Texas Hold'em bot without writing code, then watch it play the final.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
