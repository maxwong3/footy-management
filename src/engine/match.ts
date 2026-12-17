/**
 * Match simulation, one minute at a time. Live and simulated matches use this same code:
 * the page calls tickMatch once per step, everything else calls playMatch.
 */
import { chemistry, chemistryFactor } from './chemistry';
import { autoBench, autoLineup, fixMyLineup } from './lineup';
import { isAvailable, squadOf } from './players';
import { random, randomInt, weightedPick } from './random';
import { formationSlots, positionFit, ratingAt } from './ratings';
import type { Game, Lineup, Match, Power, Score, Side } from './types';
import { clamp } from './util';

function createSide(G: Game, club: number, lineup?: Lineup | 0, bench?: number[]): Side {
  const c = G.C[club];
  const formation = c.f;
  const xi = lineup || autoLineup(G, club, formation);
  return {
    bn: [...(bench || autoBench(G, club, xi))],
    ch: chemistry(G, club, xi).total,
    c: club,
    f: formation,
    xi: [...xi],
    off: [],
    men: c.m,
    st: c.st,
    subs: 5,
    x: { sh: 0, on: 0, ps: 0, yc: 0 },
    sl: formationSlots(formation),
    pl: [...xi],
  };
}

export interface MatchOptions {
  /** Knockout: extra time and penalties if level. */
  ko?: boolean;
  /** First-leg aggregate, home team first. */
  agg?: Score | null;
}

/** The player's club takes their chosen eleven and bench; other clubs pick their best. */
function mySideOr(G: Game, club: number): Side {
  if (club != G.me) return createSide(G, club);
  const xi = fixMyLineup(G);
  return createSide(G, club, xi, G.bench);
}

/** Sets up a match. The player's club uses their chosen lineup; other clubs pick their best. */
export function createMatch(G: Game, home: number, away: number, options: MatchOptions = {}): Match {
  const m: Match = {
    h: home,
    a: away,
    min: 0,
    sc: [0, 0],
    ko: !!options.ko,
    agg: options.agg || null,
    ev: [],
    ball: 50,
    done: false,
    pen: null,
    win: null,
    T: [mySideOr(G, home), mySideOr(G, away)],
    en: {},
    gl: {},
    rt: {},
    neu: 0,
  };
  // Everyone starts with their current energy and a match rating of 6 to 6.6.
  m.T.forEach((t) =>
    t.xi.forEach((id) => {
      if (id) {
        m.en[id] = G.P[id].e;
        m.rt[id] = 6 + random() * 0.6;
      }
    }),
  );
  return m;
}

/** How much each slot role adds to attack, defence and control (GK, DF, MF, FW, AM, WM). */
const ATTACK_SHARE = [0, 0.1, 0.42, 1, 0.75, 0.42];
const DEFENCE_SHARE = [0, 1, 0.42, 0.08, 0.2, 0.42];
const CONTROL_SHARE = [0, 0.2, 1, 0.22, 0.75, 1];
/** How likely each role is to take a shot, and to assist one. */
const SHOOTER_WEIGHT = [0, 0.3, 1, 2, 1.5, 1];
const ASSIST_WEIGHT = [0.03, 0.5, 1.4, 0.9, 1.4, 1.4];

