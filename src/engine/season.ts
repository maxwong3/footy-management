/** Moving the calendar on: matchdays, the end of the regular season, playoffs and the new season. */
import { CALENDAR, CLUBS, POSITIONS, SQUAD_NEEDS, TRAINING_FOCUS } from './constants';
import { contractSeasonStart, contractYear, ensureContracts, payroll, runningCosts, signFreeAgents } from './contracts';
import { addNote } from './inbox';
import { standings } from './league';
import { autoBench, autoLineup, bestFormation, clubStrength } from './lineup';
import { playMatch, settleMatch } from './match';
import { createPlayer, moveToClub, squadOf } from './players';
import { recordPlayoffLeg, seedPlayoffs, startFixture, todaysFixtures } from './playoffs';
import { noise, random, randomInt } from './random';
import { overall } from './ratings';
import { runMarket, trimSquad } from './transfers';
import type { Game, LeagueFixture, Match, Player, PlayoffFixture } from './types';
import { clamp } from './util';
import { setBoardTarget, targetText } from './world';

/** Gate money per home match on top of $0.2M, from 2026 goal difference. */
const HOME_INCOME = CLUBS.map((c) => 0.03 * Math.max(0, (c[5] + 45) / 20));

/**
 * Plays every match on the current calendar step and moves on one step.
 * Pass the player's finished live match as myMatch; otherwise it is simulated too.
 * Returns the player's match, if they had one.
 */
export function advance(G: Game, myMatch?: Match): Match | null {
  const day = G.day;
  const fixtures = todaysFixtures(G);
  const regular = day < 34;
  let mine: Match | null = null;

  if (regular) for (const p of Object.values(G.P)) if (p.sus && !p._s) p._s = 1;
  const suspended = Object.values(G.P).filter((p) => p.sus);

  for (const f of fixtures) {
    const isMine = f.h == G.me || f.a == G.me;
    const m = myMatch && isMine ? myMatch : playMatch(G, startFixture(G, f));
    if (isMine) mine = m;
    // A suspension is served when the player's club plays.
    suspended.forEach((p) => {
      if (p.c == f.h || p.c == f.a) p.srv = 1;
    });
    settleMatch(G, m);
    if (regular) G.res[(f as LeagueFixture).i] = [...m.sc];
    else recordPlayoffLeg(G, f as PlayoffFixture, m);
    G.C[f.h].bal += 0.2 + HOME_INCOME[f.h];
  }
  suspended.forEach((p) => {
    if (p.srv) {
      p.sus = Math.max(0, p.sus - 1);
      delete p.srv;
    }
  });

  if (mine) reviewMyMatch(G, mine);
  G.day++;

  // Recovery and training between matches.
  const days = day < 39 ? Math.round((CALENDAR[day + 1].getTime() - CALENDAR[day].getTime()) / 864e5) : 30;
  for (const p of Object.values(G.P)) {
    p.e = Math.min(100, Math.round(p.e + days * (p.c == G.me && G.tr == 4 ? 7.6 : 6.4)));
    if (p.inj) p.inj = days > 30 ? 0 : p.inj - 1;
    if (
      p.c == G.me &&
      G.tr < 4 &&
      p.a < 30 &&
      random() < (p.a < 22 ? 0.07 : p.a < 26 ? 0.04 : 0.018) &&
      p.s[G.tr] < 97 &&
      overall(p) < p.pt + 1 &&
      (p.p || G.tr == 1)
    ) {
      p.s[G.tr]++;
      if (random() < 0.35) addNote(G, `${p.n} is improving`, `${TRAINING_FOCUS[G.tr]} training is paying off.`);
    }
  }

  // Wages, spread across the 34 matchdays.
  // Each league matchday brings in a 34th of the club's commercial income and pays a 34th of its wages and running costs.
  if (regular) G.C.forEach((c, i) => (c.bal += ((c.rv ?? 0) - payroll(G, i) - runningCosts(G, i)) / 34));
  // The board loses patience while the player's club is in the red.
  if (regular && G.me >= 0) {
    if (G.C[G.me].bal < 0) {
      if (!G.red) addNote(G, 'In the red', 'The club is spending more than it has. The board’s confidence drops every matchday until the books are back above zero.', { go: 'club' });
      G.red = 1;
      G.conf = Math.max(0, G.conf - 1);
    } else delete G.red;
  }
  if (day < 33) runMarket(G);
  else G.off = [];

  if (G.day == 34) endRegularSeason(G);
  if ([36, 38, 39].includes(G.day)) nextPlayoffRound(G);
  if (G.day == 40) crownChampion(G);

  if (G.conf <= 0) G.sacked = 1;
  return mine;
}

