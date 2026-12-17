/**
 * Contracts, the salary budget and the club academy, modelled on MLS roster rules
 * (2026 rules, with the figures raised for 2027–28).
 *
 * Every player at a club has a wage (w, $M a season) and a contract that runs to the end of
 * season ce. Some contracts end with a club option year (op). Wages count against the club's
 * salary budget; designations (DP, U22, supplemental) are given out automatically, wherever
 * they save the most budget.
 */
import { CLUBS, POSITIONS } from './constants';
import { SQUADS } from './data';
import { addNote } from './inbox';
import { createPlayer, moveToClub, squadOf } from './players';
import { noise, random, randomInt } from './random';
import { overall, wage } from './ratings';
import type { Game, Player } from './types';
import { clamp } from './util';

/** Salary budget per club, $M a season. */
export const SALARY_BUDGET = 10;
/** The most one player can count against the budget. Designated Players count exactly this. */
export const MAX_CHARGE = 1;
/** Allocation money: pays down wages over the budget, or a player's wage above the max charge. */
export const ALLOCATION = 9;
/** The most a player who isn’t a Designated Player can earn: the max charge plus up to $3M of allocation money. */
export const ALLOCATION_CEILING = 4;
export const DP_SLOTS = 3;
export const U22_SLOTS = 3;
/** U22 Initiative charge for players aged 20 or under, and 21 to 23. */
export const U22_CHARGE = [0.2, 0.25];
export const U22_AGE = 23;
export const SENIOR_MIN = 0.12;
export const RESERVE_MIN = 0.095;
/** Players on this wage or less can take a supplemental slot, off the budget. */
export const SUPPLEMENTAL_MAX = 0.15;
/** Homegrown players can take a supplemental slot on up to this wage. */
export const HOMEGROWN_MAX = 0.25;
export const SUPPLEMENTAL_SLOTS = 10;
export const MAX_ROSTER = 30;
export const ACADEMY_MAX_LEVEL = 5;
/** Cost to raise the academy from level n to n + 1, by n. */
export const ACADEMY_UPGRADE = [0, 1, 1.5, 2.5, 4];
/** Prospects leave the academy when they turn this age unsigned. */
export const ACADEMY_LEAVE_AGE = 19;

/** Designation: Designated Player, U22 Initiative, supplemental (homegrown or minimum wage), or a regular senior player. */
export type Designation = 'DP' | 'U22' | 'HG' | 'SUP' | '';

export interface CapLine {
  id: number;
  w: number;
  /** Budget charge. */
  ch: number;
  d: Designation;
}

export interface CapSheet {
  lines: CapLine[];
  /** Total budget charge. */
  total: number;
  /** Allocation money used. */
  alloc: number;
  /** Wage a new regular senior player could earn and still fit. */
  room: number;
  dp: number;
  u22: number;
  sup: number;
  roster: number;
  ok: boolean;
  /** Why the sheet breaks the rules, when it does. */
  why: string;
}

const round = (x: number) => Math.round(x * 1000) / 1000;
/** The lowest wage a player can be paid: reserve minimum for under-25s, else senior minimum. */
const minimumWage = (p: Player) => (p.a <= 24 ? RESERVE_MIN : SENIOR_MIN);

/** What a player is worth a season on the open market, from rating and age. Fits the real 2026 pay data. */
export function marketWage(p: Player): number {
  const o = overall(p);
  const ageFactor = p.a <= 20 ? 0.55 : p.a <= 23 ? 0.75 : p.a >= 33 ? 0.7 : p.a >= 31 ? 0.85 : 1;
  return round(Math.max(minimumWage(p), (Math.pow(10, (o - 27.2) / 12.77) / 1000) * ageFactor));
}

/**
 * Works out a club's salary budget. Supplemental slots go first to the best-paid players who
 * qualify, U22 slots to the young players whose charge drops the most, and DP slots to the
 * three biggest wages above the max charge. Pass changes to test a signing or a new wage.
 */
