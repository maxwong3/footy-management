/*
 * Shapes of the game state. Everything in Game is plain JSON and is saved as-is,
 * so the short field names are part of the save format: renaming one needs a save migration.
 */

/** A pair of numbers, home first: a score, an aggregate or a penalty count. */
export type Score = [number, number];

/** A starting eleven: player ids in formation slot order, null where a slot is empty. */
export type Lineup = (number | null)[];

export interface Player {
  id: number;
  /** Name. */
  n: string;
  /** Position: 0 goalkeeper, 1 defender, 2 midfielder, 3 forward. */
  p: number;
  /** Age. */
  a: number;
  /** Skills, 5 to 97: finishing, passing, tackling, pace, goalkeeping. */
  s: number[];
  /** Potential: the overall rating the player can grow to. */
  pt: number;
  /** Energy, 0 to 100. */
  e: number;
  /** Goals this season. */
  g: number;
  /** Assists this season. */
  as: number;
  /** Appearances this season. */
  ap: number;
  /** Yellow cards this season. */
  yc: number;
  /** Matchdays left out injured. */
  inj: number;
  /** Matches left suspended. */
  sus: number;
  /** Club index, or -1 for a free agent. */
  c: number;
  /** Sum of this season's match ratings (divide by ap for the average). */
  r: number;
  /** 1 when the player's club has listed them for sale. */
  sale?: number;
  /** 1 for a real player from the data files. */
  real?: number;
  /** 1 when the age is estimated, not real. */
  ea?: number;
  /** The selling club won't negotiate again until after this matchday. */
  no?: number;
  /** Extra asking-price markup after rejected bids (0.05 per rejection). */
  up?: number;
  /** Set once a suspension is first seen in a regular season. Not read anywhere. */
  _s?: number;
  /** Temporary: suspension served this matchday. */
  srv?: number;
  /** Matchday stamp (see matchdayStamp) when the player joined their club. Missing for players there from the start. */
  jd?: number;
  /** Wage, $M a season. */
  w?: number;
  /** Contract runs to the end of this season. */
  ce?: number;
  /** Club option on the last year: 1 open (picked up unless declined), 2 declined. */
  op?: number;
  /** 1 for a homegrown player (from a club academy). */
  hg?: number;
}

export interface Club {
  /** Squad: player ids. */
  sq: number[];
  /** Transfer balance in $M. */
  bal: number;
  /** Formation, a key of FORMATIONS. */
  f: string;
  /** Style: 0 possession, 1 counter, 2 high press. */
  st: number;
  /** Mentality: 0 defensive, 1 balanced, 2 attacking. */
  m: number;
  /** The eleven that started the club's last match, for chemistry. */
  lx?: Lineup;
  /** Commercial income (sponsors, broadcast), $M a season. */
  rv?: number;
  /** Academy level, 1 to 5. */
  ac?: number;
}

export interface InboxNote {
  /** Title. */
  t: string;
  /** Body. */
  b: string;
  /** Matchday. */
  d: number;
  /** Season. */
  s: number;
  /** Tab to open when the note is clicked. */
  go?: string;
}

/** An incoming offer for one of the player's own players. */
export interface Offer {
  id: number;
  /** Buying club. */
  c: number;
  fee: number;
  /** Offer expires at this matchday. */
  x: number;
}

/** A playoff tie between a higher and a lower seed. */
export interface Tie {
  hi: number;
  lo: number;
  /** Leg scores, home team first. */
  l: Score[];
  /** Winner. */
  w?: number | null;
  /** Penalty shootout score, if any. */
  pen?: Score | null;
  /** True when it went to extra time. */
  et?: boolean;
}

export interface Playoffs {
  /** Seeds: club indexes in seed order. */
  s: number[];
  /** Rounds of ties. */
  r: Tie[][];
}

export interface SeasonRecord {
  s: number;
  /** The player's club that season. */
  c: number;
  /** Final league position. */
  p?: number;
  pts?: number;
  /** Champion. */
  ch: number;
}

