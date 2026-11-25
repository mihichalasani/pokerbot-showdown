import type { SeatGroup } from "./types";

/**
 * Which starting-hands tab a seat uses, from how many players act after it before the blinds.
 * 0-1 behind (button, cutoff) is late, 2-3 is middle, 4+ is early. At a 9-handed table that's
 * the usual UTG/UTG+1/UTG+2 early, LJ/HJ middle, CO/BTN late.
 *
 * @param order dealt seats, button first
 */
export function seatGroup(order: number[], seat: number, sbSeat: number, bbSeat: number): SeatGroup {
  const k = order.indexOf(seat);
  if (order.length === 2) return k === 0 ? "late" : "blinds"; // heads-up: the button is also the small blind
  if (seat === sbSeat || seat === bbSeat) return "blinds";
  if (k === 0) return "late";
  const behind = order.length - k;
  if (behind <= 1) return "late";
  if (behind <= 3) return "middle";
  return "early";
}
