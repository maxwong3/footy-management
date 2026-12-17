/** Creating a new career and taking a job. */
import { CLUBS, POTENTIAL_OVERRIDE, RATING_BONUS, type ClubInfo } from './constants';
import { SQUADS } from './data';
import { academyIntake, ensureContracts } from './contracts';
import { addNote } from './inbox';
import { autoBench, autoLineup, bestFormation, clubStrength } from './lineup';
import { createPlayer, moveToClub } from './players';
import { noise, random, randomInt } from './random';
import { overall } from './ratings';
import type { Game } from './types';
import { clamp } from './util';

/** Starters per position (GK, DF, MF, FW) used to judge a squad's strength. */
const STARTERS = [1, 4, 3, 3];
/** Rating adjustment by position (GK, DF, MF, FW) on top of the pay-based estimate. */
const POSITION_ADJUST = [5, 1.5, 0, -0.5];

/**
 * Adds a club's real squad. Each rating is estimated from pay (plus the bonus list), then the
 * whole squad is shifted toward the club's 2026 goal difference. Stars above 74 move less.
 */
function loadRealSquad(G: Game, club: number, info: ClubInfo): void {
  const groups = SQUADS[info[0]].map((row, pos) =>
    row.split(';').map((entry) => {
      const [name, ageText, payText] = entry.split('|');
      const pay = +payText;
      const age = +ageText || (pay < 140 ? 21 : pay < 350 ? 24 : 26);
      const estimate = 27.2 + 12.77 * Math.log10(pay) + POSITION_ADJUST[pos] + (RATING_BONUS[name] || 0) + noise() * 0.8;
      return { name, age, estimatedAge: !ageText, pos, rating: estimate };
    }),
  );

  // Average of the best starters at each position.
  const starterAverage =
    groups.reduce(
      (total, group, pos) =>
        total +
        group
          .map((x) => x.rating)
          .sort((x, y) => y - x)
          .slice(0, STARTERS[pos])
          .reduce((x, y) => x + y, 0),
      0,
    ) / 11;
  const shift = clamp((65.5 + info[5] * 0.14 - starterAverage) * 0.7, -5, 6);

  groups.flat().forEach((x) => {
    const p = createPlayer(G, x.pos, 60, x.age);
    const shiftShare = x.rating > 74 ? 0.35 : 1;
    const target = clamp(x.rating + shift * shiftShare, 46, 91);
    // Move the relevant skills until the overall rating reaches the target.
    for (let n = 0; n < 4; n++) {
      const diff = target - overall(p);
      p.s = p.s.map((v, j) =>
        x.pos == 0 ? (j == 4 || j == 1 ? clamp(Math.round(v + diff), 5, 97) : v) : j == 4 ? v : clamp(Math.round(v + diff), 5, 97),
      );
    }
    p.n = x.name;
    p.real = 1;
    if (x.estimatedAge) p.ea = 1;
    p.pt = Math.round(clamp(Math.max(overall(p), overall(p) + (x.age < 26 ? (26 - x.age) * (0.7 + random() * 1.1) : 0)), 0, 94));
    if (Object.hasOwn(POTENTIAL_OVERRIDE, x.name)) p.pt = POTENTIAL_OVERRIDE[x.name];
    moveToClub(G, p, club);
  });
}

/** Starts a new world. Pass a club index to take charge straight away. */
export function createGame(me?: number): Game {
  const G: Game = {
    v: 1,
    season: 2027,
    day: 0,
    me: me ?? -1,
    n: 1,
    P: {},
    C: [],
    res: {},
    inbox: [],
    conf: 60,
    hist: [],
    off: [],
    tr: 4,
    xi: [],
    po: null,
    tgt: 16,
    last: null,
    id: Date.now(),
  };
  CLUBS.forEach((info, i) => {
    const base = 63.5 + info[5] * 0.11;
    G.C.push({ sq: [], bal: Math.round((4 + Math.max(0, base - 58) * 0.75 + random() * 2) * 10) / 10, f: '4-4-2', st: randomInt(0, 2), m: 1 });
    loadRealSquad(G, i, info);
    G.C[i].f = bestFormation(G, i);
  });
  // Everyone starts the game settled at their club.
  Object.values(G.P).forEach((p) => delete p.jd);
  ensureContracts(G);
  if (me !== undefined && me >= 0) takeJob(G, me);
  return G;
}

/** Makes the player manager of a club. */
export function takeJob(G: Game, club: number): void {
  G.me = club;
  G.conf = 60;
  G.off = [];
  G.xi = autoLineup(G, club, G.C[club].f);
  G.bench = autoBench(G, club, G.xi);
  G.ya = [];
  academyIntake(G);
  setBoardTarget(G);
  addNote(G, `Welcome to ${CLUBS[club][1]}`, `The board’s target: ${targetText(G.tgt)}. You have $${G.C[club].bal.toFixed(1)}M to spend.`);
}

/** Sets the board's target from where the squad ranks: top 4, top 8, playoffs (16) or 24th. */
export function setBoardTarget(G: Game): void {
  const rank =
    G.C.map((_, i): [number, number] => [i, clubStrength(G, i)])
      .sort((a, b) => b[1] - a[1])
      .findIndex((x) => x[0] == G.me) + 1;
  G.tgt = rank <= 4 ? 4 : rank <= 9 ? 8 : rank <= 20 ? 16 : 24;
}

export const targetText = (target: number): string =>
  target == 16 ? 'make the playoffs' : target == 24 ? 'finish 24th or better' : `finish in the top ${target}`;