export function capSheet(G: Game, club: number, change: { p: Player; w: number }[] = [], drop: number[] = []): CapSheet {
  const wages = new Map<Player, number>();
  for (const p of squadOf(G, club)) if (!drop.includes(p.id)) wages.set(p, p.w ?? marketWage(p));
  for (const c of change) wages.set(c.p, c.w);
  const players = [...wages.keys()].sort((a, b) => wages.get(b)! - wages.get(a)!);
  const d = new Map<Player, Designation>();

  for (const p of players) {
    if (d.size >= SUPPLEMENTAL_SLOTS) break;
    const w = wages.get(p)!;
    if (p.hg && w <= HOMEGROWN_MAX) d.set(p, 'HG');
    else if (w <= SUPPLEMENTAL_MAX) d.set(p, 'SUP');
  }
  const u22Charge = (p: Player) => U22_CHARGE[p.a <= 20 ? 0 : 1];
  players
    .filter((p) => !d.has(p) && p.a <= U22_AGE && wages.get(p)! <= MAX_CHARGE && wages.get(p)! > u22Charge(p))
    .sort((a, b) => wages.get(b)! - u22Charge(b) - (wages.get(a)! - u22Charge(a)))
    .slice(0, U22_SLOTS)
    .forEach((p) => d.set(p, 'U22'));
  players
    .filter((p) => !d.has(p) && wages.get(p)! > MAX_CHARGE)
    .slice(0, DP_SLOTS)
    .forEach((p) => d.set(p, 'DP'));

  let total = 0;
  let excess = 0;
  let why = '';
  const lines = players.map((p): CapLine => {
    const w = wages.get(p)!;
    const des = d.get(p) || '';
    const ch = des == 'HG' || des == 'SUP' ? 0 : des == 'DP' ? MAX_CHARGE : des == 'U22' ? u22Charge(p) : w;
    if (!des && w > MAX_CHARGE) excess += w - MAX_CHARGE;
    if (!des && w > ALLOCATION_CEILING) why ||= `${p.n} earns too much to play without a Designated Player slot.`;
    total += ch;
    return { id: p.id, w, ch: round(ch), d: des };
  });
  const alloc = Math.max(excess, total - SALARY_BUDGET);
  const count = (x: Designation) => lines.filter((l) => l.d == x).length;
  if (players.length > MAX_ROSTER) why ||= `A roster can hold ${MAX_ROSTER} players.`;
  if (alloc > ALLOCATION + 1e-9) why ||= 'Wages are over the salary budget, even with all the allocation money.';
  return {
    lines,
    total: round(total),
    alloc: round(Math.max(0, alloc)),
    room: round(Math.max(0, Math.min(SALARY_BUDGET + ALLOCATION - total, ALLOCATION - excess))),
    dp: count('DP'),
    u22: count('U22'),
    sup: count('HG') + count('SUP'),
    roster: players.length,
    ok: !why,
    why,
  };
}

/**
 * Whether a club can take on a player at a wage (or pay one of its own a new wage).
 * A club already over the rules may still make moves that don't make things worse.
 */
export function fitsBudget(G: Game, club: number, p: Player, w: number): boolean {
  const after = capSheet(G, club, [{ p, w }]);
  if (after.ok) return true;
  const before = capSheet(G, club);
  return !before.ok && after.alloc <= before.alloc && after.roster <= Math.max(before.roster, MAX_ROSTER) && !after.why.includes('Designated');
}

/** A club's wages, $M a season. Paid from its money a matchday at a time. */
export const payroll = (G: Game, club: number): number => round(squadOf(G, club).reduce((t, p) => t + (p.w ?? marketWage(p)), 0));

/** Staff, travel and facilities, $M a season. */
export const runningCosts = (G: Game, club: number): number => round(squadOf(G, club).reduce((t, p) => t + wage(p), 0));

/** Contract lengths in seasons, by age. */
const preferredYears = (p: Player) => (p.a <= 24 ? 4 : p.a <= 28 ? 3 : p.a <= 31 ? 2 : 1);

/** Gives a player a new contract starting now. */
export function giveContract(G: Game, p: Player, w: number, years = preferredYears(p)): void {
  p.w = round(Math.max(minimumWage(p), w));
  p.ce = G.season + years - 1;
  p.op = random() < 0.35 && years > 1 ? 1 : 0;
}

/** The terms a player asks to extend: a wage and the number of extra seasons. */
export function extensionTerms(G: Game, p: Player): { w: number; y: number } {
  const want = marketWage(p);
  // Before 31, overpaid players take only a modest cut; older players ask the market rate.
  const w = p.a >= 31 ? want : Math.max(want, (p.w ?? 0) * 0.85);
  // A little wiggle per player, so asks aren't all on the formula.
  return { w: round(w * (1 + ((p.id * 7) % 11) / 100)), y: preferredYears(p) };
}

/** Players can only extend in the last two seasons of a contract. */
export const canExtend = (G: Game, p: Player): boolean => p.c == G.me && (p.ce ?? G.season) <= G.season + 1;

export type ExtendResult = { yes: 1 } | { no: string };

