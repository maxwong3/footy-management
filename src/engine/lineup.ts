/** Picking teams and formations. */
import { FORMATION_NAMES } from './constants';
import { isAvailable, squadOf } from './players';
import { random } from './random';
import { formationSlots, ratingAt } from './ratings';
import type { Game, Lineup, Player } from './types';

/**
 * Best available eleven for a formation. Fills slots greedily from the best
 * player-and-slot match (rating at the slot, discounted for low energy); goalkeepers
 * only go in goal. Any slot still empty takes the best remaining player of any kind.
 */
export function autoLineup(G: Game, club: number, formation: string): Lineup {
  const pool = squadOf(G, club).filter(isAvailable);
  const slots = formationSlots(formation);
  const out: Lineup = [];
  const score = (p: Player, pos: number) => ratingAt(p, pos) * (0.72 + (0.28 * p.e) / 100);

  const options: [number, number, number][] = [];
  pool.forEach((p) =>
    slots.forEach((pos, slot) => {
      if ((pos == 0) == (p.p == 0)) options.push([score(p, pos), p.id, slot]);
    }),
  );
  options.sort((a, b) => b[0] - a[0]);
  const used = new Set<number>();
  for (const [, id, slot] of options) {
    if (!used.has(id) && out[slot] == null) {
      out[slot] = id;
      used.add(id);
    }
  }

  for (let slot = 0; slot < 11; slot++) {
    if (out[slot] != null) continue;
    const p = pool.filter((x) => !used.has(x.id)).sort((a, b) => score(b, slots[slot]) - score(a, slots[slot]))[0];
    if (p) {
      out[slot] = p.id;
      used.add(p.id);
    } else out[slot] = null;
  }
  return out;
}

/**
 * Club strength: average rating of its best eleven.
 * Empty slots are dropped before slots are matched to positions, so a short-handed
 * eleven is rated against the wrong positions. Kept as it is to keep results unchanged.
 */
export function clubStrength(G: Game, club: number): number {
  const players = autoLineup(G, club, G.C[club].f)
    .map((id) => G.P[id as number])
    .filter(Boolean);
  const slots = formationSlots(G.C[club].f);
  return players.reduce((total, p, i) => total + ratingAt(p, slots[i]), 0) / 11;
}

/** The formation whose best eleven rates highest, with a little randomness. */
export function bestFormation(G: Game, club: number): string {
  let best = '4-4-2';
  let bestScore = 0;
  for (const f of FORMATION_NAMES) {
    const slots = formationSlots(f);
    const total =
      autoLineup(G, club, f).reduce<number>((sum, id, slot) => sum + (G.P[id as number] ? ratingAt(G.P[id as number], slots[slot]) : 0), 0) +
      random() * 8;
    if (total > bestScore) {
      bestScore = total;
      best = f;
    }
  }
  return best;
}

/** Keeps the player's chosen eleven, filling any slot whose player has left or is unavailable. */
export function fixMyLineup(G: Game): Lineup {
  const slots = formationSlots(G.C[G.me].f);
  const xi: Lineup = G.xi.map((id) => (G.P[id as number] && G.P[id as number].c == G.me && isAvailable(G.P[id as number]) ? id : null));
  const pool = () => squadOf(G, G.me).filter((p) => isAvailable(p) && !xi.includes(p.id));
  for (let slot = 0; slot < 11; slot++) {
    if (xi[slot]) continue;
    const best = pool().sort((a, b) => ratingAt(b, slots[slot]) - ratingAt(a, slots[slot]))[0];
    xi[slot] = best ? best.id : null;
  }
  G.xi = xi;
  return xi;
}