/** Team strength from the players on the pitch, their energy and the tactics. */
function teamPower(G: Game, m: Match, k: number): Power {
  const t = m.T[k];
  const o = m.T[1 - k];
  let attack = 0;
  let defence = 0;
  let control = 0;
  let keeper = 20;
  t.xi.forEach((id, slot) => {
    if (!id) return;
    const p = G.P[id];
    const pos = t.sl[slot];
    const form = positionFit(p, pos) * (0.74 + (0.26 * m.en[id]) / 100);
    const s = p.s;
    if (pos == 0) {
      keeper = s[4] * form;
      return;
    }
    const a = (s[0] * 0.6 + s[3] * 0.25 + s[1] * 0.15) * form;
    const d = (s[2] * 0.75 + s[3] * 0.25) * form;
    const c = (s[1] * 0.65 + s[2] * 0.35) * form;
    attack += a * ATTACK_SHARE[pos];
    defence += d * DEFENCE_SHARE[pos];
    control += c * CONTROL_SHARE[pos];
  });
  attack /= 4.08;
  defence /= 5.84;
  control /= 5.24;

  // Chemistry: up to 4% either way.
  const chem = chemistryFactor(t.ch ?? 0.5);
  attack *= chem;
  defence *= chem;
  control *= chem;

  // Mentality: defensive, balanced, attacking.
  attack *= [0.86, 1, 1.15][t.men];
  defence *= [1.13, 1, 0.87][t.men];

  // Style: possession, counter, high press.
  if (t.st == 0) control *= 1.06;
  if (t.st == 1) control *= 0.95;
  if (t.st == 2) {
    control *= 1.02;
    defence *= 1.02;
  }
  // Counter beats high press, high press beats possession, possession beats counter.
  if ((t.st == 1 && o.st == 2) || (t.st == 2 && o.st == 0) || (t.st == 0 && o.st == 1)) attack *= 1.07;

  // Home advantage.
  if (k == 0 && !m.neu) {
    attack *= 1.05;
    defence *= 1.02;
    control *= 1.03;
  }
  return { a: attack, d: defence, c: control, g: keeper };
}

/** Substitution. Returns false if it isn't allowed. */
export function substitute(G: Game, m: Match, k: number, out: number | null, inn: number, why?: string): boolean {
  const t = m.T[k];
  const slot = t.xi.indexOf(out);
  if (slot < 0 || t.subs < 1 || t.pl.includes(inn) || !inn || !isAvailable(G.P[inn]) || G.P[inn].c != t.c) return false;
  if (t.bn && !t.bn.includes(inn)) return false;
  t.xi[slot] = inn;
  t.pl.push(inn);
  t.subs--;
  m.en[inn] = G.P[inn].e;
  m.rt[inn] = 6 + random() * 0.4;
  m.ev.push({ m: m.min, k: 'sub', t: k, p: inn, q: out, why });
  m.pw = null;
  return true;
}

/** Substitutes who are still available and haven't played yet. */
export const benchOf = (G: Game, m: Match, k: number) => {
  const t = m.T[k];
  return squadOf(G, t.c).filter((p) => isAvailable(p) && !t.pl.includes(p.id) && (!t.bn || t.bn.includes(p.id)));
};

/** Brings on the best bench player for the outgoing player's slot. */
function substituteBest(G: Game, m: Match, k: number, out: number, why?: string): boolean {
  const t = m.T[k];
  const pos = t.sl[t.xi.indexOf(out)];
  const best = benchOf(G, m, k).sort((a, b) => ratingAt(b, pos) - ratingAt(a, pos))[0];
  return best ? substitute(G, m, k, out, best.id, why) : false;
}

/** The computer manager: changes mentality after an hour, and replaces tired players at set minutes. */
function computerManager(G: Game, m: Match, k: number): void {
  const t = m.T[k];
  const lead = m.sc[k] - m.sc[1 - k] + (m.agg ? m.agg[k] - m.agg[1 - k] : 0);
  if (m.min >= 60) t.men = lead < 0 ? 2 : lead > 0 && m.min > 75 ? 0 : 1;
  if ([58, 66, 74, 82].includes(m.min) && t.subs) {
    const tiredest = t.xi.filter((id, slot) => id && t.sl[slot]).sort((a, b) => m.en[a as number] - m.en[b as number])[0];
    if (tiredest && m.en[tiredest] < 78) substituteBest(G, m, k, tiredest);
  }
  m.pw = null;
}

/** Chance per minute that a team gets a shot, before strength and possession. */
const SHOT_RATE = 0.142;
/** Base chance that a shot is a goal. Goals per match depend mostly on this. */
const GOAL_RATE = 0.094;