/** Offers a player a share of their asking wage. As with bids: the full ask works, 90% half the time, 80% one time in five. */
export function offerExtension(G: Game, id: number, share: number): ExtendResult {
  const p = G.P[id];
  if (!canExtend(G, p)) return { no: 'Contracts can be extended in their last two seasons.' };
  if (p.no !== undefined && p.no > G.day) return { no: `${p.n} won’t talk again until matchday ${p.no + 1}.` };
  const t = extensionTerms(G, p);
  const w = round(t.w * share);
  if (!fitsBudget(G, G.me, p, w)) return { no: 'That wage doesn’t fit your salary budget.' };
  if (random() < (share >= 1 ? 1 : share >= 0.9 ? 0.5 : 0.2)) {
    p.w = w;
    p.ce = (p.ce ?? G.season) + t.y;
    p.op = 0;
    addNote(G, `${p.n} extends`, `New contract: ${wageText(w)} a season until ${p.ce + 1}.`);
    return { yes: 1 };
  }
  p.no = G.day + 3;
  return { no: `${p.n} turned it down. Talks resume after three matchdays.` };
}

/** Picks up or declines a club option. Options not declined are picked up at the end of the season. */
export function setOption(G: Game, id: number, decline: boolean): void {
  const p = G.P[id];
  if (p.c == G.me && p.op) p.op = decline ? 2 : 1;
}

export const wageText = (w: number): string => (w >= 1 ? `$${w.toFixed(2)}M` : `$${Math.round(w * 1000)}K`);

/** 2026 pay in $M by player name, from the data. */
let realPay: Map<string, number> | null = null;
function payFromData(name: string): number | undefined {
  if (!realPay) {
    realPay = new Map();
    for (const rows of Object.values(SQUADS))
      for (const row of rows)
        for (const entry of row.split(';')) {
          const [n, , pay] = entry.split('|');
          realPay.set(n, +pay / 1000);
        }
  }
  return realPay.get(name);
}

/** Starting contracts: real 2026 pay for real players, market wages for the rest. Runs on old saves too. */
export function ensureContracts(G: Game): void {
  for (const p of Object.values(G.P)) {
    if (p.w !== undefined) continue;
    const pay = p.real ? payFromData(p.n) : undefined;
    p.w = round(Math.max(minimumWage(p), pay ?? marketWage(p)));
    p.ce = G.season + (random() < 0.3 ? 0 : randomInt(1, 3));
    p.op = random() < 0.35 ? 1 : 0;
    // Cheap young players at their first club are mostly homegrown.
    if (p.c >= 0 && p.a <= 22 && p.w <= HOMEGROWN_MAX && random() < 0.6) p.hg = 1;
  }
  G.C.forEach((c, i) => {
    c.ac ??= 2;
    // Commercial income is set so the starting payroll is covered, with a little over.
    c.rv ??= Math.round((payroll(G, i) + 0.5) * 10) / 10;
  });
  if (G.me >= 0 && !G.ya) {
    G.ya = [];
    academyIntake(G);
  }
}

/** A prospect's potential as the academy staff see it: a range that narrows with academy level. */
export function potentialRange(G: Game, p: Player): [number, number] {
  const spread = 7 - (G.C[G.me].ac ?? 2);
  const centre = p.pt + (((p.id * 13) % 7) - 3) * (spread / 6);
  return [Math.round(clamp(centre - spread, overall(p), 94)), Math.round(clamp(centre + spread, overall(p), 94))];
}

/** New prospects for the player's academy: more and better ones at a higher level. */
export function academyIntake(G: Game): Player[] {
  const level = G.C[G.me].ac ?? 2;
  const made: Player[] = [];
  for (let i = 0, n = 2 + Math.floor(level / 2) + (random() < 0.5 ? 1 : 0); i < n; i++) {
    const pos = random() < 0.12 ? 0 : randomInt(1, 3);
    const p = createPlayer(G, pos, 41 + level * 1.5 + noise() * 4, randomInt(15, 17));
    delete G.P[p.id];
    p.pt = Math.round(clamp(overall(p) + 12 + random() * (14 + level * 3) + (random() < 0.08 * level ? 8 : 0), 0, 94));
    G.ya!.push(p);
    made.push(p);
  }
  return made;
}

/** Signs a prospect as a homegrown player on a minimum contract. */
export function signProspect(G: Game, id: number): boolean {
  const i = (G.ya || []).findIndex((p) => p.id == id);
  if (i < 0 || G.C[G.me].sq.length >= MAX_ROSTER) return false;
  const [p] = G.ya!.splice(i, 1);
  G.P[p.id] = p;
  p.hg = 1;
  giveContract(G, p, RESERVE_MIN, 3);
  p.op = 1;
  moveToClub(G, p, G.me);
  addNote(G, `${p.n} signs a homegrown deal`, `${POSITIONS[p.p]}, ${p.a}. ${wageText(p.w!)} a season until ${p.ce! + 1}, plus a club option.`);
  return true;
}

export function releaseProspect(G: Game, id: number): void {
  G.ya = (G.ya || []).filter((p) => p.id != id);
}

