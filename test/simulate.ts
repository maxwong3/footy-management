/*
 * Simulates ten seasons and prints league averages, then compares tactics.
 * It has no assertions: read the output. Run with: npm test
 */
import * as E from '../src/engine';

const ME = 27; // Seattle
const G = E.createGame(ME);
const round = (x: number) => Math.round(x);

{
  const players = Object.values(G.P).sort((a, b) => E.overall(b) - E.overall(a));
  console.log(players.slice(0, 25).map((p) => `${p.n} ${round(E.overall(p))}`).join(', '));
  console.log(E.CLUBS.map((c, i) => `${c[0]} ${E.clubStrength(G, i).toFixed(1)}`).join(' '));
  console.log(E.squadOf(G, ME).map((p) => `${p.n} ${round(E.overall(p))}/${p.pt}`).join(', '));
}
const started = Date.now();
console.log('budgets', G.C.map((c) => c.bal).join(' '));

for (let year = 0; year < 10; year++) {
  const balanceBefore = G.C[G.me].bal;
  while (G.day < 34) E.advance(G);

  const s = E.standings(G);
  let goals = 0;
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  for (const [h, a] of Object.values(G.res)) {
    goals += h + a;
    if (h > a) homeWins++;
    else if (h < a) awayWins++;
    else draws++;
  }
  const players = Object.values(G.P);
  const topScorer = players.slice().sort((a, b) => b.g - a.g)[0];
  const ratings = players.filter((p) => p.c >= 0).map((p) => E.overall(p));
  const sizes = G.C.map((c) => c.sq.length);
  const balances = G.C.map((c) => c.bal);
  console.log(
    G.season,
    'g/m', (goals / 510).toFixed(2),
    'HDA', homeWins, draws, awayWins,
    'pts', s.tb[0].pts, s.tb[15].pts, s.tb[29].pts, E.CLUBS[s.tb[0].t][0],
    'top', topScorer.g,
    'avg', (ratings.reduce((a, b) => a + b) / ratings.length).toFixed(1),
    'max', Math.max(...ratings).toFixed(0),
    'sizes', Math.min(...sizes), Math.max(...sizes),
    'bal', balanceBefore.toFixed(1), '>', G.C[G.me].bal.toFixed(1),
    'all', Math.min(...balances).toFixed(1), Math.max(...balances).toFixed(1),
    'conf', G.conf, 'pos', s.pos[G.me], 'tgt', G.tgt,
    'n', players.length,
    'inj', players.filter((p) => p.inj && p.c >= 0).length,
    'avgE', (players.filter((p) => p.c >= 0).reduce((t, p) => t + p.e, 0) / players.length).toFixed(0),
  );

  while (G.day < 40) E.advance(G);
  for (const playoffRound of G.po!.r) for (const tie of playoffRound) if (tie.w == null) throw new Error('A playoff tie has no winner');
  // Keep the manager in the job so all ten seasons run.
  G.conf = 60;
  G.sacked = 0;
  E.newSeason(G);
}
console.log('ms/season', (Date.now() - started) / 10, 'save KB', JSON.stringify(G).length / 1024);

// Tactics: average points for one style or mentality against each of the three, same two clubs every time.
const T = E.createGame();
T.me = -1;
function trial(home: Partial<E.Side>, away: Partial<E.Side>, n = 5000): string {
  let points = 0;
  for (let i = 0; i < n; i++) {
    const m = E.createMatch(T, 13, 27);
    Object.assign(m.T[0], home);
    Object.assign(m.T[1], away);
    E.playMatch(T, m);
    points += m.sc[0] > m.sc[1] ? 3 : m.sc[0] == m.sc[1] ? 1 : 0;
  }
  return (points / n).toFixed(2);
}
for (const s of [0, 1, 2]) console.log(E.STYLES[s], [0, 1, 2].map((o) => trial({ st: s }, { st: o })));
for (const s of [0, 1, 2]) console.log(E.MENTALITIES[s], [0, 1, 2].map((o) => trial({ men: s }, { men: o })));

// Lineup picking: how many players the computer puts out of position across the league
// (a fit under 0.95; forwards in attacking or wide midfield don't count).
{
  const H = E.createGame(23);
  const slots = E.formationSlots(H.C[23].f);
  console.log(H.C[23].f, H.xi.map((id, k) => `${H.P[id!].n}:${E.ROLES[slots[k]]}`).join(', '));
  let outOfPosition = 0;
  H.C.forEach((c, i) =>
    E.autoLineup(H, i, c.f).forEach((id, k) => {
      if (E.positionFit(H.P[id!], E.formationSlots(c.f)[k]) < 0.95) outOfPosition++;
    }),
  );
  console.log('out of position league-wide', outOfPosition, 'of 330');
}