/** Plays one minute. */
export function tickMatch(G: Game, m: Match): void {
  if (m.done) return;
  m.min++;
  const minute = m.min;
  if (!m.pw || minute % 5 == 0) m.pw = [teamPower(G, m, 0), teamPower(G, m, 1)];
  for (const k of [0, 1]) if (m.T[k].c != G.me && minute >= 55 && minute % 4 != 1) computerManager(G, m, k);
  if (!m.pw) m.pw = [teamPower(G, m, 0), teamPower(G, m, 1)];

  const [homePower, awayPower] = m.pw;
  const homeShare = homePower.c ** 3 / (homePower.c ** 3 + awayPower.c ** 3);
  m.T[0].x.ps += homeShare;
  m.T[1].x.ps += 1 - homeShare;
  m.ball = clamp(m.ball + (random() - 0.5) * 44 + (homeShare - 0.5) * 30 + (50 - m.ball) * 0.35, 12, 88);

  for (const k of [0, 1]) {
    const mine = k ? awayPower : homePower;
    const theirs = k ? homePower : awayPower;
    const t = m.T[k];
    const o = m.T[1 - k];
    const share = k ? 1 - homeShare : homeShare;

    // Shots
    if (random() < SHOT_RATE * 2 * (0.45 + 0.45 * share) * 0.74 * (mine.a / theirs.d) ** 1.35) {
      const onPitch = t.xi.filter(Boolean) as number[];
      const posOf = (id: number) => t.sl[t.xi.indexOf(id)];
      const shooter = weightedPick(onPitch, (id) => SHOOTER_WEIGHT[posOf(id)] * (G.P[id].s[0] / 60) ** 2);
      const sp = G.P[shooter];
      const assist =
        random() < 0.72 ? weightedPick(onPitch.filter((id) => id != shooter), (id) => ASSIST_WEIGHT[posOf(id)] * (G.P[id].s[1] / 60) ** 2) : null;
      t.x.sh++;
      m.ball = k ? 10 : 90;
      const keeper = o.xi[0];
      const goalChance =
        GOAL_RATE * (sp.s[0] / 64) ** 1.1 * (64 / Math.max(theirs.g, 25)) ** 1.2 * [0.92, 0.92, 0.92, 1.1, 1, 0.92][posOf(shooter)];
      if (random() < goalChance) {
        t.x.on++;
        m.sc[k]++;
        m.gl[shooter] = (m.gl[shooter] || 0) + 1;
        m.rt[shooter] += 1.1;
        if (assist) m.rt[assist] += 0.6;
        o.xi.forEach((id, slot) => {
          if (id && o.sl[slot] < 2) m.rt[id] -= 0.3;
        });
        m.ev.push({ m: minute, k: 'goal', t: k, p: shooter, q: assist, s: [...m.sc] });
      } else if (random() < 0.4) {
        t.x.on++;
        if (keeper) m.rt[keeper] += 0.17;
        m.ev.push({ m: minute, k: 'save', t: k, p: shooter, q: keeper });
      } else m.ev.push({ m: minute, k: random() < 0.12 ? 'post' : 'miss', t: k, p: shooter, q: assist });
    }

    // Cards: a second yellow, or a straight red 2% of the time, sends the player off.
    if (random() < 0.02) {
      const id = weightedPick(t.xi.filter((x, slot) => x && t.sl[slot]) as number[], (id) => 110 - G.P[id].s[2]);
      const yellows = m.yl || (m.yl = {});
      t.x.yc++;
      if (yellows[id] || random() < 0.02) {
        m.ev.push({ m: minute, k: 'red', t: k, p: id });
        t.xi[t.xi.indexOf(id)] = null;
        (m.rd || (m.rd = {}))[id] = 1;
        m.rt[id] -= 1.5;
        m.pw = null;
      } else {
        yellows[id] = 1;
        m.ev.push({ m: minute, k: 'yc', t: k, p: id });
      }
    }

    // Injuries: tired players are more likely to get hurt.
    if (random() < 0.0016) {
      const id = weightedPick(t.xi.filter(Boolean) as number[], (id) => 130 - m.en[id]);
      (m.ij || (m.ij = {}))[id] = randomInt(1, 7);
      m.ev.push({ m: minute, k: 'inj', t: k, p: id });
      if (!substituteBest(G, m, k, id, 'inj')) t.xi[t.xi.indexOf(id)] = null;
      m.pw = null;
    }

    // Energy: high press and attacking tire players faster; keepers and over-31s differ.
    const drain = 0.27 * (t.st == 2 ? 1.28 : 1) * (t.men == 2 ? 1.08 : 1);
    t.xi.forEach((id, slot) => {
      if (id) m.en[id] = Math.max(20, m.en[id] - drain * (t.sl[slot] ? 1 : 0.3) * (G.P[id].a > 31 ? 1.15 : 1));
    });
  }

  if (minute == 45) m.ev.push({ m: minute, k: 'ht' });
  const margin = () => {
    const home = m.sc[0] + (m.agg ? m.agg[0] : 0);
    const away = m.sc[1] + (m.agg ? m.agg[1] : 0);
    return home - away;
  };
  if (minute == 90) {
    if (m.ko && margin() == 0) m.ev.push({ m: minute, k: 'et' });
    else endMatch(m, margin());
  }
  if (minute == 120) {
    if (margin() == 0) penalties(G, m);
    else endMatch(m, margin());
  }
}

