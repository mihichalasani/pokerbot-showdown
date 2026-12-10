import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Served from the repo, not Google, so the backup laptop can build with no internet.
// All are variable fonts (SIL Open Font License), so one latin file covers every weight used.
// Pixelify Sans is only used by the Snack Squad look (v2 on); it doesn't change anything with v2 off.
const display = localFont({ src: "./fonts/bricolage-grotesque-latin.woff2", weight: "600 800", variable: "--font-display", display: "swap" });
const body = localFont({ src: "./fonts/dm-sans-latin.woff2", weight: "400 700", variable: "--font-body", display: "swap" });
const pixel = localFont({ src: "./fonts/pixelify-sans-latin.woff2", weight: "400 700", variable: "--font-pixel", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Pokerbot Showdown",
  description: "Build a Texas Hold'em bot without writing code, then watch it play the final.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${pixel.variable}`}>
      <body>{children}</body>
    </html>
  );
}
