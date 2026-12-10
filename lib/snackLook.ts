// A team's Snack Squad character: purely cosmetic, stored apart from its bot (lib/server/snacks.ts).
// Pure, so the server checks a pick with the same lists the picker shows.

export const SNACKS = ["dumpling", "toast", "donut", "onigiri", "taco", "boba", "cookie", "sushi"] as const;
export const FACES = ["dots", "happy", "shades", "sleepy"] as const;
export const HATS = ["none", "visor", "crown", "cowboy", "beanie", "chef"] as const;
export const EXTRAS = ["none", "bowtie", "chain", "cards"] as const;
export const FLAVOR_COUNT = 3;

/** What each flavor is called in the picker, as in the mockup (docs/design/snack-squad/Main.dc.html). */
export const FLAVOR_NAMES: Record<Snack, readonly [string, string, string]> = {
  dumpling: ["Classic", "Matcha", "Sakura"],
  toast: ["Golden", "Light", "Extra crispy"],
  donut: ["Strawberry", "Chocolate", "Blueberry"],
  onigiri: ["Plain", "Tamago", "Ume"],
  taco: ["Corn", "Flour", "Spinach"],
  boba: ["Milk tea", "Matcha", "Taro"],
  cookie: ["Choc chip", "Double choc", "Sugar"],
  sushi: ["Salmon", "Tuna", "Tamago"],
};

export type Snack = (typeof SNACKS)[number];
export type Face = (typeof FACES)[number];
export type Hat = (typeof HATS)[number];
export type Extra = (typeof EXTRAS)[number];
export interface Look { snack: Snack; flavor: 0 | 1 | 2; face: Face; hat: Hat; extra: Extra }

const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === "string" && (list as readonly string[]).includes(value);

/** A valid look, or null. Unknown fields are dropped so nothing else rides along into storage. */
export function parseLook(input: unknown): Look | null {
  if (typeof input !== "object" || input === null) return null;
  const { snack, flavor, face, hat, extra } = input as Record<string, unknown>;
  if (!oneOf(SNACKS, snack) || !oneOf(FACES, face) || !oneOf(HATS, hat) || !oneOf(EXTRAS, extra)) return null;
  if (!Number.isInteger(flavor) || (flavor as number) < 0 || (flavor as number) >= FLAVOR_COUNT) return null;
  return { snack, flavor: flavor as Look["flavor"], face, hat, extra };
}
