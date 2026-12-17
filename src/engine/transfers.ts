/** Buying, selling and the computer clubs' transfer market. */
import { CLUBS, POSITIONS, SQUAD_NEEDS } from './constants';
import { fitsBudget, giveContract, marketWage, MAX_ROSTER } from './contracts';
import { addNote } from './inbox';
import { fixMyLineup } from './lineup';
import { countAtPosition, createPlayer, moveToClub, squadOf } from './players';
import { noise, pick, random, randomInt } from './random';
import { marketValue, overall } from './ratings';
import type { Game, Player } from './types';
import { roundFee } from './util';

/** Most players the player's squad can have before signing anyone. */
const MAX_SQUAD = MAX_ROSTER;
/** Fewest players the player's squad can drop to. */
const MIN_SQUAD = 16;
/** Computer clubs release their weakest spare players above this size. */
const COMPUTER_MAX_SQUAD = 28;

/** Transfer windows: matchdays 1–10 and 23–27. */
export const windowOpen = (G: Game): boolean => G.day <= 9 || (G.day >= 22 && G.day <= 26);

export const windowText = (G: Game): string =>
  G.day <= 9
    ? 'Summer window open until matchday 10'
    : G.day < 22
      ? 'Window closed until the winter break'
      : G.day <= 26
        ? 'Winter window open until matchday 27'
        : 'Window closed until next season';

/** Asking price in $M. Free agents cost a quarter of their value; clubs want more for their top three. */
export function askingPrice(G: Game, p: Player): number {
  if (p.c < 0) return 0;
  const isTopThree =
    squadOf(G, p.c)
      .sort((a, b) => overall(b) - overall(a))
      .indexOf(p) < 3;
  const markup = p.sale ? 0.95 : isTopThree ? (overall(p) > 74 ? 2 : 1.5) : 1.18;
  return roundFee(marketValue(p) * markup * (1 + (p.up || 0)));
}

export type BidResult = { yes: 1; fee: number } | { no: string };

/**
 * The player bids a share of the asking price. The full price is accepted; 90% works half
 * the time and 80% one time in five. A rejection blocks talks for two matchdays and raises the price.
 */
export function makeBid(G: Game, id: number, share: number): BidResult {
  const p = G.P[id];
  const me = G.C[G.me];
  const fee = roundFee(askingPrice(G, p) * share);
  if (p.c < 0) share = 1;
  if (p.c >= 0 && !windowOpen(G)) return { no: 'The transfer window is closed.' };
  if (me.sq.length >= MAX_SQUAD) return { no: `Your squad is full at ${MAX_SQUAD} players.` };
  if (fee > me.bal) return { no: 'You can’t afford that.' };
  if (!fitsBudget(G, G.me, p, signingWage(p))) return { no: 'Their wage doesn’t fit your salary budget.' };
  if (p.no !== undefined && p.no > G.day) return { no: `They won’t talk again until matchday ${p.no + 1}.` };

  if (random() < (share >= 1 ? 1 : share >= 0.9 ? 0.5 : 0.2)) {
    const from = p.c;
    if (from >= 0) {
      G.C[from].bal += fee;
      replaceIfShort(G, from, p);
    }
    me.bal -= fee;
    if (from < 0) giveContract(G, p, signingWage(p));
    moveToClub(G, p, G.me);
    addNote(
      G,
      `${p.n} signs`,
      `${POSITIONS[p.p]}, rated ${Math.round(overall(p))}, ${from < 0 ? 'on a free transfer' : 'from ' + CLUBS[from][2]} for $${fee.toFixed(2)}M.`,
    );
    return { yes: 1, fee };
  }
  p.no = G.day + 2;
  p.up = (p.up || 0) + 0.05;
  return { no: `${CLUBS[p.c][2]} turned it down and raised their price.` };
}

/** The wage a player joins on: a free agent asks the market rate; anyone else keeps their contract. */
export const signingWage = (p: Player): number => (p.c < 0 || p.w === undefined ? marketWage(p) : p.w);

/** When a computer club sells, it promotes a youngster if that leaves it short at the position. */
function replaceIfShort(G: Game, club: number, sold: Player): void {
  if (squadOf(G, club).filter((x) => x.p == sold.p && x != sold).length < SQUAD_NEEDS[sold.p] - 1) {
    moveToClub(G, createPlayer(G, sold.p, overall(sold) - 6 + noise() * 2, randomInt(18, 24)), club);
  }
}

