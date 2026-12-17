/** Player ratings, transfer values and wages. */
import { FORMATIONS, SKILL_WEIGHTS } from './constants';
import type { Player } from './types';

/** Position of each of the 11 slots in a formation: the goalkeeper, then defenders, midfielders, forwards. */
export const formationSlots = (formation: string): number[] => [
  0,
  ...FORMATIONS[formation].flatMap((count, line) => Array<number>(count).fill(line + 1)),
];

/** Overall rating at a position (the player's own position by default). */
export function overall(p: Player, pos: number = p.p): number {
  let sum = 0;
  for (let i = 0; i < 5; i++) sum += SKILL_WEIGHTS[pos][i] * p.s[i];
  return sum;
}

/** How well a player suits a position: 1 for their own, less for neighbouring lines, half for goalkeeper swaps. */
export const positionFit = (p: Player, pos: number): number =>
  p.p == pos ? 1 : p.p == 0 || pos == 0 ? 0.5 : Math.abs(p.p - pos) == 1 ? 0.93 : 0.86;

/** Rating at a position, allowing for playing out of position. */
export const ratingAt = (p: Player, pos: number): number => overall(p, pos) * positionFit(p, pos);

/** Transfer value in $M: rises steeply with rating, peaks in the early 20s, and adds a premium for young players' potential. */
export function marketValue(p: Player): number {
  const o = overall(p);
  const age = p.a;
  const ageFactor = age < 21 ? 1.35 : age < 24 ? 1.25 : age < 28 ? 1.1 : age < 31 ? 0.95 : age < 33 ? 0.75 : age < 36 ? 0.55 : 0.4;
  const upside = age < 24 ? 1 + Math.max(0, p.pt - o) * 0.03 : 1;
  return Math.max(0.05, Math.round(0.42 * Math.exp((o - 56) * 0.125) * ageFactor * upside * 20) / 20);
}

/** Yearly wage in $M. */
export const wage = (p: Player): number => 0.06 + 0.045 * Math.exp((overall(p) - 56) * 0.09);
