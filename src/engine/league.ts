/** Fixtures, the calendar and league tables. */
import { CALENDAR, CLUBS, DIVISIONS, divisionOf } from './constants';
import { SCHEDULE } from './data';
import type { Game, LeagueFixture } from './types';
import { clamp } from './util';

/** Date of a calendar step (0–39) in the current season. */
export function matchDate(G: Game, day: number): Date {
  const date = new Date(CALENDAR[clamp(day, 0, 39)]);
  date.setDate(date.getDate() + 364 * (G.season - 2027));
  return date;
}

/** The 15 matches of a regular-season matchday (0–33). Non-division hosting swaps every other season. */
export function fixtures(G: Game, day: number): LeagueFixture[] {
  const out: LeagueFixture[] = [];
  const flip = (G.season - 2027) % 2;
  for (let i = day * 15; i < day * 15 + 15; i++) {
    let home = parseInt(SCHEDULE[i * 2], 36);
    let away = parseInt(SCHEDULE[i * 2 + 1], 36);
    if (flip) [home, away] = [away, home];
    out.push({ i, d: day, h: home, a: away, v: divisionOf(home) == divisionOf(away), r: G.res[i] });
  }
  return out;
}

export interface TableRow {
  /** Club index. */
  t: number;
  /** Played. */
  p: number;
  w: number;
  d: number;
  l: number;
  /** Goals for. */
  f: number;
  /** Goals against. */
  a: number;
  pts: number;
  /** Form: one letter (w, d, l) per match, oldest first. */
  fm: string;
}

/** Table rows by club index, from the results so far. With divisionOnly, only division rivals matches count. */
export function table(G: Game, divisionOnly?: boolean): TableRow[] {
  const rows: TableRow[] = CLUBS.map((_, i) => ({ t: i, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0, fm: '' }));
  for (let d = 0; d < Math.min(G.day, 34); d++) {
    for (const m of fixtures(G, d)) {
      if (!m.r || (divisionOnly && !m.v)) continue;
      const [x, y] = m.r;
      const home = rows[m.h];
      const away = rows[m.a];
      home.p++;
      away.p++;
      home.f += x;
      home.a += y;
      away.f += y;
      away.a += x;
      const record = (row: TableRow, result: 'w' | 'd' | 'l') => {
        row[result]++;
        row.pts += result == 'w' ? 3 : result == 'd' ? 1 : 0;
        row.fm += result;
      };
      if (x > y) {
        record(home, 'w');
        record(away, 'l');
      } else if (x < y) {
        record(away, 'w');
        record(home, 'l');
      } else {
        record(home, 'd');
        record(away, 'd');
      }
    }
  }
  return rows;
}

/** Tiebreakers: points, wins, goal difference, goals scored, then club order. */
export const compareRows = (a: TableRow, b: TableRow): number =>
  b.pts - a.pts || b.w - a.w || b.f - b.a - (a.f - a.a) || b.f - a.f || a.t - b.t;

export interface Standings {
  /** The single table, sorted. */
  tb: TableRow[];
  /** League position by club index (1 is top). */
  pos: number[];
  /** Division tables (division matches only), sorted. */
  divs: TableRow[][];
  /** Division winners. */
  win: Set<number>;
  /** Playoff qualifiers: the five division winners, then the best of the rest, 16 in all. */
  q: Set<number>;
  /** Qualifiers in seed order. */
  seeds: number[];
}

export function standings(G: Game): Standings {
  const tb = table(G).sort(compareRows);
  const pos: number[] = [];
  tb.forEach((row, i) => (pos[row.t] = i + 1));
  const divisionRows = table(G, true);
  const divs = DIVISIONS.map((_, d) => divisionRows.slice(d * 6, d * 6 + 6).sort((a, b) => compareRows(a, b) || pos[a.t] - pos[b.t]));
  const qualified = new Set(divs.map((d) => d[0].t));
  const winners = new Set(qualified);
  for (const row of tb) {
    if (qualified.size > 15) break;
    qualified.add(row.t);
  }
  return { tb, pos, divs, win: winners, q: qualified, seeds: tb.filter((row) => qualified.has(row.t)).map((row) => row.t) };
}
