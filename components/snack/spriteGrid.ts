// The Snack Squad pixel character, ported from docs/design/snack-squad/Sprite.dc.html.
// Builds a 20x20 grid of colors (null = see-through). Pure, so it's easy to test and cache.

export type Snack = "dumpling" | "toast" | "donut" | "onigiri" | "taco" | "boba" | "cookie" | "sushi";
export type Face = "dots" | "happy" | "shades" | "sleepy";
export type Hat = "none" | "visor" | "crown" | "cowboy" | "beanie" | "chef";
export type Extra = "none" | "bowtie" | "chain" | "cards";
export interface Look { snack: Snack; flavor: 0 | 1 | 2; face: Face; hat: Hat; extra: Extra }

export const GRID_SIZE = 20;
const INK = "#0b0914", WHITE = "#ffffff", YELLOW = "#ffd93d", RED = "#d6463c", PINK = "#ff8fb3", BROWN = "#8f5a35", GREEN = "#3fd17a", DARK_BROWN = "#5e3a1f";

/** Main color and shade for each snack's three flavors. */
const FLAVORS: Record<Snack, [string, string][]> = {
  dumpling: [["#f7ecd2", "#d8c79f"], ["#c9f0d6", "#8fcfa6"], ["#ffd6e0", "#e8a2b5"]],
  toast: [["#f2d49b", "#b07a3a"], ["#f7e3b5", "#c9a15e"], ["#c98a4a", "#7a4f22"]],
  donut: [["#ff8fb3", "#d1577f"], ["#8f5a35", "#5e3a1f"], ["#4cc4ff", "#2a6fd6"]],
  onigiri: [["#ffffff", "#d9d9e6"], ["#ffe9a8", "#e0c26a"], ["#f4d0e0", "#d9a2bb"]],
  taco: [["#ffd93d", "#d9a521"], ["#d9a066", "#a8743c"], ["#3fd17a", "#1f8a5b"]],
  boba: [["#d9a066", "#a8743c"], ["#9fe0a8", "#4fae6a"], ["#ffb3c9", "#d1577f"]],
  cookie: [["#d9a066", "#a8743c"], ["#8f5a35", "#5e3a1f"], ["#f2e7c9", "#c9b98f"]],
  sushi: [["#ffb84d", "#e07a2a"], ["#d6463c", "#8e2433"], ["#ffd93d", "#d9a521"]],
};
const HAT_ROW: Record<Snack, number> = { dumpling: 9, toast: 6, donut: 5, onigiri: 5, taco: 9, boba: 6, cookie: 6, sushi: 7 };
const EYE_ROW: Record<Snack, number> = { dumpling: 12, toast: 12, donut: 12, onigiri: 11, taco: 13, boba: 11, cookie: 12, sushi: 15 };

type Grid = (string | null)[][];