export function upgradeAcademy(G: Game): boolean {
  const club = G.C[G.me];
  const level = club.ac ?? 2;
  const cost = ACADEMY_UPGRADE[level];
  if (level >= ACADEMY_MAX_LEVEL || club.bal < cost) return false;
  club.bal -= cost;
  club.ac = level + 1;
  return true;
}

/** Yearly academy turnover: prospects grow, 19-year-olds leave, a new intake arrives. */
function academyYear(G: Game): void {
  const left: string[] = [];
  for (const p of G.ya || []) {
    p.a++;
    const growth = Math.min(p.pt - overall(p), 2 + random() * 5);
    p.s = p.s.map((v, i) => (p.p == 0 ? (i == 4 || i == 1 ? v + growth : v) : i < 4 ? v + growth : v)).map((v) => clamp(Math.round(v), 5, 97));
    if (p.a >= ACADEMY_LEAVE_AGE) left.push(p.n);
  }
  G.ya = (G.ya || []).filter((p) => p.a < ACADEMY_LEAVE_AGE);
  if (left.length) addNote(G, 'Academy leavers', `${left.join(', ')} turned ${ACADEMY_LEAVE_AGE} unsigned and left.`, { go: 'academy' });
  const made = academyIntake(G);
  addNote(G, 'Academy intake', `${made.length} new prospects: ${made.map((p) => `${p.n} (${POSITIONS[p.p]}, ${p.a})`).join(', ')}.`, { go: 'academy' });
}

/**
 * End-of-season contracts, run before the new season starts. Options are picked up unless
 * declined; other expiring players re-sign (computer clubs keep the ones worth keeping) or leave.
 */
export function contractYear(G: Game, endedSeason: number): void {
  const mineLeaving: string[] = [];
  const mineOptions: string[] = [];
  G.C.forEach((club, i) => {
    const ranked = squadOf(G, i).sort((a, b) => overall(b) - overall(a));
    for (const p of ranked) {
      if ((p.ce ?? endedSeason + 1) > endedSeason) continue;
      const keeper = ranked.indexOf(p) < 21 && p.a <= 32;
      if (p.op == 1 && (i == G.me || keeper || ranked.indexOf(p) < 24)) {
        p.ce = endedSeason + 1;
        p.op = 0;
        if (i == G.me) mineOptions.push(p.n);
        continue;
      }
      if (i != G.me && keeper && random() < 0.85) {
        const w = extensionTerms(G, p).w;
        if (fitsBudget(G, i, p, w)) {
          p.w = w;
          p.ce = endedSeason + preferredYears(p);
          p.op = random() < 0.35 ? 1 : 0;
          continue;
        }
      }
      if (i == G.me) mineLeaving.push(p.n);
      moveToClub(G, p, -1);
      p.op = 0;
    }
    club.sq = club.sq.filter((id) => G.P[id]);
  });
  if (mineOptions.length) addNote(G, 'Options picked up', `${mineOptions.join(', ')} stay for another season.`, { go: 'club' });
  if (mineLeaving.length) addNote(G, 'Contracts ended', `${mineLeaving.join(', ')} left as free agents.`, { go: 'club' });
}

/** Computer clubs fill their squads from free agency in the off-season, weakest area first. */
export function signFreeAgents(G: Game, club: number, target = 24): void {
  const want = [3, 8, 8, 5];
  for (let guard = 0; guard < 12 && G.C[club].sq.length < target; guard++) {
    const squad = squadOf(G, club);
    const pos = [0, 1, 2, 3].sort((a, b) => squad.filter((p) => p.p == a).length / want[a] - squad.filter((p) => p.p == b).length / want[b])[0];
    const p = Object.values(G.P)
      .filter((x) => x.c < 0 && x.p == pos && fitsBudget(G, club, x, marketWage(x)))
      .sort((a, b) => overall(b) - overall(a))[0];
    if (!p) break;
    giveContract(G, p, marketWage(p));
    moveToClub(G, p, club);
  }
}

/** The season-start part: the academy year and a reminder about contracts ending this season. */
export function contractSeasonStart(G: Game): void {
  academyYear(G);
  const ending = squadOf(G, G.me).filter((p) => p.ce == G.season);
  if (ending.length) {
    addNote(
      G,
      'Contracts ending this season',
      `${ending.map((p) => p.n + (p.op ? ' (club option)' : '')).join(', ')}. Extend them from the Squad screen or they leave for free.`,
      { go: 'club' },
    );
  }
}

/** Names the clubs whose roster breaks the rules: used by the simulation test. */
export const clubsOverBudget = (G: Game): string[] => G.C.map((_, i) => i).filter((i) => !capSheet(G, i).ok).map((i) => CLUBS[i][2]);