/** Shootout: five kicks each, stopping once one side can't catch up, then sudden death. */
function penalties(G: Game, m: Match): void {
  const score: Score = [0, 0];
  const taken = [0, 0];
  const kick = (k: number) => {
    const t = m.T[k];
    const keeper = m.T[1 - k].xi[0];
    const takers = (t.xi.filter((id, slot) => id && t.sl[slot]) as number[]).sort((a, b) => G.P[b].s[0] - G.P[a].s[0]);
    const taker = takers[taken[k]++ % takers.length];
    const scored = random() < clamp(0.76 + (G.P[taker].s[0] - (keeper ? G.P[keeper].s[4] : 30)) * 0.004, 0.5, 0.93);
    if (scored) score[k]++;
    m.ev.push({ m: m.min, k: scored ? 'pg' : 'pm', t: k, p: taker, s: [...score] });
  };
  for (let n = 0; n < 5; n++) {
    for (const k of [0, 1]) {
      if (score[0] > score[1] + 5 - taken[1] || score[1] > score[0] + 5 - taken[0]) break;
      kick(k);
    }
  }
  while (score[0] == score[1]) {
    kick(0);
    kick(1);
  }
  m.pen = score;
  endMatch(m, score[0] - score[1]);
}

function endMatch(m: Match, margin: number): void {
  m.done = true;
  m.win = margin > 0 ? m.h : margin < 0 ? m.a : null;
  m.ev.push({ m: m.min, k: 'ft', s: [...m.sc] });
}

/** Plays the rest of a match. */
export function playMatch(G: Game, m: Match): Match {
  while (!m.done) tickMatch(G, m);
  return m;
}

/** Writes a finished match into player records: appearances, energy, goals, ratings, cards, injuries. */
export function settleMatch(G: Game, m: Match): void {
  for (const k of [0, 1]) {
    const t = m.T[k];
    const lead = m.sc[k] - m.sc[1 - k];
    // The starting eleven, for next match's chemistry.
    G.C[t.c].lx = t.pl.slice(0, 11);
    t.pl.forEach((id) => {
      const p = G.P[id as number];
      if (!p) return;
      const i = id as number;
      p.ap++;
      p.e = Math.round(m.en[i]);
      p.g += m.gl[i] || 0;
      // Result bonus, plus a clean-sheet bonus for keepers and defenders.
      m.rt[i] = clamp(m.rt[i] + (lead > 0 ? 0.5 : lead < 0 ? -0.3 : 0) + (m.sc[1 - k] == 0 && p.p < 2 ? 0.6 : 0), 3, 10);
      p.r += m.rt[i];
      // Every fifth yellow card is a one-match ban.
      if (m.yl && m.yl[i] && ++p.yc % 5 == 0) p.sus = 1;
      if (m.rd && m.rd[i]) p.sus = 1;
      if (m.ij && m.ij[i]) p.inj = m.ij[i];
    });
  }
  m.ev.forEach((e) => {
    if (e.k == 'goal' && e.q && G.P[e.q]) G.P[e.q].as++;
  });
}
