/* Touchline engine: world, match simulation, transfers, season cycle. No page code in here. */
(function(root){
const SCH="@@";
// real players: "name|age in July 2027 (blank = estimated)|2026 guaranteed pay in $000s", by club, then GK / DF / MF / FW
const DATA="##";
// points added for 2026 seasons that pay alone undersells
const BON={'Lionel Messi':5,'Guilherme':8,'Antoine Griezmann':2,'Petar Musa':8,'Anders Dreyer':8,'Denis Bouanga':6,'Luis Suárez':13,'Kristoffer Velde':6,'Allan Saint-Maximin':1,'Sam Surridge':6,'André Luiz':4,'Gonzalo Tapia':7,'Brian White':9,'Nicolás Fernández':4,'Tai Baribo':5,'Marco Reus':6,'Hugo Lloris':4,'Cavan Sullivan':4,'Simon Becher':4,'Brian Schwake':10,'Stefan Frei':3,'Julian Hall':2,'Diego Luna':6,'Hany Mukhtar':3,'Carles Gil':2,'Josef Martínez':2,'Alexis Sánchez':-2,'Robert Lewandowski':-1,'Matt Freese':3,'Roman Celentano':3,'Max Arfsten':0};
// abbr, name, short, primary, secondary, 2026 goal difference (sets starting strength)
const CL=[['MTL','CF Montréal','Montréal','#111a5c','#9fb0c4',-32],['NE','New England Revolution','New England','#0a2240','#ce0e2d',8],['NYC','New York City FC','New York City','#6cace4','#f15524',4],['PHI','Philadelphia Union','Philadelphia','#071b2c','#b18500',14],['RBNY','Red Bull New York','Red Bull NY','#ffffff','#ed1e36',-14],['TOR','Toronto FC','Toronto','#b81137','#455560',-15],
['ATL','Atlanta United','Atlanta','#80000a','#a19060',-17],['CLT','Charlotte FC','Charlotte','#1a85c8','#000000',15],['DC','D.C. United','D.C. United','#000000','#ef3e42',-22],['MIA','Inter Miami CF','Inter Miami','#f7b5cd','#231f20',21],['NSH','Nashville SC','Nashville','#ece83a','#1f1646',46],['ORL','Orlando City SC','Orlando','#633492','#fde192',-15],
['CHI','Chicago Fire FC','Chicago','#141b4d','#e4002b',10],['CIN','FC Cincinnati','Cincinnati','#f05323','#263b80',-8],['CLB','Columbus Crew','Columbus','#fedd00','#000000',7],['SKC','Sporting Kansas City','Kansas City','#91b0d5','#002f65',-41],['MIN','Minnesota United FC','Minnesota','#231f20','#8cd2f4',-2],['STL','St. Louis CITY SC','St. Louis','#d22630','#001544',11],
['ATX','Austin FC','Austin','#00b140','#000000',-23],['DAL','FC Dallas','Dallas','#e81f3e','#2a4076',11],['HOU','Houston Dynamo FC','Houston','#ff6b00','#101820',0],['LAFC','LAFC','LAFC','#000000','#c39e6d',12],['LA','LA Galaxy','LA Galaxy','#00245d','#ffd200',-7],['SD','San Diego FC','San Diego','#697a7c','#f89e1a',-6],
['COL','Colorado Rapids','Colorado','#862633','#8bb8e8',-3],['POR','Portland Timbers','Portland','#004812','#ebe72b',1],['RSL','Real Salt Lake','Salt Lake','#b30838','#f1aa00',1],['SEA','Seattle Sounders FC','Seattle','#5d9741','#005595',-2],['SJ','San Jose Earthquakes','San Jose','#0067b1','#000000',6],['VAN','Vancouver Whitecaps FC','Vancouver','#ffffff','#00245e',40]];
const DIV=['Northeast','Southeast','Central','Southwest','Northwest'],POS=['GK','DF','MF','FW'],dv=c=>c/6|0;
const FN='Aaron Adrian Alejandro Amir Andre Anton Ben Bruno Caleb Carlos Cedric Cole Damian Daniel Darius Dario Diego Dylan Eli Emeka Emil Enzo Erik Ethan Felix Filip Gabriel Gideon Hugo Ibrahim Isaac Ivan Jalen Jamal Javier Jonas Jordan Josef Julian Kai Karim Kofi Kwame Lars Leon Liam Luca Lucas Luis Malik Marco Marcus Mateo Matias Max Miles Milan Nico Noah Oliver Omar Oscar Owen Pablo Pavel Rafael Reggie Rico Ruben Samir Santiago Sebastian Simon Soren Tariq Theo Thiago Tomas Tyler Victor Will Yusuf Zach'.split(' ');
const LN='Abara Acheson Adeyi Alcaraz Almonte Amsel Arroyo Asante Baptista Barlow Bassey Beckett Belmar Bergqvist Blanchard Boateng Brennan Cabral Calloway Campos Carver Castellan Chaudry Cordero Corrigan Dacosta Dahl Delacroix Demir Dorsey Duarte Eklund Espino Fairbanks Falk Ferrante Fofana Galindo Garrity Gaspard Greaves Haddad Halloran Hartmann Holloway Ibarra Idowu Iversen Jankovic Jarrett Kessler Kimura Kowal Lacroix Lindqvist Lockhart Madera Maldini-Ray Marchetti Mbaye Mcallen Medrano Mensah Montoya Moreau Nakata Navarro Nkemdi Novak Obando Oduya Okafor Olander Osei Paquette Pellerin Pereda Petrov Quansah Quintero Radic Ramsey Reyes-Cole Ridley Rivas Rosario Sandoval Santoro Schaefer Sheridan Sorensen Tavares Thibault Toure Tremblay Ugarte Valdez Vance Varela Vidmar Wexler Whitlock Yamada Yeboah Zamora Zielin'.replace('Maldini-Ray','Malone').replace('Reyes-Cole','Renner').split(' ');
const W=[[0,.1,0,.05,.85],[0,.2,.6,.2,0],[.25,.5,.25,0,0],[.6,.15,0,.25,0]];
const FORM={'4-4-2':[4,4,2],'4-3-3':[4,3,3],'4-5-1':[4,5,1],'3-5-2':[3,5,2],'3-4-3':[3,4,3],'5-3-2':[5,3,2]},FK=Object.keys(FORM);
const STY=['Possession','Counter','High press'],MEN=['Defensive','Balanced','Attacking'],TRN=['Finishing','Passing','Defending','Pace','Recovery'];
const DATES='7-17 7-24 7-31 8-7 8-11 8-14 8-21 8-28 9-4 9-11 9-18 9-22 10-9 10-16 10-20 10-23 10-30 11-6 11-10 11-20 11-27 12-4 2-12 2-19 2-26 3-4 3-8 3-11 3-18 4-1 4-8 4-15 4-22 4-29 5-6 5-10 5-13 5-17 5-21 5-27'.split(' ').map(s=>{const[m,d]=s.split('-');return new Date(m>6?2027:2028,m-1,d,12)});
const STEP=['First round, leg 1','First round, leg 2','Quarterfinal, leg 1','Quarterfinal, leg 2','Semifinal','MLS Cup'];
const R=Math.random,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=a=>a[R()*a.length|0],gs=()=>(R()+R()+R()+R()-2)*1.7;
const slots=f=>[0,...FORM[f].flatMap((n,i)=>Array(n).fill(i+1))];
const ovr=(p,pos=p.p)=>{let s=0;for(let i=0;i<5;i++)s+=W[pos][i]*p.s[i];return s};
const fit=(p,pos)=>p.p==pos?1:p.p==0||pos==0?.5:Math.abs(p.p-pos)==1?.93:.86;
const rate=(p,pos)=>ovr(p,pos)*fit(p,pos);
const value=p=>{const o=ovr(p),a=p.a,f=a<21?1.35:a<24?1.25:a<28?1.1:a<31?.95:a<33?.75:a<36?.55:.4,up=a<24?1+Math.max(0,p.pt-o)*.03:1;return Math.max(.05,Math.round(.42*Math.exp((o-56)*.125)*f*up*20)/20)};
const wage=p=>.06+.045*Math.exp((ovr(p)-56)*.09);
const date=(G,d)=>{const x=new Date(DATES[cl(d,0,39)]);x.setDate(x.getDate()+364*(G.season-2027));return x};
function mk(G,pos,o,age){const s=[0,0,0,0,0];for(let i=0;i<5;i++)s[i]=i==4?(pos==0?o+gs()*3:ri(5,15)):pos==0?ri(20,45):o-4+gs()*7+(W[pos][i]>=.5?6:W[pos][i]<.1?-20:0);
 const p={id:G.n++,n:pick(FN)+' '+pick(LN),p:pos,a:age,s:s.map(x=>cl(Math.round(x),5,97)),pt:0,e:100,g:0,as:0,ap:0,yc:0,inj:0,sus:0,c:-1,r:0};p.pt=Math.round(cl(ovr(p)+(age<24?R()*R()*(27-age)*3.4:0),0,94));G.P[p.id]=p;return p}
const NEED=[3,7,7,5];
function join(G,p,c){if(p.c>=0){const q=G.C[p.c].sq;q.splice(q.indexOf(p.id),1)}p.c=c;p.sale=0;if(c>=0)G.C[c].sq.push(p.id)}
const sq=(G,c)=>G.C[c].sq.map(i=>G.P[i]);
const ok=p=>!p.inj&&!p.sus;
function auto(G,c,f){const pool=sq(G,c).filter(ok),sl=slots(f),out=[];const key=(p,s)=>rate(p,s)*(.72+.28*p.e/100);
 const L=[];pool.forEach(p=>sl.forEach((s,i)=>{if((s==0)==(p.p==0))L.push([key(p,s),p.id,i])}));L.sort((a,b)=>b[0]-a[0]);const u=new Set();for(const[,id,i]of L)if(!u.has(id)&&out[i]==null){out[i]=id;u.add(id)}
 for(let i=0;i<11;i++)if(out[i]==null){const p=pool.filter(p=>!u.has(p.id)).sort((a,b)=>key(b,sl[i])-key(a,sl[i]))[0];if(p){out[i]=p.id;u.add(p.id)}else out[i]=null}
 return out}
const club=(G,c)=>{const x=auto(G,c,G.C[c].f).map(i=>G.P[i]).filter(Boolean),s=slots(G.C[c].f);return x.reduce((t,p,i)=>t+rate(p,s[i]),0)/11};
function bestF(G,c){let b='4-4-2',v=0;for(const f of FK){const s=slots(f),t=auto(G,c,f).reduce((a,i,k)=>a+(G.P[i]?rate(G.P[i],s[k]):0),0)+R()*8;if(t>v){v=t;b=f}}return b}
function real(G,i,c){const A=DATA[c[0]].map((row,pos)=>row.split(';').map(x=>{const[n,a,k]=x.split('|');const age=+a||(k<140?21:k<350?24:26);return{n,a:age,ea:a?0:1,pos,o:27.2+12.77*Math.log10(+k)+[5,1.5,0,-.5][pos]+(BON[n]||0)+gs()*.8}}));
 const av=A.reduce((t,g,p)=>t+g.map(x=>x.o).sort((x,y)=>y-x).slice(0,[1,4,3,3][p]).reduce((x,y)=>x+y,0),0)/11,sh=cl((65.5+c[5]*.14-av)*.7,-5,6);
 A.flat().forEach(x=>{const p=mk(G,x.pos,60,x.a),top=x.o>74?.35:1,o=cl(x.o+sh*top,46,91);for(let n=0;n<4;n++){const d=o-ovr(p);p.s=p.s.map((v,j)=>x.pos==0?(j==4||j==1?cl(Math.round(v+d),5,97):v):j==4?v:cl(Math.round(v+d),5,97))}
  p.n=x.n;p.real=1;if(x.ea)p.ea=1;p.pt=Math.round(cl(Math.max(ovr(p),ovr(p)+(x.a<26?(26-x.a)*(.7+R()*1.1):0)),0,94));if(x.n=='Cavan Sullivan')p.pt=89;if(x.n=='Julian Hall')p.pt=83;join(G,p,i)})}
function create(me){const G={v:1,season:2027,day:0,me:me??-1,n:1,P:{},C:[],res:{},inbox:[],conf:60,hist:[],off:[],tr:4,xi:[],po:null,tgt:16,last:null,id:Date.now()};
 CL.forEach((c,i)=>{const b=63.5+c[5]*.11;G.C.push({sq:[],bal:Math.round((4+Math.max(0,b-58)*.75+R()*2)*10)/10,f:'4-4-2',st:ri(0,2),m:1});real(G,i,c);G.C[i].f=bestF(G,i)});
 for(let i=0;i<0;i++)mk(G,[0,1,1,2,2,2,3,3][i%8],57+gs()*4,ri(19,34));
 if(me>=0)take(G,me);return G}
function take(G,c){G.me=c;G.conf=60;G.off=[];G.xi=auto(G,c,G.C[c].f);target(G);note(G,`Welcome to ${CL[c][1]}`,`The board’s target: ${tgtText(G.tgt)}. You have $${G.C[c].bal.toFixed(1)}M to spend.`)}
function target(G){const r=G.C.map((_,i)=>[i,club(G,i)]).sort((a,b)=>b[1]-a[1]).findIndex(x=>x[0]==G.me)+1;G.tgt=r<=4?4:r<=9?8:r<=20?16:24}
const tgtText=t=>t==16?'make the playoffs':t==24?'finish 24th or better':`finish in the top ${t}`;
function note(G,t,b,x){G.inbox.unshift({t,b,d:G.day,s:G.season,...x});if(G.inbox.length>40)G.inbox.pop()}
function fixtures(G,d){const o=[],fl=(G.season-2027)%2;for(let i=d*15;i<d*15+15;i++){let h=parseInt(SCH[i*2],36),a=parseInt(SCH[i*2+1],36);if(fl)[h,a]=[a,h];o.push({i,d,h,a,v:dv(h)==dv(a),r:G.res[i]})}return o}
function table(G,div){const t=CL.map((_,i)=>({t:i,p:0,w:0,d:0,l:0,f:0,a:0,pts:0,fm:''}));for(let d=0;d<Math.min(G.day,34);d++)for(const m of fixtures(G,d)){if(!m.r||div&&!m.v)continue;const[x,y]=m.r,h=t[m.h],a=t[m.a];h.p++;a.p++;h.f+=x;h.a+=y;a.f+=y;a.a+=x;const z=(T,k)=>{T[k]++;T.pts+=k=='w'?3:k=='d'?1:0;T.fm+=k};if(x>y){z(h,'w');z(a,'l')}else if(x<y){z(a,'w');z(h,'l')}else{z(h,'d');z(a,'d')}}
 return t}
const cmp=(a,b)=>b.pts-a.pts||b.w-a.w||(b.f-b.a)-(a.f-a.a)||b.f-a.f||a.t-b.t;
function stand(G){const tb=table(G).sort(cmp),pos=[];tb.forEach((r,i)=>pos[r.t]=i+1);const z=table(G,1),divs=DIV.map((_,d)=>z.slice(d*6,d*6+6).sort((a,b)=>cmp(a,b)||pos[a.t]-pos[b.t]));const q=new Set(divs.map(d=>d[0].t)),win=new Set(q);for(const r of tb){if(q.size>15)break;q.add(r.t)}return{tb,pos,divs,win,q,seeds:tb.filter(r=>q.has(r.t)).map(r=>r.t)}}
// ---------- match ----------
const ST0=()=>({sh:0,on:0,ps:0,yc:0});
function side(G,c,opt={}){const C=G.C[c],f=C.f;const xi=opt.xi||auto(G,c,f);return{c,f,xi:[...xi],off:[],men:C.m,st:C.st,subs:5,x:ST0(),sl:slots(f),pl:[...xi]}}
function fixXI(G){const C=G.C[G.me],sl=slots(C.f);let xi=G.xi.map(i=>G.P[i]&&G.P[i].c==G.me&&ok(G.P[i])?i:null);const pool=()=>sq(G,G.me).filter(p=>ok(p)&&!xi.includes(p.id));for(let k=0;k<11;k++)if(!xi[k]){const b=pool().sort((a,b)=>rate(b,sl[k])-rate(a,sl[k]))[0];xi[k]=b?b.id:null}G.xi=xi;return xi}
function match(G,h,a,o={}){const m={h,a,min:0,sc:[0,0],ko:!!o.ko,agg:o.agg||null,ev:[],ball:50,done:false,pen:null,win:null,T:[side(G,h,{xi:h==G.me?fixXI(G):0}),side(G,a,{xi:a==G.me?fixXI(G):0})],en:{},gl:{},rt:{},neu:0};m.T.forEach(t=>t.xi.forEach(i=>{if(i){m.en[i]=G.P[i].e;m.rt[i]=6+R()*.6}}));return m}
function power(G,m,k){const t=m.T[k],o=m.T[1-k];let a=0,d=0,c=0,g=20;t.xi.forEach((id,i)=>{if(!id)return;const p=G.P[id],z=t.sl[i],q=fit(p,z)*(.74+.26*m.en[id]/100),s=p.s;
  if(z==0){g=s[4]*q;return}
  const A=(s[0]*.6+s[3]*.25+s[1]*.15)*q,D=(s[2]*.75+s[3]*.25)*q,M=(s[1]*.65+s[2]*.35)*q;
  a+=A*[0,.1,.42,1][z];d+=D*[0,1,.42,.08][z];c+=M*[0,.2,1,.22][z]});
 a/=4.08;d/=5.84;c/=5.24;
 const men=t.men;a*=[.86,1,1.15][men];d*=[1.13,1,.87][men];
 if(t.st==0)c*=1.06;if(t.st==1)c*=.95;if(t.st==2){c*=1.02;d*=1.02}
 if((t.st==1&&o.st==2)||(t.st==2&&o.st==0)||(t.st==0&&o.st==1))a*=1.07;
 if(k==0&&!m.neu){a*=1.05;d*=1.02;c*=1.03}return{a,d,c,g}}
const wpick=(L,w)=>{let s=0;const v=L.map(x=>{const y=Math.max(.01,w(x));s+=y;return y});let r=R()*s;for(let i=0;i<L.length;i++)if((r-=v[i])<0)return L[i];return L[L.length-1]};
function sub(G,m,k,out,inn,why){const t=m.T[k],i=t.xi.indexOf(out);if(i<0||t.subs<1||t.pl.includes(inn)||!inn||!ok(G.P[inn])||G.P[inn].c!=t.c)return false;t.xi[i]=inn;t.pl.push(inn);t.subs--;m.en[inn]=G.P[inn].e;m.rt[inn]=6+R()*.4;m.ev.push({m:m.min,k:'sub',t:k,p:inn,q:out,why});m.pw=null;return true}
const bench=(G,m,k)=>sq(G,m.T[k].c).filter(p=>ok(p)&&!m.T[k].pl.includes(p.id));
function swapBest(G,m,k,out,why){const t=m.T[k],z=t.sl[t.xi.indexOf(out)],b=bench(G,m,k).sort((a,b)=>rate(b,z)-rate(a,z))[0];return b?sub(G,m,k,out,b.id,why):false}
function ai(G,m,k){const t=m.T[k],x=m.sc[k]-m.sc[1-k]+(m.agg?m.agg[k]-m.agg[1-k]:0);if(m.min>=60)t.men=x<0?2:x>0&&m.min>75?0:1;
 if([58,66,74,82].includes(m.min)&&t.subs){const w=t.xi.filter((i,j)=>i&&t.sl[j]).sort((a,b)=>m.en[a]-m.en[b])[0];if(w&&m.en[w]<78)swapBest(G,m,k,w)}m.pw=null}
// plays one minute
function tick(G,m){if(m.done)return;m.min++;const M=m.min;if(!m.pw||M%5==0)m.pw=[power(G,m,0),power(G,m,1)];
 for(const k of[0,1])if(m.T[k].c!=G.me&&M>=55&&M%4!=1)ai(G,m,k);if(!m.pw)m.pw=[power(G,m,0),power(G,m,1)];
 const[p,q]=m.pw,c0=p.c**3/(p.c**3+q.c**3);m.T[0].x.ps+=c0;m.T[1].x.ps+=1-c0;
 m.ball=cl(m.ball+(R()-.5)*44+(c0-.5)*30+(50-m.ball)*.35,12,88);
 for(const k of[0,1]){const me=k?q:p,op=k?p:q,t=m.T[k],o=m.T[1-k],ps=k?1-c0:c0;
  if(R()<.142*2*(.45+.45*ps)*.74*(me.a/op.d)**1.35){const on=t.xi.filter(Boolean),z=i=>t.sl[t.xi.indexOf(i)],s=wpick(on,i=>[0,.3,1,2][z(i)]*(G.P[i].s[0]/60)**2),sp=G.P[s];
   const as=R()<.72?wpick(on.filter(i=>i!=s),i=>[.03,.5,1.4,.9][z(i)]*(G.P[i].s[1]/60)**2):null;t.x.sh++;m.ball=k?10:90;
   const gk=o.xi[0],pg=.094*(sp.s[0]/64)**1.1*(64/Math.max(op.g,25))**1.2*(z(s)==3?1.1:.92);
   if(R()<pg){t.x.on++;m.sc[k]++;m.gl[s]=(m.gl[s]||0)+1;m.rt[s]+=1.1;if(as)m.rt[as]+=.6;o.xi.forEach((i,j)=>{if(i&&o.sl[j]<2)m.rt[i]-=.3});m.ev.push({m:M,k:'goal',t:k,p:s,q:as,s:[...m.sc]})}
   else if(R()<.4){t.x.on++;if(gk)m.rt[gk]+=.17;m.ev.push({m:M,k:'save',t:k,p:s,q:gk})}else m.ev.push({m:M,k:R()<.12?'post':'miss',t:k,p:s,q:as})}
  // cards and injuries
  if(R()<.02){const i=wpick(t.xi.filter((x,j)=>x&&t.sl[j]),i=>110-G.P[i].s[2]),b=m.yl||(m.yl={});t.x.yc++;if(b[i]||R()<.02){m.ev.push({m:M,k:'red',t:k,p:i});t.xi[t.xi.indexOf(i)]=null;(m.rd||(m.rd={}))[i]=1;m.rt[i]-=1.5;m.pw=null}else{b[i]=1;m.ev.push({m:M,k:'yc',t:k,p:i})}}
  if(R()<.0016){const i=wpick(t.xi.filter(Boolean),i=>130-m.en[i]);(m.ij||(m.ij={}))[i]=ri(1,7);m.ev.push({m:M,k:'inj',t:k,p:i});if(!swapBest(G,m,k,i,'inj'))t.xi[t.xi.indexOf(i)]=null;m.pw=null}
  const dr=.27*(t.st==2?1.28:1)*(t.men==2?1.08:1);t.xi.forEach((i,j)=>{if(i)m.en[i]=Math.max(20,m.en[i]-dr*(t.sl[j]?1:.3)*(G.P[i].a>31?1.15:1))})}
 if(M==45)m.ev.push({m:M,k:'ht'});
 const lv=()=>{const x=m.sc[0]+(m.agg?m.agg[0]:0),y=m.sc[1]+(m.agg?m.agg[1]:0);return x-y};
 if(M==90){if(m.ko&&lv()==0)m.ev.push({m:M,k:'et'});else end(m,lv())}
 if(M==120){if(lv()==0){const s=[0,0],kk=[0,0];const sh=k=>{const t=m.T[k],g=m.T[1-k].xi[0],L=t.xi.filter((i,j)=>i&&t.sl[j]).sort((a,b)=>G.P[b].s[0]-G.P[a].s[0]),p=L[kk[k]++%L.length],go=R()<cl(.76+(G.P[p].s[0]-(g?G.P[g].s[4]:30))*.004,.5,.93);if(go)s[k]++;m.ev.push({m:M,k:go?'pg':'pm',t:k,p,s:[...s]})};
   for(let n=0;n<5;n++)for(const k of[0,1]){if(s[0]>s[1]+5-kk[1]||s[1]>s[0]+5-kk[0])break;sh(k)}while(s[0]==s[1]){sh(0);sh(1)}m.pen=s;end(m,s[0]-s[1])}else end(m,lv())}}
function end(m,x){m.done=true;m.win=x>0?m.h:x<0?m.a:null;m.ev.push({m:m.min,k:'ft',s:[...m.sc]})}
function play(G,m){while(!m.done)tick(G,m);return m}
function settle(G,m){for(const k of[0,1]){const t=m.T[k],x=m.sc[k]-m.sc[1-k];t.pl.forEach(i=>{const p=G.P[i];if(!p)return;p.ap++;p.e=Math.round(m.en[i]);p.g+=m.gl[i]||0;m.rt[i]=cl(m.rt[i]+(x>0?.5:x<0?-.3:0)+(m.sc[1-k]==0&&p.p<2?.6:0),3,10);p.r+=m.rt[i];if(m.yl&&m.yl[i]&&++p.yc%5==0)p.sus=1;if(m.rd&&m.rd[i])p.sus=1;if(m.ij&&m.ij[i])p.inj=m.ij[i]})}
 m.ev.forEach(e=>{if(e.k=='goal'&&e.q&&G.P[e.q])G.P[e.q].as++})}
// ---------- playoffs ----------
const BR=[[1,16],[8,9],[5,12],[4,13],[2,15],[7,10],[6,11],[3,14]];
function seed(G){const s=stand(G).seeds;G.po={s,r:[BR.map(([a,b])=>({hi:s[a-1],lo:s[b-1],l:[]}))]}}
const rd=d=>[0,0,1,1,2,3][d-34];
function poFix(G,d){if(d>39||!G.po)return[];const r=G.po.r[rd(d)];if(!r)return[];const two=d<38,leg2=d==35||d==37;return r.map((x,i)=>({tie:x,i,h:two&&!leg2?x.lo:x.hi,a:two&&!leg2?x.hi:x.lo,ko:!two||leg2,agg:leg2?[x.l[0][1],x.l[0][0]]:null}))}
const today=G=>G.day<34?fixtures(G,G.day):poFix(G,G.day);
const mine=G=>today(G).find(m=>m.h==G.me||m.a==G.me);
const start=(G,f)=>match(G,f.h,f.a,{ko:f.ko,agg:f.agg});
function poDone(G,f,m){f.tie.l.push([...m.sc]);if(f.ko){f.tie.w=m.win;f.tie.pen=m.pen;f.tie.et=m.min>90}}
// ---------- transfers ----------
const win=G=>G.day<=9||G.day>=22&&G.day<=26;
const winText=G=>G.day<=9?'Summer window open until matchday 10':G.day<22?'Window closed until the winter break':G.day<=26?'Winter window open until matchday 27':'Window closed until next season';
function ask(G,p){if(p.c<0)return Math.max(.05,Math.round(value(p)*.25*20)/20);const top=sq(G,p.c).sort((a,b)=>ovr(b)-ovr(a)).indexOf(p)<3;return Math.round(value(p)*(p.sale?.95:top?(ovr(p)>74?2:1.5):1.18)*(1+(p.up||0))*20)/20}
function bid(G,id,r){const p=G.P[id],C=G.C[G.me],a=ask(G,p),fee=Math.round(a*r*20)/20;if(p.c<0)r=1;if(p.c>=0&&!win(G))return{no:'The transfer window is closed.'};if(C.sq.length>=30)return{no:'Your squad is full at 30 players.'};if(fee>C.bal)return{no:'You can’t afford that.'};if(p.no>G.day)return{no:`They won’t talk again until matchday ${p.no+1}.`};
 if(R()<(r>=1?1:r>=.9?.5:.2)){const from=p.c;if(from>=0){G.C[from].bal+=fee;cover(G,from,p)}C.bal-=fee;join(G,p,G.me);note(G,`${p.n} signs`,`${POS[p.p]}, rated ${Math.round(ovr(p))}, ${from<0?'on a free transfer':'from '+CL[from][2]} for $${fee.toFixed(2)}M.`);return{yes:1,fee}}
 p.no=G.day+2;p.up=(p.up||0)+.05;return{no:`${CL[p.c][2]} turned it down and raised their price.`}}
function cover(G,c,p){if(sq(G,c).filter(x=>x.p==p.p&&x!=p).length<NEED[p.p]-1)join(G,mk(G,p.p,ovr(p)-6+gs()*2,ri(18,24)),c)}
function sell(G,i){const o=G.off[i],p=G.P[o.id];if(G.C[G.me].sq.length<=16)return false;G.off=G.off.filter(x=>x.id!=o.id);G.C[G.me].bal+=o.fee;G.C[o.c].bal-=o.fee;join(G,p,o.c);trim(G,o.c);G.xi=G.xi.map(x=>x==p.id?null:x);fixXI(G);note(G,`${p.n} sold`,`${CL[o.c][2]} paid $${o.fee.toFixed(2)}M.`);return true}
function release(G,id){if(G.C[G.me].sq.length<=16)return false;join(G,G.P[id],-1);G.off=G.off.filter(o=>o.id!=id);fixXI(G);return true}
function trim(G,c){while(G.C[c].sq.length>28){const L=sq(G,c).filter(p=>sq(G,c).filter(x=>x.p==p.p).length>NEED[p.p]);join(G,(L.length?L:sq(G,c)).sort((a,b)=>ovr(a)-ovr(b))[0],-1)}}
function market(G){if(!win(G)){G.off=[];return}G.off=G.off.filter(o=>o.x>G.day&&G.P[o.id]&&G.P[o.id].c==G.me);
 for(const p of sq(G,G.me)){if(G.off.some(o=>o.id==p.id)||R()>(p.sale?.6:ovr(p)>64?.02:.008))continue;const v=value(p),fee=Math.round(v*(p.sale?.75+R()*.4:1.1+R()*.5)*20)/20,b=G.C.map((c,i)=>i).filter(i=>i!=G.me&&G.C[i].bal>=fee&&sq(G,i).filter(x=>x.p==p.p&&ovr(x)>ovr(p)).length<[1,4,4,2][p.p]);if(b.length){const c=pick(b);G.off.push({id:p.id,c,fee,x:G.day+3});note(G,`Offer for ${p.n}`,`${CL[c][2]} offer $${fee.toFixed(2)}M. You have three matchdays to answer.`,{go:'transfers'})}}
 for(let n=0;n<2;n++){const c=ri(0,29);if(c==G.me)continue;const L=sq(G,c),pos=ri(0,3),ref=L.filter(p=>p.p==pos).sort((a,b)=>ovr(b)-ovr(a))[[0,3,3,1][pos]];if(!ref)continue;const t=Object.values(G.P).filter(p=>p.p==pos&&p.c!=c&&p.c!=G.me&&ovr(p)>ovr(ref)+2&&ask(G,p)<=G.C[c].bal);if(!t.length)continue;const p=pick(t),fee=ask(G,p),f=p.c;if(f>=0){G.C[f].bal+=fee;cover(G,f,p)}G.C[c].bal-=fee;join(G,p,c);trim(G,c);if(fee>2.5)note(G,`${CL[c][2]} sign ${p.n}`,`${POS[p.p]}, rated ${Math.round(ovr(p))}, ${f<0?'a free agent':'from '+CL[f][2]} for $${fee.toFixed(1)}M.`)}}
// ---------- calendar ----------
function advance(G,my){const d=G.day,fx=today(G),reg=d<34;let mm=null;
 if(reg)for(const p of Object.values(G.P)){if(p.sus&&!p._s)p._s=1}
 const sus=Object.values(G.P).filter(p=>p.sus);
 for(const f of fx){const m=my&&(f.h==G.me||f.a==G.me)?my:play(G,start(G,f));if(f.h==G.me||f.a==G.me)mm=m;sus.forEach(p=>{if(p.c==f.h||p.c==f.a)p.srv=1});settle(G,m);if(reg)G.res[f.i]=[...m.sc];else poDone(G,f,m);G.C[f.h].bal+=.2+club0(G,f.h)}
 sus.forEach(p=>{if(p.srv){p.sus=Math.max(0,p.sus-1);delete p.srv}});
 if(mm)after(G,mm,reg);
 G.day++;
 const days=d<39?Math.round((DATES[d+1]-DATES[d])/864e5):30;
 for(const p of Object.values(G.P)){p.e=Math.min(100,Math.round(p.e+days*(p.c==G.me&&G.tr==4?7.6:6.4)));if(p.inj)p.inj=days>30?0:p.inj-1;
  if(p.c==G.me&&G.tr<4&&p.a<30&&R()<(p.a<22?.07:p.a<26?.04:.018)&&p.s[G.tr]<97&&ovr(p)<p.pt+1&&(p.p||G.tr==1)){p.s[G.tr]++;if(R()<.35)note(G,`${p.n} is improving`,`${TRN[G.tr]} training is paying off.`)}}
 if(reg)G.C.forEach((c,i)=>{c.bal-=sq(G,i).reduce((t,p)=>t+wage(p),0)/34});
 if(d<33)market(G);else G.off=[];
 if(G.day==34){seed(G);const s=stand(G),p=s.pos[G.me];note(G,s.q.has(G.me)?'You’re in the playoffs':'You missed the playoffs',`You finished ${p} of 30. The target was to ${tgtText(G.tgt)}.`);G.conf=cl(G.conf+(p<=G.tgt?15:-12-Math.min(12,(p-G.tgt)*1.5)),0,100);const pr=(31-p)*.12;G.C.forEach((c,i)=>c.bal+=(31-s.pos[i])*.12);G.fin={p,pts:s.tb[p-1].pts}}
 if([36,38,39].includes(G.day)){G.po.r.push([]);const L=G.po.r.at(-2),s=G.po.s;for(let i=0;i<L.length;i+=2){const[a,b]=[L[i].w,L[i+1].w].sort((x,y)=>s.indexOf(x)-s.indexOf(y));G.po.r.at(-1).push({hi:a,lo:b,l:[]})}}
 if(G.day==40){const c=G.po.r[3][0].w;G.hist.push({s:G.season,c:G.me,p:G.fin?.p,pts:G.fin?.pts,ch:c});G.C[c].bal+=3;note(G,`${CL[c][1]} win MLS Cup`,c==G.me?'Your name goes on the trophy.':'The season is over.');if(c==G.me)G.conf=100}
 if(G.conf<=0)G.sacked=1;return mm}
const club0=(G,c)=>.03*Math.max(0,club0.s?.[c]??(club0.s=CL.map(x=>(x[5]+45)/20))[c]);
function after(G,m,reg){const k=m.h==G.me?0:1,o=k?m.h:m.a,x=m.sc[k]-m.sc[1-k],df=cl((club(G,o)-club(G,G.me))*.55+(k?1:-1),-4,4);G.conf=cl(Math.round(G.conf+(60-G.conf)*.04+(x>0?4:x<0?-4.5:0)+df*.7),0,100);
 const best=m.T[k].pl.slice().sort((a,b)=>m.rt[b]-m.rt[a])[0];note(G,`${x>0?'Win':x<0?'Defeat':'Draw'} ${k?'at':'against'} ${CL[o][2]}, ${m.sc[k]}–${m.sc[1-k]}`,`${G.P[best].n} was your best player with ${m.rt[best].toFixed(1)}.`);
 m.ij&&Object.keys(m.ij).forEach(i=>{if(G.P[i]?.c==G.me)note(G,`${G.P[i].n} injured`,`Out for about ${m.ij[i]} matchday${m.ij[i]>1?'s':''}.`)})}
function newSeason(G){G.season++;G.day=0;G.res={};G.po=null;G.fin=null;G.off=[];const gone=[];
 for(const p of Object.values(G.P)){const o=ovr(p);p.a++;p.g=p.as=p.ap=p.yc=p.r=p.inj=p.sus=0;p.e=100;p.no=0;p.up=0;p.sale=0;let g=p.a<=23?Math.min(p.pt-o,R()*5.2):p.a<=27?Math.min(Math.max(0,p.pt-o),R()*2):p.a<=30?R()*1.6-1:p.a<=32?-R()*2.6:-1-R()*3.4;for(let i=0;i<5;i++)if(p.p==0?i==4||i==1:i<4)p.s[i]=cl(Math.round(p.s[i]+g+(R()-.5)*1.4-(i==3&&p.a>29?.8:0)),5,97);
  if(p.a>=34&&R()<(p.a-32)*.24||p.a>38||p.c<0&&(R()<.4||ovr(p)<48)){if(p.c==G.me)gone.push(p.n);if(p.c>=0)join(G,p,-1);delete G.P[p.id]}}
 G.C.forEach((c,i)=>{const b=sq(G,i).reduce((t,p)=>t+ovr(p),0)/Math.max(1,c.sq.length);const add=(pos,o)=>{const p=mk(G,pos,o+gs()*3,ri(17,20));p.pt=Math.round(cl(Math.max(p.pt,ovr(p)+4+R()*17),0,94));join(G,p,i);return p};
  if(i==G.me){const Y=[0,0,0].map(()=>add(ri(0,9)?ri(1,3):0,b-8));NEED.forEach((n,pos)=>{while(sq(G,i).filter(p=>p.p==pos).length<[2,5,5,3][pos])Y.push(add(pos,b-8))});note(G,'Academy graduates',Y.map(p=>`${p.n} (${POS[p.p]}, ${p.a})`).join(', ')+' join the squad.')}
  else{NEED.forEach((n,pos)=>{while(sq(G,i).filter(p=>p.p==pos).length<n)add(pos,61+(b-61)*.5-3)});trim(G,i);c.st=R()<.3?ri(0,2):c.st;c.f=bestF(G,i)}
  c.bal=cl(c.bal+2.5,i==G.me?-99:1.5,40)});
 for(let i=0;i<18;i++)mk(G,[0,1,1,2,2,3][i%6],57+gs()*4,ri(19,33));
 if(gone.length)note(G,'Retirements',gone.join(', ')+' retired.');G.xi=auto(G,G.me,G.C[G.me].f);target(G);G.conf=cl(G.conf,40,90);note(G,`${G.season}–${(G.season+1+'').slice(2)} season`,`The board’s target: ${tgtText(G.tgt)}.`)}
const A={CL,DIV,POS,FORM,FK,STY,MEN,TRN,STEP,dv,slots,ovr,rate,fit,value,wage,date,create,take,auto,fixXI,club,fixtures,table,stand,match,start,tick,play,sub,bench,today,mine,advance,newSeason,win,winText,ask,bid,sell,release,tgtText,sq,ok,rd};
if(typeof module!='undefined')module.exports=A;else root.Engine=A;
})(typeof window!='undefined'?window:globalThis);
