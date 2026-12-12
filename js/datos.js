// EDH Tracker · Pestaña Datos: datos curiosos del grupo (respetan el filtro de paseos).
function allFacts(S){
 const mostPlayed=[...S.decks].sort((a,b)=>b.P-a.P)[0];
 const bestDeck=S.decks.filter(d=>d.P>=8).sort((a,b)=>b.wr-a.wr)[0];
 const bestP=S.players.filter(p=>p.P>=20).sort((a,b)=>b.wr-a.wr)[0];
 const cB={},cP={};S.decks.forEach(d=>{const c=d.colors||'?';cB[c]=(cB[c]||0)+1;cP[c]=(cP[c]||0)+d.P});
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0]||['?',0];const cb=top(cB),cp=top(cP);
 const streak=[...S.players].sort((a,b)=>b.best-a.best)[0];
 let nem=null;Object.entries(S.h2h).forEach(([k,r])=>{if(r.g<25)return;const[a,b]=k.split('|');const rb=S.h2h[b+'|'+a];const diff=(rb.w-r.w)/r.g;if(!nem||diff>nem.diff)nem={a,b,diff,wa:r.w,wb:rb.w,g:r.g}});
 const F=[];const g=(who,l,b,n)=>F.push({l,b,n,who:who?[].concat(who):[]});
 if(mostPlayed)g(mostPlayed.owner,'Mazo más jugado',esc(short(mostPlayed.commander)),`${mostPlayed.P} partidas · de ${esc(mostPlayed.owner)}`);
 if(bestDeck)g(bestDeck.owner,'Mejor winrate de mazo (mín. 8 partidas)',esc(short(bestDeck.commander)),`${pct(bestDeck.wr)} en ${bestDeck.P} · de ${esc(bestDeck.owner)}`);
 if(bestP)g(bestP.name,'Mejor winrate de jugador (mín. 20)',esc(bestP.name),`${pct(bestP.wr)} en ${bestP.P}`);
 if(streak)g(streak.name,'Racha más larga',`${esc(streak.name)}: ${streak.best} victorias seguidas`,'contando solo partidas donde jugó');
 g(null,'Identidad más armada',`${pips(cb[0])} ${esc(GUILDS[cb[0]]||cb[0])}`,`${cb[1]} mazos`);
 g(null,'Identidad más jugada',`${pips(cp[0])} ${esc(GUILDS[cp[0]]||cp[0])}`,`${cp[1]} veces en mesa`);
 if(nem)g(nem.b,'Némesis más clara (mín. 25 partidas juntos)',`${esc(nem.b)} le gana a ${esc(nem.a)}`,`${nem.wb} vs ${nem.wa} victorias en ${nem.g} mesas compartidas`);
 return F.concat(curious(S))}
/* medallas: los títulos de los datos curiosos que tiene un jugador */
const medalName=l=>l.replace(/\s*\(.*\)\s*/,'');
const medals=(S,name)=>allFacts(S).filter(x=>x.who.includes(name));
V.datos=()=>{const S=stats();
 return`<h2>Datos curiosos</h2><p class="sub">Récords, rachas y rarezas del grupo${curEvent()?' en este paseo':''}. Los títulos de cada jugador aparecen como medallas en su perfil.</p>
 <div class="grid">${allFacts(S).map(x=>`<div class="card fact"><span class="lbl">${x.l}</span><b>${x.b}</b><span class="note">${x.n}</span></div>`).join('')}</div>`};