/** Seeds the playoffs, judges the player against the board's target and pays prize money by position. */
function endRegularSeason(G: Game): void {
  seedPlayoffs(G);
  const s = standings(G);
  const position = s.pos[G.me];
  addNote(
    G,
    s.q.has(G.me) ? 'You’re in the playoffs' : 'You missed the playoffs',
    `You finished ${position} of 30. The target was to ${targetText(G.tgt)}.`,
  );
  G.conf = clamp(G.conf + (position <= G.tgt ? 15 : -12 - Math.min(12, (position - G.tgt) * 1.5)), 0, 100);
  G.C.forEach((c, i) => (c.bal += (31 - s.pos[i]) * 0.12));
  G.fin = { p: position, pts: s.tb[position - 1].pts };
}

/** Pairs the winners of the last round, the higher seed first. */
function nextPlayoffRound(G: Game): void {
  const po = G.po!;
  po.r.push([]);
  const last = po.r.at(-2)!;
  const seeds = po.s;
  for (let i = 0; i < last.length; i += 2) {
    const [hi, lo] = [last[i].w, last[i + 1].w].sort((x, y) => seeds.indexOf(x as number) - seeds.indexOf(y as number));
    po.r.at(-1)!.push({ hi: hi as number, lo: lo as number, l: [] });
  }
}

function crownChampion(G: Game): void {
  const champion = G.po!.r[3][0].w as number;
  G.hist.push({ s: G.season, c: G.me, p: G.fin?.p, pts: G.fin?.pts, ch: champion });
  G.C[champion].bal += 3;
  addNote(G, `${CLUBS[champion][1]} win MLS Cup`, champion == G.me ? 'Your name goes on the trophy.' : 'The season is over.');
  if (champion == G.me) G.conf = 100;
}

/** Board reaction to the player's match, and inbox notes about it. */
function reviewMyMatch(G: Game, m: Match): void {
  const k = m.h == G.me ? 0 : 1;
  const opponent = k ? m.h : m.a;
  const margin = m.sc[k] - m.sc[1 - k];
  // How much stronger the opponent is, with home advantage: the board forgives losing to better teams.
  const difficulty = clamp((clubStrength(G, opponent) - clubStrength(G, G.me)) * 0.55 + (k ? 1 : -1), -4, 4);
  G.conf = clamp(Math.round(G.conf + (60 - G.conf) * 0.04 + (margin > 0 ? 4 : margin < 0 ? -4.5 : 0) + difficulty * 0.7), 0, 100);

  const best = (m.T[k].pl.slice() as number[]).sort((a, b) => m.rt[b] - m.rt[a])[0];
  addNote(
    G,
    `${margin > 0 ? 'Win' : margin < 0 ? 'Defeat' : 'Draw'} ${k ? 'at' : 'against'} ${CLUBS[opponent][2]}, ${m.sc[k]}–${m.sc[1 - k]}`,
    `${G.P[best].n} was your best player with ${m.rt[best].toFixed(1)}.`,
  );
  if (m.ij) {
    for (const key of Object.keys(m.ij)) {
      const id = +key;
      if (G.P[id]?.c == G.me) addNote(G, `${G.P[id].n} injured`, `Out for about ${m.ij[id]} matchday${m.ij[id] > 1 ? 's' : ''}.`);
    }
  }
}

/** Yearly skill change by age: young players grow toward their potential, over-30s decline. */
function yearlyGrowth(p: Player, rating: number): number {
  if (p.a <= 23) return Math.min(p.pt - rating, random() * 5.2);
  if (p.a <= 27) return Math.min(Math.max(0, p.pt - rating), random() * 2);
  if (p.a <= 30) return random() * 1.6 - 1;
  if (p.a <= 32) return -random() * 2.6;
  return -1 - random() * 3.4;
}

