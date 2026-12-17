/** Creating players and moving them between clubs. */
import { FIRST_NAMES, LAST_NAMES, SKILL_WEIGHTS } from './constants';
import { noise, pick, random, randomInt } from './random';
import { overall } from './ratings';
import type { Game, Player } from './types';
import { clamp, matchdayStamp } from './util';

/** Creates a generated player around a target rating and adds them to the game as a free agent. */
export function createPlayer(G: Game, pos: number, rating: number, age: number): Player {
  const skills = [0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++) {
    if (i == 4) {
      // Goalkeeping: real for keepers, near useless for everyone else.
      skills[i] = pos == 0 ? rating + noise() * 3 : randomInt(5, 15);
    } else if (pos == 0) {
      skills[i] = randomInt(20, 45);
    } else {
      // Skills that matter at the position are higher; ones that barely matter are much lower.
      const weight = SKILL_WEIGHTS[pos][i];
      skills[i] = rating - 4 + noise() * 7 + (weight >= 0.5 ? 6 : weight < 0.1 ? -20 : 0);
    }
  }
  const p: Player = {
    id: G.n++,
    n: pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES),
    p: pos,
    a: age,
    s: skills.map((x) => clamp(Math.round(x), 5, 97)),
    pt: 0,
    e: 100,
    g: 0,
    as: 0,
    ap: 0,
    yc: 0,
    inj: 0,
    sus: 0,
    c: -1,
    r: 0,
  };
  // Under-24s get room to grow, most of them only a little.
  p.pt = Math.round(clamp(overall(p) + (age < 24 ? random() * random() * (27 - age) * 3.4 : 0), 0, 94));
  G.P[p.id] = p;
  return p;
}

/** Moves a player to a club, or to free agency with club -1. */
export function moveToClub(G: Game, p: Player, club: number): void {
  if (p.c >= 0) {
    const squad = G.C[p.c].sq;
    squad.splice(squad.indexOf(p.id), 1);
  }
  p.c = club;
  p.sale = 0;
  if (club >= 0) {
    G.C[club].sq.push(p.id);
    p.jd = matchdayStamp(G);
  } else delete p.jd;
}

export const squadOf = (G: Game, club: number): Player[] => G.C[club].sq.map((id) => G.P[id]);

/** Not injured or suspended. */
export const isAvailable = (p: Player): boolean => !p.inj && !p.sus;

export const countAtPosition = (players: Player[], pos: number): number => players.filter((x) => x.p == pos).length;
