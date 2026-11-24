import type { Rng } from "./rng";

/** A card is an int 0..51. rank = card >> 2 (0 = deuce .. 12 = ace), suit = card & 3. */
export type Card = number;

export const RANKS = "23456789TJQKA";
export const SUITS = "cdhs";
export const ACE = 12;

export const rankOf = (c: Card) => c >> 2;
export const suitOf = (c: Card) => c & 3;
export const makeCard = (rank: number, suit: number): Card => rank * 4 + suit;

export function cardToString(c: Card): string {
  return RANKS[c >> 2] + SUITS[c & 3];
}

export function parseCard(s: string): Card {
  const rank = RANKS.indexOf(s[0]?.toUpperCase() ?? "");
  const suit = SUITS.indexOf(s[1]?.toLowerCase() ?? "");
  if (rank < 0 || suit < 0 || s.length !== 2) throw new Error(`bad card "${s}"`);
  return makeCard(rank, suit);
}

/** "As Kd 7h" -> cards. */
export function parseCards(s: string): Card[] {
  return s.trim().split(/\s+/).filter(Boolean).map(parseCard);
}

export function shuffledDeck(rng: Rng): Card[] {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) {
    const j = rng.int(i + 1);
    const t = deck[i];
    deck[i] = deck[j];
    deck[j] = t;
  }
  return deck;
}
