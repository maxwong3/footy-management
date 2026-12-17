const E=require('../engine.js');let G=E.create(27);{const P=Object.values(G.P);console.log(P.sort((a,b)=>E.ovr(b)-E.ovr(a)).slice(0,25).map(p=>p.n+' '+Math.round(E.ovr(p))).join(', '));console.log(E.CL.map((c,i)=>c[0]+' '+E.club(G,i).toFixed(1)).join(' '));console.log(E.sq(G,27).map(p=>p.n+' '+Math.round(E.ovr(p))+'/'+p.pt).join(', '))};let t=Date.now();
console.log('budgets',G.C.map(c=>c.bal).join(' '));
for(let y=0;y<10;y++){let g=0,hw=0,dr=0,aw=0,w0=G.C[G.me].bal;while(G.day<34)E.advance(G);const s=E.stand(G);Object.values(G.res).forEach(([a,b])=>{g+=a+b;a>b?hw++:a<b?aw++:dr++});
 const P=Object.values(G.P),top=P.slice().sort((a,b)=>b.g-a.g)[0],o=P.filter(p=>p.c>=0).map(p=>E.ovr(p));
 console.log(G.season,'g/m',(g/510).toFixed(2),'HDA',hw,dr,aw,'pts',s.tb[0].pts,s.tb[15].pts,s.tb[29].pts,E.CL[s.tb[0].t][0],'top',top.g,'avg',(o.reduce((a,b)=>a+b)/o.length).toFixed(1),'max',Math.max(...o).toFixed(0),'sizes',Math.min(...G.C.map(c=>c.sq.length)),Math.max(...G.C.map(c=>c.sq.length)),'bal',w0.toFixed(1),'>',G.C[G.me].bal.toFixed(1),'all',Math.min(...G.C.map(c=>c.bal)).toFixed(1),Math.max(...G.C.map(c=>c.bal)).toFixed(1),'conf',G.conf,'pos',s.pos[G.me],'tgt',G.tgt,'n',P.length,'inj',P.filter(p=>p.inj&&p.c>=0).length,'avgE',(P.filter(p=>p.c>=0).reduce((a,p)=>a+p.e,0)/P.length).toFixed(0));
 while(G.day<40)E.advance(G);for(const r of G.po.r)for(const x of r)if(x.w==null)throw'po';G.conf=60;G.sacked=0;E.newSeason(G)}
console.log('ms/season',(Date.now()-t)/10,'save KB',JSON.stringify(G).length/1024);
// tactics check: same club vs itself-like opponents
const W=E.create(27);W.me=-1;function trial(a,b,n=5000){const H=W;let x=0;for(let i=0;i<n;i++){const m=E.match(H,13,27);Object.assign(m.T[0],a);Object.assign(m.T[1],b);E.play(H,m);x+=m.sc[0]>m.sc[1]?3:m.sc[0]==m.sc[1]?1:0}return(x/n).toFixed(2)}
E.CL;for(const s of[0,1,2])console.log(E.STY[s],[0,1,2].map(o=>trial({st:s},{st:o})));

for(const s of[0,1,2])console.log(E.MEN[s],[0,1,2].map(o=>trial({men:s},{men:o})));{const H=E.create(23);console.log(H.C[23].f,H.xi.map((i,k)=>H.P[i].n+':'+E.POS[E.slots(H.C[23].f)[k]]).join(', '));let bad=0;H.C.forEach((c,i)=>E.auto(H,i,c.f).forEach((id,k)=>{if(H.P[id].p!=E.slots(c.f)[k])bad++}));console.log('out of position league-wide',bad,'of 330')}