export function spriteGrid({ snack, flavor, face, hat, extra }: Look): Grid {
  const [main, shade] = FLAVORS[snack][flavor];
  const body: Grid = Array.from({ length: GRID_SIZE }, () => new Array<string | null>(GRID_SIZE).fill(null));
  const inside = (x: number, y: number) => x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
  const paint = (x: number, y: number, color: string) => { if (inside(x, y)) body[y][x] = color; };
  const oval = (cx: number, cy: number, rx: number, ry: number, color: string) => {
    for (let y = 0; y < GRID_SIZE; y++) for (let x = 0; x < GRID_SIZE; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) paint(x, y, color);
  };
  const box = (x0: number, y0: number, x1: number, y1: number, color: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) paint(x, y, color);
  };

  if (snack === "dumpling") oval(9.5, 14, 7.6, 4.8, main);
  if (snack === "toast") { oval(6.5, 9, 3.2, 3, shade); oval(12.5, 9, 3.2, 3, shade); box(3, 9, 16, 18, shade); oval(6.5, 9.5, 2.2, 2, main); oval(12.5, 9.5, 2.2, 2, main); box(4, 10, 15, 17, main); }
  if (snack === "donut") { oval(9.5, 12, 7.2, 7, "#d9a066"); oval(9.5, 11.2, 6, 5.4, main); }
  if (snack === "onigiri") for (let y = 5; y <= 18; y++) { const half = Math.min(8, Math.round((y - 4) * 0.7)); box(10 - half, y, 9 + half, y, main); }
  if (snack === "taco") for (let y = 9; y <= 18; y++) for (let x = 0; x < GRID_SIZE; x++) if (((x - 9.5) / 8.6) ** 2 + ((y - 18) / 9) ** 2 <= 1) paint(x, y, main);
  if (snack === "boba") { box(5, 7, 14, 14, main); box(6, 15, 13, 18, main); box(4, 6, 15, 7, "#e8e8f0"); box(11, 1, 12, 5, PINK); }
  if (snack === "cookie") oval(9.5, 12.5, 7.2, 6.8, main);
  if (snack === "sushi") { oval(9.5, 15, 7.8, 3.8, WHITE); oval(9.5, 10.5, 8.2, 3.2, main); }

  const top = HAT_ROW[snack];
  if (hat === "visor") { box(5, top - 1, 14, top - 1, GREEN); box(3, top, 16, top, GREEN); }
  if (hat === "crown") { box(6, top - 1, 13, top - 1, YELLOW); [6, 9, 10, 13].forEach((x) => paint(x, top - 2, YELLOW)); paint(6, top - 3, YELLOW); paint(13, top - 3, YELLOW); }
  if (hat === "cowboy") { box(6, top - 3, 13, top - 1, BROWN); box(3, top, 16, top, BROWN); }
  if (hat === "beanie") { box(5, top - 3, 14, top, RED); box(9, top - 5, 10, top - 4, WHITE); }
  if (hat === "chef") { box(6, top - 3, 13, top, WHITE); oval(7, top - 4, 2, 1.8, WHITE); oval(12, top - 4, 2, 1.8, WHITE); oval(9.5, top - 5, 2.2, 1.8, WHITE); }
  if (extra === "cards") box(17, 12, 19, 15, WHITE);

  // A one-pixel ink outline, then the bottom two pixels of each column shaded.
  const out: Grid = body.map((line, y) => line.map((color, x) => color ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inside(x + dx, y + dy) && body[y + dy][x + dx]) ? INK : null)));
  for (let x = 0; x < GRID_SIZE; x++) {
    let shaded = 0;
    for (let y = GRID_SIZE - 1; y >= 0 && shaded < 2; y--) {
      if (out[y][x] === main) { out[y][x] = shade; shaded++; } else if (shaded > 0) break;
    }
  }
  const detail = (x: number, y: number, color: string) => { if (inside(x, y) && out[y][x] && out[y][x] !== INK) out[y][x] = color; };
  const mark = (x: number, y: number, color: string) => { if (inside(x, y)) out[y][x] = color; };

  if (snack === "dumpling") [[6, 10], [8, 9], [10, 9], [12, 9], [13, 10]].forEach(([x, y]) => detail(x, y, shade));
  if (snack === "donut") ([[6, 8, YELLOW], [9, 7, WHITE], [13, 8, GREEN], [5, 11, "#4cc4ff"], [14, 11, YELLOW], [11, 7, "#4cc4ff"]] as const).forEach(([x, y, color]) => detail(x, y, color));
  if (snack === "onigiri") for (let y = 16; y <= 18; y++) for (let x = 6; x <= 13; x++) detail(x, y, "#1d3b2f");
  if (snack === "taco") { for (let x = 2; x <= 17; x++) mark(x, 9 + (x % 2), GREEN); mark(5, 10, RED); mark(13, 10, RED); }
  if (snack === "boba") [[7, 17], [9, 17], [11, 17], [8, 16], [10, 16], [12, 16]].forEach(([x, y]) => detail(x, y, "#2e2846"));
  if (snack === "cookie") [[5, 9], [13, 8], [10, 7], [15, 13], [5, 15], [13, 16]].forEach(([x, y]) => detail(x, y, DARK_BROWN));
  if (snack === "sushi") [[5, 9], [6, 10], [10, 9], [11, 10], [14, 9], [15, 10]].forEach(([x, y]) => detail(x, y, "rgba(255,255,255,0.75)"));

  const eyes = EYE_ROW[snack], left = 7, right = 12;
  if (face === "dots") { mark(left, eyes, INK); mark(left, eyes + 1, INK); mark(right, eyes, INK); mark(right, eyes + 1, INK); }
  if (face === "happy") for (const x of [left, right]) { mark(x - 1, eyes + 1, INK); mark(x, eyes, INK); mark(x + 1, eyes + 1, INK); }
  if (face === "shades") { for (let x = left - 2; x <= right + 2; x++) { mark(x, eyes, INK); mark(x, eyes + 1, INK); } mark(left - 1, eyes, WHITE); mark(right - 1, eyes, WHITE); }
  if (face === "sleepy") for (const offset of [-1, 0, 1]) { mark(left + offset, eyes + 1, INK); mark(right + offset, eyes + 1, INK); }
  mark(8, eyes + 2, INK); mark(11, eyes + 2, INK); mark(9, eyes + 3, INK); mark(10, eyes + 3, INK);
  if (face !== "shades") { detail(5, eyes + 2, PINK); detail(14, eyes + 2, PINK); }
  if (extra === "bowtie") { [[7, 17], [8, 17], [7, 18], [8, 18], [11, 17], [12, 17], [11, 18], [12, 18]].forEach(([x, y]) => mark(x, y, RED)); mark(9, 17, "#8e2433"); mark(10, 17, "#8e2433"); }
  if (extra === "chain") { for (let x = 6; x <= 13; x++) mark(x, 17, YELLOW); mark(9, 18, YELLOW); mark(10, 18, YELLOW); }
  if (extra === "cards") { mark(18, 13, RED); mark(18, 14, RED); }
  return out;
}
