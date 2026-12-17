/** Player ratings, transfer values and wages. */
import { FORMATIONS, ROLE_LINE, SKILL_WEIGHTS } from './constants';
import type { Player } from './types';

/** Role of each of the 11 slots in a formation: the goalkeeper first, then the outfield roles (see ROLES). */
export const formationSlots = (formation: string): number[] => [0, ...FORMATIONS[formation]];

/** Overall rating at a position (the player's own position by default). */
export function overall(p: Player, pos: number = p.p): number {
  let sum = 0;
  for (let i = 0; i < 5; i++) sum += SKILL_WEIGHTS[pos][i] * p.s[i];
  return sum;
}

/**
 * How well each player position (GK, DF, MF, FW) suits each slot role (GK, DF, MF, FW, AM, WM).
 * 1 in their own role, less for neighbouring lines, half for goalkeeper swaps. Forwards lose
 * only a little in attacking and wide midfield, the way wingers and number 10s do.
 */
const FIT = [
  [1, 0.5, 0.5, 0.5],
  [0.5, 1, 0.93, 0.86],
  [0.5, 0.93, 1, 0.93],
  [0.5, 0.86, 0.93, 1],
  [0.5, 0.86, 1, 0.97],
  [0.5, 0.9, 1, 0.96],
];
export const positionFit = (p: Player, role: number): number => FIT[role][p.p];

/** Overall rating in a slot role. Midfielders and forwards in AM or WM are rated on their own skills. */
export const overallAt = (p: Player, role: number): number => overall(p, role >= 4 && p.p >= 2 ? p.p : ROLE_LINE[role]);

/** Rating in a slot role, allowing for playing out of position. */
export const ratingAt = (p: Player, role: number): number => overallAt(p, role) * positionFit(p, role);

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
