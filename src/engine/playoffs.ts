/** The playoff bracket and what is played on each calendar step. */
import { BRACKET } from './constants';
import { fixtures, standings } from './league';
import { createMatch } from './match';
import type { Fixture, Game, Match, PlayoffFixture } from './types';

/** Builds the first round from the final standings. */
export function seedPlayoffs(G: Game): void {
  const seeds = standings(G).seeds;
  G.po = { s: seeds, r: [BRACKET.map(([hi, lo]) => ({ hi: seeds[hi - 1], lo: seeds[lo - 1], l: [] }))] };
}

/** Playoff round index (0 first round, 1 quarterfinals, 2 semifinals, 3 final) of a calendar step 34–39. */
export const playoffRound = (day: number): number => [0, 0, 1, 1, 2, 3][day - 34];

/**
 * Playoff matches on a calendar step. The first round and quarterfinals have two legs,
 * with the higher seed at home in the second; the semifinals and final are single matches.
 */
export function playoffFixtures(G: Game, day: number): PlayoffFixture[] {
  if (day > 39 || !G.po) return [];
  const round = G.po.r[playoffRound(day)];
  if (!round) return [];
  const twoLegs = day < 38;
  const secondLeg = day == 35 || day == 37;
  return round.map((tie, i) => ({
    tie,
    i,
    h: twoLegs && !secondLeg ? tie.lo : tie.hi,
    a: twoLegs && !secondLeg ? tie.hi : tie.lo,
    ko: !twoLegs || secondLeg,
    agg: secondLeg ? [tie.l[0][1], tie.l[0][0]] : null,
  }));
}

/** Every match on the current calendar step. */
export const todaysFixtures = (G: Game): Fixture[] => (G.day < 34 ? fixtures(G, G.day) : playoffFixtures(G, G.day));

/** The player's match on the current calendar step, if they have one. */
export const myFixture = (G: Game): Fixture | undefined => todaysFixtures(G).find((m) => m.h == G.me || m.a == G.me);

/** Sets up the match for a fixture. */
export const startFixture = (G: Game, f: Fixture): Match =>
  createMatch(G, f.h, f.a, { ko: 'ko' in f ? f.ko : undefined, agg: 'agg' in f ? f.agg : undefined });

/** Records a playoff leg, and the winner once the tie is decided. */
export function recordPlayoffLeg(G: Game, f: PlayoffFixture, m: Match): void {
  f.tie.l.push([...m.sc]);
  if (f.ko) {
    f.tie.w = m.win;
    f.tie.pen = m.pen;
    f.tie.et = m.min > 90;
  }
}