/** Starts the next season: ageing, growth, retirements, academy intake, budgets and a new board target. */
export function newSeason(G: Game): void {
  G.season++;
  G.day = 0;
  G.res = {};
  G.po = null;
  G.fin = null;
  G.off = [];
  const retired: string[] = [];

  for (const p of Object.values(G.P)) {
    const rating = overall(p);
    p.a++;
    p.g = p.as = p.ap = p.yc = p.r = p.inj = p.sus = 0;
    p.e = 100;
    p.no = 0;
    p.up = 0;
    p.sale = 0;
    const growth = yearlyGrowth(p, rating);
    // Keepers change in goalkeeping and passing; outfield players in their four outfield skills.
    for (let i = 0; i < 5; i++) {
      if (p.p == 0 ? i == 4 || i == 1 : i < 4) {
        p.s[i] = clamp(Math.round(p.s[i] + growth + (random() - 0.5) * 1.4 - (i == 3 && p.a > 29 ? 0.8 : 0)), 5, 97);
      }
    }
    // Retirement grows likely from 34 and is certain after 38; most unsigned free agents leave the game.
    if ((p.a >= 34 && random() < (p.a - 32) * 0.24) || p.a > 38 || (p.c < 0 && (random() < 0.4 || overall(p) < 48))) {
      if (p.c == G.me) retired.push(p.n);
      if (p.c >= 0) moveToClub(G, p, -1);
      delete G.P[p.id];
    }
  }

  contractYear(G, G.season - 1);
  G.C.forEach((_, i) => i != G.me && signFreeAgents(G, i));

  G.C.forEach((club, i) => {
    const average = squadOf(G, i).reduce((t, p) => t + overall(p), 0) / Math.max(1, club.sq.length);
    const addYouth = (pos: number, rating: number) => {
      const p = createPlayer(G, pos, rating + noise() * 3, randomInt(17, 20));
      p.pt = Math.round(clamp(Math.max(p.pt, overall(p) + 4 + random() * 17), 0, 94));
      p.hg = 1;
      moveToClub(G, p, i);
      return p;
    };
    if (i == G.me) {
      // Reserves step up until the squad has 2 GK, 5 DF, 5 MF and 3 FW. Academy prospects are signed by hand.
      const intake: Player[] = [];
      SQUAD_NEEDS.forEach((_, pos) => {
        while (squadOf(G, i).filter((p) => p.p == pos).length < [2, 5, 5, 3][pos]) intake.push(addYouth(pos, average - 8));
      });
      if (intake.length) addNote(G, 'Reserves step up', intake.map((p) => `${p.n} (${POSITIONS[p.p]}, ${p.a})`).join(', ') + ' join the squad to fill gaps.');
    } else {
      SQUAD_NEEDS.forEach((need, pos) => {
        while (squadOf(G, i).filter((p) => p.p == pos).length < need) addYouth(pos, 61 + (average - 61) * 0.5 - 3);
      });
      trimSquad(G, i);
      club.st = random() < 0.3 ? randomInt(0, 2) : club.st;
      club.f = bestFormation(G, i);
    }
    // Computer clubs' income follows their payroll; the player's stays put, so wages are a real choice.
    if (i != G.me) club.rv = Math.round((payroll(G, i) + 0.5) * 10) / 10;
    club.bal = clamp(club.bal + 2.5, i == G.me ? -99 : 1.5, 40);
  });

  // New free agents.
  for (let i = 0; i < 18; i++) createPlayer(G, [0, 1, 1, 2, 2, 3][i % 6], 57 + noise() * 4, randomInt(19, 33));

  ensureContracts(G);
  contractSeasonStart(G);
  if (retired.length) addNote(G, 'Retirements', retired.join(', ') + ' retired.');
  G.xi = autoLineup(G, G.me, G.C[G.me].f);
  G.bench = autoBench(G, G.me, G.xi);
  setBoardTarget(G);
  G.conf = clamp(G.conf, 40, 90);
  addNote(G, `${G.season}–${(G.season + 1 + '').slice(2)} season`, `The board’s target: ${targetText(G.tgt)}.`);
}
