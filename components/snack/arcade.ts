// The Snack Squad arcade palette and font, from docs/design/snack-squad/. Visual only.

export const ARCADE = {
  night: "#14111f",     // page background
  panel: "#1f1b3a",     // the cabinet around the table
  ink: "#0b0914",       // outlines, dark panels
  cream: "#f2e7c9",     // text, card faces, table rim
  orange: "#ffb84d",    // header bar, pot
  red: "#d6463c",       // header underline
  cardRed: "#b8322b",   // red suits
  yellow: "#ffd93d",    // highlights, the acting seat
  green: "#3fd17a",     // ticker, progress
  felt: "#1f8a5b",
  feltShade: "#17694a",
  plum: "#3b2f6b",      // empty card slots, empty progress
  muted: "#a0a0b8",
  pink: "#ff8fb3",
} as const;

/** Pixelify Sans once it's served from the repo; Courier New until then and on any machine without it. */
export const ARCADE_FONT = "var(--font-pixel, 'Courier New'), 'Courier New', monospace";