export interface Game {
  /** Save format version. */
  v: number;
  season: number;
  /** 0–33 regular season, 34–39 playoff steps, 40 season over. */
  day: number;
  /** The player's club index, or -1 before choosing one. */
  me: number;
  /** Next player id. */
  n: number;
  P: Record<number, Player>;
  C: Club[];
  /** Results by fixture index. */
  res: Record<number, Score>;
  inbox: InboxNote[];
  /** Board confidence, 0 to 100. */
  conf: number;
  hist: SeasonRecord[];
  off: Offer[];
  /** Training focus: an index of TRAINING_FOCUS (4 is recovery). */
  tr: number;
  /** The player's lineup. */
  xi: Lineup;
  /** The player's substitutes for the next match, up to BENCH_SIZE. Missing in older saves. */
  bench?: number[];
  po: Playoffs | null;
  /** Board target: finishing position. */
  tgt: number;
  last: null;
  id: number;
  /** Final league position and points, set when the regular season ends. */
  fin?: { p: number; pts: number } | null;
  sacked?: number;
  /** 1 while the player's club money is below zero. */
  red?: number;
  /** The player's academy prospects. They aren't in P until signed. */
  ya?: Player[];
}

export interface LeagueFixture {
  /** Fixture index, key into Game.res. */
  i: number;
  /** Matchday. */
  d: number;
  h: number;
  a: number;
  /** True for a division rivals match. */
  v: boolean;
  r?: Score;
}

export interface PlayoffFixture {
  tie: Tie;
  i: number;
  h: number;
  a: number;
  /** A knockout match: goes to extra time and penalties if level. */
  ko: boolean;
  /** First-leg aggregate, from this match's home team's view. */
  agg: Score | null;
}

export type Fixture = LeagueFixture | PlayoffFixture;

export interface SideStats {
  /** Shots. */
  sh: number;
  /** On target. */
  on: number;
  /** Possession, summed per minute. */
  ps: number;
  /** Yellow cards. */
  yc: number;
}

/** One team in a match. */
export interface Side {
  c: number;
  f: string;
  /** Players on the pitch, by slot. */
  xi: Lineup;
  off: number[];
  men: number;
  st: number;
  /** Substitutions left. */
  subs: number;
  x: SideStats;
  /** Position of each slot. */
  sl: number[];
  /** Everyone who has played. */
  pl: Lineup;
  /** Substitutes who travelled. Missing in matches from older code: then anyone available can come on. */
  bn?: number[];
  /** Chemistry at kick-off, 0 to 1. */
  ch?: number;
}

/** Team strength for a stretch of the match. */
export interface Power {
  /** Attack. */
  a: number;
  /** Defence. */
  d: number;
  /** Control (midfield). */
  c: number;
  /** Goalkeeper. */
  g: number;
}

export interface MatchEvent {
  /** Minute. */
  m: number;
  /** Kind: goal, save, miss, post, yc, red, inj, sub, ht, et, ft, pg (penalty scored), pm (penalty missed). */
  k: string;
  /** Team: 0 home, 1 away. */
  t?: number;
  p?: number | null;
  q?: number | null;
  s?: number[];
  why?: string;
}

export interface Match {
  h: number;
  a: number;
  min: number;
  sc: Score;
  ko: boolean;
  agg: Score | null;
  ev: MatchEvent[];
  /** Ball position, 0 (home goal) to 100 (away goal). */
  ball: number;
  done: boolean;
  pen: Score | null;
  win: number | null;
  T: [Side, Side];
  /** Energy during the match, by player id. */
  en: Record<number, number>;
  /** Goals in this match, by player id. */
  gl: Record<number, number>;
  /** Match rating, by player id. */
  rt: Record<number, number>;
  /** 1 for a neutral venue (no home advantage). */
  neu: number;
  /** Cached team power; null to recalculate. */
  pw?: [Power, Power] | null;
  /** Yellow cards, by player id. */
  yl?: Record<number, number>;
  /** Red cards, by player id. */
  rd?: Record<number, number>;
  /** Injuries: matchdays out, by player id. */
  ij?: Record<number, number>;
}
