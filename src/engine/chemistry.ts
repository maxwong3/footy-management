/**
 * Team chemistry: how well an eleven plays together, 0 to 1. Built from players being in their
 * natural roles, how long they've been at the club, and how much of the eleven started last time.
 */
import { formationSlots, positionFit } from './ratings';
import type { Game, Lineup } from './types';
import { clamp, matchdayStamp } from './util';

/** Matchdays a new signing takes to settle in fully. */
export const SETTLE_MATCHDAYS = 10;
/** Weights of the three parts. */
const WEIGHTS = { fit: 0.45, settled: 0.35, stable: 0.2 };
/** How far chemistry moves team strength: from -4% at 0 to +4% at 1. */
export const CHEMISTRY_EFFECT = 0.08;

export interface Chemistry {
  total: number;
  /** Players in roles that suit them. 1 when everyone is in their natural role. */
  fit: number;
  /** Players settled at the club. */
  settled: number;
  /** Share of the eleven that also started the club's last match. */
  stable: number;
}

export function chemistry(G: Game, club: number, xi: Lineup): Chemistry {
  const slots = formationSlots(G.C[club].f);
  const now = matchdayStamp(G);
  let fitSum = 0;
  let settledSum = 0;
  let count = 0;
  xi.forEach((id, slot) => {
    const p = id != null ? G.P[id] : null;
    if (!p) return;
    count++;
    fitSum += positionFit(p, slots[slot]);
    settledSum += p.jd == null ? 1 : clamp((now - p.jd) / SETTLE_MATCHDAYS, 0, 1);
  });
  // An average fit of 0.85 or less scores nothing; missing players count as no fit.
  const fit = clamp((fitSum / 11 - 0.85) / 0.15, 0, 1);
  const settled = count ? settledSum / count : 0;
  const last = G.C[club].lx;
  const stable = last ? xi.filter((id) => id != null && last.includes(id)).length / 11 : 1;
  const total = WEIGHTS.fit * fit + WEIGHTS.settled * settled + WEIGHTS.stable * stable;
  return { total, fit, settled, stable };
}

/** Multiplier on attack, defence and control for a chemistry total. */
export const chemistryFactor = (total: number): number => 1 + CHEMISTRY_EFFECT * (total - 0.5);
