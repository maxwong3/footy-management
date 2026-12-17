import * as E from '../src/engine';
const G = E.createGame(26);
const row = () => {
  const b = G.C.map((c) => c.bal).sort((a, b) => a - b);
  const net = G.C.map((c, i) => (c.rv ?? 0) - E.payroll(G, i)).sort((a, b) => a - b);
  return `bal min ${b[0].toFixed(1)} med ${b[15].toFixed(1)} max ${b[29].toFixed(1)} · rv-pay min ${net[0].toFixed(1)} med ${net[15].toFixed(1)} max ${net[29].toFixed(1)} · mine ${G.C[26].bal.toFixed(1)}`;
};
console.log('start', row());
for (let s = 0; s < 6; s++) {
  for (const p of E.squadOf(G, G.me)) if (p.ce == G.season) p.ce++;
  while (G.day < 40) E.advance(G);
  console.log(G.season, 'end ', row());
  E.newSeason(G);
}
