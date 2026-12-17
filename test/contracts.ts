import * as E from '../src/engine';
const G = E.createGame(26);
for (let s = 0; s < 5; s++) {
  while (G.day < 40) E.advance(G);
  const fa = Object.values(G.P).filter((p) => p.c < 0).length;
  const sizes = G.C.map((c) => c.sq.length);
  const str = G.C.map((_, i) => E.clubStrength(G, i));
  const pay = G.C.map((_, i) => E.capSheet(G, i).total);
  E.newSeason(G);
  console.log(G.season, 'over:', E.clubsOverBudget(G).join(',') || 'none', 'FA', fa, 'squad', Math.min(...sizes) + '-' + Math.max(...sizes), 'str', (str.reduce((a, b) => a + b) / 30).toFixed(1), 'charge avg', (pay.reduce((a, b) => a + b) / 30).toFixed(1), 'academy', G.ya!.length, 'mine', G.C[26].sq.length);
}
console.log(G.inbox.filter((n) => /Contract|Option|Academy|Reserves/.test(n.t)).slice(-6).map((n) => n.t + ': ' + n.b).join('\n'));