/* ================= datos curiosos ================= */
function curious(S){const M=S.M,F=[];const f=(l,b,n,who)=>F.push({l,b,n,who:who?[].concat(who):[]}),g=(who,l,b,n)=>f(l,b,n,who);
 const by=(a,k)=>a.length?a.reduce((x,y)=>k(y)>k(x)?y:x):null,lowBy=(a,k)=>by(a,x=>-k(x));
 const P=S.players,reg=P.filter(p=>p.P>=10),nC=c=>(c||'').replace(/C/g,'').length;
 const seatRows=[];M.forEach((m,mi)=>m.seats.forEach(s=>seatRows.push({m,mi,p:s.p,dk:deckBy(s.deck),won:m.winner===s.p})));
 const live=db.decks.filter(d=>!d.retired);
 // coleccionista
 const own={};live.forEach(d=>own[d.owner]=(own[d.owner]||0)+1);const col=by(Object.entries(own),x=>x[1]);
 if(col)g(col[0],'Coleccionista',`${esc(col[0])}: ${col[1]} mazos`,`el que tiene más mazos armados (sin contar desarmados)`);
 // fan / alergia de un color
 let fan=null,alg=null;reg.forEach(p=>'WUBRG'.split('').forEach(c=>{const r=p.colors[c]/p.P;if(!fan||r>fan.r)fan={p,c,r};if(!alg||r<alg.r)alg={p,c,r}}));
 if(fan)g(fan.p.name,`Fan del ${CNAME[fan.c].toLowerCase()}`,`${pips(fan.c)} ${esc(fan.p.name)}`,`juega ${CNAME[fan.c].toLowerCase()} en el ${Math.round(fan.r*100)}% de sus partidas`);
 if(alg)g(alg.p.name,`Alergia al ${CNAME[alg.c].toLowerCase()}`,`${pips(alg.c)} ${esc(alg.p.name)}`,alg.r?`solo lo usa en el ${Math.round(alg.r*100)}% de sus partidas`:`nunca lo ha jugado en ${alg.p.P} partidas`);
 // UB
 const ubP={};seatRows.forEach(r=>{if(r.dk?.ub)ubP[r.p]=(ubP[r.p]||0)+1});const ubK=by(Object.entries(ubP),x=>x[1]);
 if(ubK)g(ubK[0],'Rey del Universes Beyond',`${esc(ubK[0])}`,`${ubK[1]} partidas con mazos UB`);
 const ubO={};live.forEach(d=>{if(d.ub)ubO[d.owner]=(ubO[d.owner]||0)+1});const ubM=by(Object.entries(ubO),x=>x[1]);
 if(ubM)g(ubM[0],'Más mazos UB',`${esc(ubM[0])}: ${ubM[1]}`,`de ${own[ubM[0]]} mazos que tiene`);
 const pur=Object.keys(own).filter(o=>own[o]>=3&&!ubO[o]);if(pur.length)g(pur,'Purista (cero UB)',esc(pur.join(', ')),'tienen 3 o más mazos y ninguno Universes Beyond');
 const ub={P:0,W:0},cl={P:0,W:0};seatRows.forEach(r=>{if(!r.dk)return;const o=r.dk.ub?ub:cl;o.P++;if(r.won)o.W++});
 if(ub.P&&cl.P)f('UB vs clásico',`${pct(ub.W/ub.P)} vs ${pct(cl.W/cl.P)}`,`winrate de mazos UB (${ub.P} veces en mesa) contra mazos clásicos (${cl.P})`);
 // arcoíris / minimalista
 const avgC={};seatRows.forEach(r=>{if(!r.dk)return;const a=avgC[r.p]??={n:0,c:0};a.n++;a.c+=nC(r.dk.colors)});
 const ac=Object.entries(avgC).filter(([p,a])=>a.n>=10).map(([p,a])=>({p,v:a.c/a.n}));
 const rb=by(ac,x=>x.v),mn=lowBy(ac,x=>x.v);
 if(rb)g(rb.p,'Arcoíris',esc(rb.p),`sus mazos tienen ${rb.v.toFixed(1)} colores en promedio`);
 if(mn&&mn!==rb)g(mn.p,'Minimalista',esc(mn.p),`sus mazos tienen ${mn.v.toFixed(1)} colores en promedio`);
 const five={};seatRows.forEach(r=>{if(nC(r.dk?.colors)===5)five[r.p]=(five[r.p]||0)+1});const fv=by(Object.entries(five),x=>x[1]);
 if(fv)g(fv[0],'Adicto a los 5 colores',`${pips('WUBRG')} ${esc(fv[0])}`,`${fv[1]} partidas con mazos de 5 colores`);
 // colores
 const cs={};'WUBRG'.split('').forEach(c=>cs[c]={n:0,W:0});seatRows.forEach(r=>(r.dk?.colors||'').split('').forEach(c=>{if(cs[c]){cs[c].n++;if(r.won)cs[c].W++}}));
 const ce=Object.entries(cs).filter(x=>x[1].n);
 if(ce.length){const pop=by(ce,x=>x[1].n),lo=lowBy(ce,x=>x[1].n),win=by(ce,x=>x[1].W/x[1].n);
  f('Color más popular',`${pips(pop[0])} ${CNAME[pop[0]]}`,`presente ${pop[1].n} veces en mesa`);
  f('Color más olvidado',`${pips(lo[0])} ${CNAME[lo[0]]}`,`solo ${lo[1].n} veces en mesa`);
  f('Color más ganador',`${pips(win[0])} ${CNAME[win[0]]}`,`los mazos con ${CNAME[win[0]].toLowerCase()} ganan el ${pct(win[1].W/win[1].n)}`)}
 const have=new Set(live.map(d=>d.colors||'C')),miss=Object.keys(GUILDS).filter(c=>!have.has(c));
 if(miss.length)f('Identidades sin mazo',`${miss.length} de ${Object.keys(GUILDS).length}`,`nadie tiene: ${miss.map(c=>esc(GUILDS[c])).join(', ')}`);
 // jugadores y mazos
 const dist={};seatRows.forEach(r=>{(dist[r.p]??=new Set).add(r.dk?.id)});const vr=by(Object.entries(dist),x=>x[1].size);
 if(vr)g(vr[0],'El más variado',esc(vr[0]),`ha jugado ${vr[1].size} mazos distintos`);
 const fav={};seatRows.forEach(r=>{if(!r.dk)return;const k=r.p+'|'+r.dk.id;fav[k]=(fav[k]||0)+1});
 const mar=by(Object.entries(fav).filter(([k])=>(P.find(p=>p.name===k.split('|')[0])?.P||0)>=15).map(([k,n])=>{const[p,id]=k.split('|');return{p,id,n,r:n/P.find(x=>x.name===p).P}}),x=>x.r);
 if(mar)g(mar.p,'Casado con su mazo',esc(mar.p),`jugó ${esc(cmd(mar.id))} en el ${Math.round(mar.r*100)}% de sus partidas (${mar.n})`);
 const played=S.decks.filter(d=>d.P);const mw=by(played,d=>d.W);
 if(mw)g(mw.owner,'Mazo con más victorias',esc(short(mw.commander)),`${mw.W} victorias en ${mw.P} partidas · de ${esc(mw.owner)}`);
 const cur=lowBy(played.filter(d=>d.P>=6),d=>d.wr-d.P/1e4);
 if(cur)g(cur.owner,'Mazo maldito',esc(short(cur.commander)),cur.W?`solo ${cur.W} ${cur.W===1?'victoria':'victorias'} en ${cur.P} partidas · de ${esc(cur.owner)}`:`0 victorias en ${cur.P} partidas · de ${esc(cur.owner)}`);
 const dust=lowBy(played.filter(d=>!d.retired&&d.last),d=>new Date(d.last).getTime());
 if(dust)g(dust.owner,'Juntando polvo',esc(short(dust.commander)),`de ${esc(dust.owner)} · no se juega desde el ${fmtD(dust.last)} (${daysAgo(dust.last)})`);
 const never=S.decks.filter(d=>!d.retired&&!d.P);if(never.length)f('Mazos nunca jugados',`${never.length}`,never.slice(0,6).map(d=>esc(short(d.commander))).join(', ')+(never.length>6?'…':''));
 const seen=new Set();let deb=0,lastDeb=null;M.forEach(m=>m.seats.forEach(s=>{if(seen.has(s.deck))return;seen.add(s.deck);if(m.winner===s.p){deb++;lastDeb=s.deck}}));
 if(deb)f('Debut con corona',`${deb} mazos`,`ganaron su primera partida${lastDeb?` · el último: ${esc(cmd(lastDeb))}`:''}`);
 const cc={};db.decks.forEach(d=>{const k=d.commander.toLowerCase();(cc[k]??={c:d.commander,o:new Set}).o.add(d.owner)});const rep=by(Object.values(cc),x=>x.o.size);
 if(rep&&rep.o.size>1)f('Commander más repetido',esc(short(rep.c)),`lo tienen ${rep.o.size}: ${esc([...rep.o].join(', '))}`);
 // rachas
 const ls={};seatRows.forEach(r=>{const x=ls[r.p]??={cur:0,max:0,w:0};if(r.won){x.cur=0;x.w++}else{x.cur++;x.max=Math.max(x.max,x.cur)}});
 const worst=by(Object.entries(ls),x=>x[1].max);if(worst)g(worst[0],'Peor racha',esc(worst[0]),`${worst[1].max} partidas seguidas sin ganar`);
 const hot=by(P.filter(p=>p.streak>=2),p=>p.streak);if(hot)g(hot.name,'En racha 🔥',esc(hot.name),`ganó sus últimas ${hot.streak} partidas`);
 const dry=by(Object.entries(ls).filter(([p,x])=>x.w&&(P.find(q=>q.name===p)?.P||0)>=10),x=>x[1].cur);
 if(dry&&dry[1].cur>=3)g(dry[0],'Sequía actual',esc(dry[0]),`lleva ${dry[1].cur} partidas sin ganar`);
 // parejas
 const hh=Object.entries(S.h2h).map(([k,r])=>{const[a,b]=k.split('|');return{a,b,...r}});
 const vic=by(hh,x=>x.w);if(vic&&vic.w)g(vic.a,'Víctima favorita',`${esc(vic.a)} → ${esc(vic.b)}`,`${esc(vic.a)} ya ganó ${vic.w} veces con ${esc(vic.b)} en la mesa`);
 const ins=by(hh.filter(x=>x.a<x.b),x=>x.g);if(ins)g([ins.a,ins.b],'Inseparables',`${esc(ins.a)} y ${esc(ins.b)}`,`han compartido mesa ${ins.g} veces`);
 const zero=P.filter(p=>p.P>=5&&!p.W);
 if(zero.length)g(zero.map(p=>p.name),'Sin corona todavía',esc(zero.map(p=>p.name).join(', ')),'5 o más partidas y ninguna victoria');
 // partidas
 const wd=M.filter(m=>m.dur),wt=M.filter(m=>m.turns),mm=m=>`${fmtD(m.date)} · ganó ${esc(m.winner)}`;
 if(wd.length>1){const a=by(wd,m=>+m.dur),b=lowBy(wd,m=>+m.dur);f('Partida más larga',fmtDurL(+a.dur),mm(a));f('Partida más rápida',fmtDurL(+b.dur),mm(b))}
 if(wt.length>1){const a=by(wt,m=>+m.turns),b=lowBy(wt,m=>+m.turns);f('Más turnos',`${a.turns} turnos`,mm(a));f('Menos turnos',`${b.turns} turnos`,mm(b))}
 const js=S.sessions,jr=by(js,x=>x[1]);if(jr)f('Junta récord',`${jr[1]} partidas`,`el ${fmtD(jr[0])}`);
 const pm=perMonth(M),am=by(pm,x=>x[1]);if(am)f('Mes más activo',`${MES[+am[0].slice(5)-1]} ${am[0].slice(0,4)}`,`${am[1]} partidas`);
 const DOW=['domingos','lunes','martes','miércoles','jueves','viernes','sábados'],dw=Array(7).fill(0);js.forEach(([d])=>dw[new Date(d+'T12:00').getDay()]++);
 if(js.length){const i=dw.indexOf(Math.max(...dw));f('Día favorito',`Los ${DOW[i]}`,`${dw[i]} de ${js.length} juntas`)}
 let gap=null;for(let i=1;i<js.length;i++){const g=Math.round((new Date(js[i][0])-new Date(js[i-1][0]))/864e5);if(!gap||g>gap.g)gap={g,a:js[i-1][0],b:js[i][0]}}
 if(gap)f('Mayor sequía de juntas',`${gap.g} días`,`entre el ${fmtD(gap.a)} y el ${fmtD(gap.b)}`);
 if(!curEvent()&&(db.events||[]).length){const ew={};active().forEach(m=>{if(m.date&&db.events.some(e=>m.date>=e.start&&m.date<=e.end))ew[m.winner]=(ew[m.winner]||0)+1});
  const ek=by(Object.entries(ew),x=>x[1]);if(ek)g(ek[0],'Rey de los paseos',esc(ek[0]),`${ek[1]} victorias sumando todos los GP`)}
 return F}