/** Accepts an incoming offer. Returns false if the squad is at the minimum. */
export function acceptOffer(G: Game, index: number): boolean {
  const offer = G.off[index];
  const p = G.P[offer.id];
  if (G.C[G.me].sq.length <= MIN_SQUAD) return false;
  G.off = G.off.filter((x) => x.id != offer.id);
  G.C[G.me].bal += offer.fee;
  G.C[offer.c].bal -= offer.fee;
  moveToClub(G, p, offer.c);
  trimSquad(G, offer.c);
  G.xi = G.xi.map((x) => (x == p.id ? null : x));
  fixMyLineup(G);
  addNote(G, `${p.n} sold`, `${CLUBS[offer.c][2]} paid $${offer.fee.toFixed(2)}M.`);
  return true;
}

/** Releases one of the player's own players for free. */
export function releasePlayer(G: Game, id: number): boolean {
  if (G.C[G.me].sq.length <= MIN_SQUAD) return false;
  moveToClub(G, G.P[id], -1);
  G.off = G.off.filter((o) => o.id != id);
  fixMyLineup(G);
  return true;
}

/** Releases a computer club's weakest spare players until the squad is down to size. */
export function trimSquad(G: Game, club: number): void {
  while (G.C[club].sq.length > COMPUTER_MAX_SQUAD) {
    const spare = squadOf(G, club).filter((p) => countAtPosition(squadOf(G, club), p.p) > SQUAD_NEEDS[p.p]);
    moveToClub(G, (spare.length ? spare : squadOf(G, club)).sort((a, b) => overall(a) - overall(b))[0], -1);
  }
}

/** Run after each matchday while a window is open: offers for the player's players, then two computer signings. */
export function runMarket(G: Game): void {
  if (!windowOpen(G)) {
    G.off = [];
    return;
  }
  G.off = G.off.filter((o) => o.x > G.day && G.P[o.id] && G.P[o.id].c == G.me);

  // Offers for the player's squad. Listed players attract them far more often.
  for (const p of squadOf(G, G.me)) {
    if (G.off.some((o) => o.id == p.id) || random() > (p.sale ? 0.6 : overall(p) > 64 ? 0.02 : 0.008)) continue;
    const value = marketValue(p);
    const fee = roundFee(value * (p.sale ? 0.75 + random() * 0.4 : 1.1 + random() * 0.5));
    // Buyers: clubs that can pay and would put the player near the top of their depth chart.
    const buyers = G.C.map((_, i) => i).filter(
      (i) => i != G.me && G.C[i].bal >= fee && fitsBudget(G, i, p, p.w ?? marketWage(p)) && squadOf(G, i).filter((x) => x.p == p.p && overall(x) > overall(p)).length < [1, 4, 4, 2][p.p],
    );
    if (buyers.length) {
      const buyer = pick(buyers);
      G.off.push({ id: p.id, c: buyer, fee, x: G.day + 3 });
      addNote(G, `Offer for ${p.n}`, `${CLUBS[buyer][2]} offer $${fee.toFixed(2)}M. You have three matchdays to answer.`, { go: 'transfers' });
    }
  }

  // Two random computer clubs try to upgrade a random position.
  for (let n = 0; n < 2; n++) {
    const club = randomInt(0, 29);
    if (club == G.me) continue;
    const squad = squadOf(G, club);
    const pos = randomInt(0, 3);
    // The player to beat: the club's 1st keeper, 4th defender or midfielder, or 2nd forward.
    const benchmark = squad.filter((p) => p.p == pos).sort((a, b) => overall(b) - overall(a))[[0, 3, 3, 1][pos]];
    if (!benchmark) continue;
    const targets = Object.values(G.P).filter(
      (p) => p.p == pos && p.c != club && p.c != G.me && overall(p) > overall(benchmark) + 2 && askingPrice(G, p) <= G.C[club].bal && fitsBudget(G, club, p, signingWage(p)),
    );
    if (!targets.length) continue;
    const p = pick(targets);
    const fee = askingPrice(G, p);
    const from = p.c;
    if (from >= 0) {
      G.C[from].bal += fee;
      replaceIfShort(G, from, p);
    }
    G.C[club].bal -= fee;
    if (from < 0) giveContract(G, p, signingWage(p));
    moveToClub(G, p, club);
    trimSquad(G, club);
    if (fee > 2.5) {
      addNote(
        G,
        `${CLUBS[club][2]} sign ${p.n}`,
        `${POSITIONS[p.p]}, rated ${Math.round(overall(p))}, ${from < 0 ? 'a free agent' : 'from ' + CLUBS[from][2]} for $${fee.toFixed(1)}M.`,
      );
    }
  }
}
