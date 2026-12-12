// EDH Tracker · Pestaña Resumen: tarjetas, gráficos por mes/año y datos curiosos.
V.resumen=()=>{
 const S=stats(),M=S.M,first=S.sessions[0]?.[0],played=S.dates.size||1;
 const days=first?Math.round((Date.now()-new Date(first))/864e5):0;
 const mostPlayed=[...S.decks].sort((a,b)=>b.P-a.P)[0];
 const bestDeck=S.decks.filter(d=>d.P>=8).sort((a,b)=>b.wr-a.wr)[0];
 const bestP=S.players.filter(p=>p.P>=20).sort((a,b)=>b.wr-a.wr)[0];
 const cB={},cP={};S.decks.forEach(d=>{const c=d.colors||'?';cB[c]=(cB[c]||0)+1;cP[c]=(cP[c]||0)+d.P});
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0]||['?',0];const cb=top(cB),cp=top(cP);
 const streak=[...S.players].sort((a,b)=>b.best-a.best)[0];
 let nem=null;Object.entries(S.h2h).forEach(([k,r])=>{if(r.g<25)return;const[a,b]=k.split('|');const rb=S.h2h[b+'|'+a];const diff=(rb.w-r.w)/r.g;if(!nem||diff>nem.diff)nem={a,b,diff,wa:r.w,wb:rb.w,g:r.g}});
 const avgT=S.turns.length?(S.turns.reduce((a,b)=>a+b,0)/S.turns.length).toFixed(1):'–';
 const last=S.sessions[S.sessions.length-1];
 return`<h2>${M.length} partidas en ${S.dates.size} juntas</h2><p class="sub">Desde el ${fmtD(first)}: juegan en promedio cada ${(days/played).toFixed(1)} días y hacen ${(M.length/played).toFixed(1)} partidas por junta. Última junta: ${fmtD(last?.[0])} con ${last?.[1]??0} partidas.</p>
 <div class="grid">
  <div class="card"><div class="lbl">Partidas</div><div class="big">${M.length}</div></div>
  <div class="card"><div class="lbl">Mazos registrados</div><div class="big">${db.decks.length}</div></div>
  <div class="card"><div class="lbl">Días desde el inicio</div><div class="big">${days}</div></div>
  <div class="card"><div class="lbl">Turnos promedio (${S.turns.length} partidas con dato)</div><div class="big">${avgT}</div></div>
  <div class="card"><div class="lbl">Duración promedio (${S.durs.length} partidas con dato)</div><div class="big">${S.durs.length?fmtDurL(Math.round(S.durs.reduce((a,b)=>a+b,0)/S.durs.length)):'–'}</div></div>
 </div>
 <section><h3>Partidas por mes</h3><p class="sub">Cuántas partidas se jugaron cada mes (los meses sin juntas quedan en 0).</p><div class="fig card" style="min-height:240px"><svg id="porMes"></svg></div></section>
 <section><h3>Partidas por año</h3><div class="fig card" style="min-height:200px"><svg id="porAnio"></svg></div></section>
 <section><h3>Datos curiosos</h3><div class="grid">
  ${mostPlayed?`<div class="card fact"><span class="lbl">Mazo más jugado</span><b>${esc(short(mostPlayed.commander))}</b><span class="note">${mostPlayed.P} partidas · de ${esc(mostPlayed.owner)}</span></div>`:''}
  ${bestDeck?`<div class="card fact"><span class="lbl">Mejor winrate de mazo (mín. 8 partidas)</span><b>${esc(short(bestDeck.commander))}</b><span class="note">${pct(bestDeck.wr)} en ${bestDeck.P} · de ${esc(bestDeck.owner)}</span></div>`:''}
  ${bestP?`<div class="card fact"><span class="lbl">Mejor winrate de jugador (mín. 20)</span><b>${esc(bestP.name)}</b><span class="note">${pct(bestP.wr)} en ${bestP.P}</span></div>`:''}
  ${streak?`<div class="card fact"><span class="lbl">Racha más larga</span><b>${esc(streak.name)}: ${streak.best} victorias seguidas</b><span class="note">contando solo partidas donde jugó</span></div>`:''}
  <div class="card fact"><span class="lbl">Identidad más armada</span><b>${pips(cb[0])} ${esc(GUILDS[cb[0]]||cb[0])}</b><span class="note">${cb[1]} mazos</span></div>
  <div class="card fact"><span class="lbl">Identidad más jugada</span><b>${pips(cp[0])} ${esc(GUILDS[cp[0]]||cp[0])}</b><span class="note">${cp[1]} veces en mesa</span></div>
  ${nem?`<div class="card fact"><span class="lbl">Némesis más clara (mín. 25 partidas juntos)</span><b>${esc(nem.b)} le gana a ${esc(nem.a)}</b><span class="note">${nem.wb} vs ${nem.wa} victorias en ${nem.g} mesas compartidas</span></div>`:''}
  ${curious(S)}
 </div></section>`};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function perMonth(M){const c={};M.forEach(m=>{if(m.date){const k=m.date.slice(0,7);c[k]=(c[k]||0)+1}});const ks=Object.keys(c).sort();if(!ks.length)return[];
 const out=[];let[y,mo]=ks[0].split('-').map(Number);const[ly,lm]=ks[ks.length-1].split('-').map(Number);
 while(y<ly||(y===ly&&mo<=lm)){const k=`${y}-${String(mo).padStart(2,'0')}`;out.push([k,c[k]||0]);if(++mo>12){mo=1;y++}}return out}
function bars(s,W,H,d,{label,tip,showVal}){if(!d.length){s.innerHTML='';return}const pad=28,bw=(W-pad-8)/d.length,max=Math.max(1,...d.map(x=>x[1])),base=H-24,top=showVal?18:10;
 let o=`<line x1="${pad}" x2="${W}" y1="${base}" y2="${base}" stroke="var(--line)"/>`;
 [0,Math.ceil(max/2),max].forEach(v=>{const y=base-(v/max)*(base-top);o+=`<text x="${pad-6}" y="${y+4}" text-anchor="end" font-size="12" fill="var(--mut)">${v}</text>`});
 d.forEach((x,i)=>{const v=x[1],h=(v/max)*(base-top),bx=pad+i*bw;o+=`<rect x="${bx+1}" y="${base-h}" width="${Math.max(bw-2,1)}" height="${Math.max(h,0)}" rx="3" fill="var(--acc)" data-tip="${esc(tip(x))}"/>`;
  if(showVal&&v)o+=`<text x="${bx+bw/2}" y="${base-h-5}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${v}</text>`;
  const l=label(x,i,bw);if(l)o+=`<text x="${bx+(showVal?bw/2:1)}" y="${H-6}" ${showVal?'text-anchor="middle"':''} font-size="12" fill="var(--mut)">${l}</text>`});
 s.innerHTML=o}
V.resumen.after=()=>{const S=stats(),pm=perMonth(S.M),py={};pm.forEach(([k,v])=>{const y=k.slice(0,4);py[y]=(py[y]||0)+v});
 chart('porMes',(s,W,H)=>{const every=Math.max(1,Math.ceil(36/((W-36)/Math.max(pm.length,1))));
  bars(s,W,H,pm,{showVal:(W-36)/pm.length>=22,tip:([k,v])=>`${MES[+k.slice(5)-1]} ${k.slice(0,4)}: ${v} partidas`,
   label:([k],i)=>{const m=+k.slice(5);if(m===1||i===0)return m===1?k.slice(0,4):`${MES[m-1]} ${k.slice(2,4)}`;return i%every===0&&(W-36)/pm.length>=22?MES[m-1]:''}})});
 chart('porAnio',(s,W,H)=>bars(s,W,H,Object.entries(py).sort(),{showVal:true,tip:([y,v])=>`${y}: ${v} partidas`,label:([y])=>y}))};

/* ================= datos curiosos ================= */
function curious(S){const M=S.M,F=[];const f=(l,b,n)=>F.push(`<div class="card fact"><span class="lbl">${l}</span><b>${b}</b><span class="note">${n}</span></div>`);
 const by=(a,k)=>a.length?a.reduce((x,y)=>k(y)>k(x)?y:x):null,lowBy=(a,k)=>by(a,x=>-k(x));
 const P=S.players,reg=P.filter(p=>p.P>=10),nC=c=>(c||'').replace(/C/g,'').length;
 const seatRows=[];M.forEach((m,mi)=>m.seats.forEach(s=>seatRows.push({m,mi,p:s.p,dk:deckBy(s.deck),won:m.winner===s.p})));
 const live=db.decks.filter(d=>!d.retired);
 // coleccionista
 const own={};live.forEach(d=>own[d.owner]=(own[d.owner]||0)+1);const col=by(Object.entries(own),x=>x[1]);
 if(col)f('Coleccionista',`${esc(col[0])}: ${col[1]} mazos`,`el que tiene más mazos armados (sin contar desarmados)`);
 // fan / alergia de un color
 let fan=null,alg=null;reg.forEach(p=>'WUBRG'.split('').forEach(c=>{const r=p.colors[c]/p.P;if(!fan||r>fan.r)fan={p,c,r};if(!alg||r<alg.r)alg={p,c,r}}));
 if(fan)f(`Fan del ${CNAME[fan.c].toLowerCase()}`,`${pips(fan.c)} ${esc(fan.p.name)}`,`juega ${CNAME[fan.c].toLowerCase()} en el ${Math.round(fan.r*100)}% de sus partidas`);
 if(alg)f(`Alergia al ${CNAME[alg.c].toLowerCase()}`,`${pips(alg.c)} ${esc(alg.p.name)}`,alg.r?`solo lo usa en el ${Math.round(alg.r*100)}% de sus partidas`:`nunca lo ha jugado en ${alg.p.P} partidas`);
 // UB
 const ubP={};seatRows.forEach(r=>{if(r.dk?.ub)ubP[r.p]=(ubP[r.p]||0)+1});const ubK=by(Object.entries(ubP),x=>x[1]);
 if(ubK)f('Rey del Universes Beyond',`${esc(ubK[0])}`,`${ubK[1]} partidas con mazos UB`);
 const ubO={};live.forEach(d=>{if(d.ub)ubO[d.owner]=(ubO[d.owner]||0)+1});const ubM=by(Object.entries(ubO),x=>x[1]);
 if(ubM)f('Más mazos UB',`${esc(ubM[0])}: ${ubM[1]}`,`de ${own[ubM[0]]} mazos que tiene`);
 const pur=Object.keys(own).filter(o=>own[o]>=3&&!ubO[o]);if(pur.length)f('Puristas (cero UB)',esc(pur.join(', ')),'tienen 3 o más mazos y ninguno Universes Beyond');
 const ub={P:0,W:0},cl={P:0,W:0};seatRows.forEach(r=>{if(!r.dk)return;const o=r.dk.ub?ub:cl;o.P++;if(r.won)o.W++});
 if(ub.P&&cl.P)f('UB vs clásico',`${pct(ub.W/ub.P)} vs ${pct(cl.W/cl.P)}`,`winrate de mazos UB (${ub.P} veces en mesa) contra mazos clásicos (${cl.P})`);
 // arcoíris / minimalista
 const avgC={};seatRows.forEach(r=>{if(!r.dk)return;const a=avgC[r.p]??={n:0,c:0};a.n++;a.c+=nC(r.dk.colors)});
 const ac=Object.entries(avgC).filter(([p,a])=>a.n>=10).map(([p,a])=>({p,v:a.c/a.n}));
 const rb=by(ac,x=>x.v),mn=lowBy(ac,x=>x.v);
 if(rb)f('Arcoíris',esc(rb.p),`sus mazos tienen ${rb.v.toFixed(1)} colores en promedio`);
 if(mn&&mn!==rb)f('Minimalista',esc(mn.p),`sus mazos tienen ${mn.v.toFixed(1)} colores en promedio`);
 const five={};seatRows.forEach(r=>{if(nC(r.dk?.colors)===5)five[r.p]=(five[r.p]||0)+1});const fv=by(Object.entries(five),x=>x[1]);
 if(fv)f('Adicto a los 5 colores',`${pips('WUBRG')} ${esc(fv[0])}`,`${fv[1]} partidas con mazos de 5 colores`);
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
 if(vr)f('El más variado',esc(vr[0]),`ha jugado ${vr[1].size} mazos distintos`);
 const fav={};seatRows.forEach(r=>{if(!r.dk)return;const k=r.p+'|'+r.dk.id;fav[k]=(fav[k]||0)+1});
 const mar=by(Object.entries(fav).filter(([k])=>(P.find(p=>p.name===k.split('|')[0])?.P||0)>=15).map(([k,n])=>{const[p,id]=k.split('|');return{p,id,n,r:n/P.find(x=>x.name===p).P}}),x=>x.r);
 if(mar)f('Casado con su mazo',esc(mar.p),`jugó ${esc(cmd(mar.id))} en el ${Math.round(mar.r*100)}% de sus partidas (${mar.n})`);
 const played=S.decks.filter(d=>d.P);const mw=by(played,d=>d.W);
 if(mw)f('Mazo con más victorias',esc(short(mw.commander)),`${mw.W} victorias en ${mw.P} partidas · de ${esc(mw.owner)}`);
 const cur=lowBy(played.filter(d=>d.P>=6),d=>d.wr-d.P/1e4);
 if(cur)f('Mazo maldito',esc(short(cur.commander)),cur.W?`solo ${cur.W} ${cur.W===1?'victoria':'victorias'} en ${cur.P} partidas · de ${esc(cur.owner)}`:`0 victorias en ${cur.P} partidas · de ${esc(cur.owner)}`);
 const dust=lowBy(played.filter(d=>!d.retired&&d.last),d=>new Date(d.last).getTime());
 if(dust)f('Juntando polvo',esc(short(dust.commander)),`de ${esc(dust.owner)} · no se juega desde el ${fmtD(dust.last)} (${daysAgo(dust.last)})`);
 const never=S.decks.filter(d=>!d.retired&&!d.P);if(never.length)f('Mazos nunca jugados',`${never.length}`,never.slice(0,6).map(d=>esc(short(d.commander))).join(', ')+(never.length>6?'…':''));
 const seen=new Set();let deb=0,lastDeb=null;M.forEach(m=>m.seats.forEach(s=>{if(seen.has(s.deck))return;seen.add(s.deck);if(m.winner===s.p){deb++;lastDeb=s.deck}}));
 if(deb)f('Debut con corona',`${deb} mazos`,`ganaron su primera partida${lastDeb?` · el último: ${esc(cmd(lastDeb))}`:''}`);
 const cc={};db.decks.forEach(d=>{const k=d.commander.toLowerCase();(cc[k]??={c:d.commander,o:new Set}).o.add(d.owner)});const rep=by(Object.values(cc),x=>x.o.size);
 if(rep&&rep.o.size>1)f('Commander más repetido',esc(short(rep.c)),`lo tienen ${rep.o.size}: ${esc([...rep.o].join(', '))}`);
 // rachas
 const ls={};seatRows.forEach(r=>{const x=ls[r.p]??={cur:0,max:0,w:0};if(r.won){x.cur=0;x.w++}else{x.cur++;x.max=Math.max(x.max,x.cur)}});
 const worst=by(Object.entries(ls),x=>x[1].max);if(worst)f('Peor racha',esc(worst[0]),`${worst[1].max} partidas seguidas sin ganar`);
 const hot=by(P.filter(p=>p.streak>=2),p=>p.streak);if(hot)f('En racha 🔥',esc(hot.name),`ganó sus últimas ${hot.streak} partidas`);
 const dry=by(Object.entries(ls).filter(([p,x])=>x.w&&(P.find(q=>q.name===p)?.P||0)>=10),x=>x[1].cur);
 if(dry&&dry[1].cur>=3)f('Sequía actual',esc(dry[0]),`lleva ${dry[1].cur} partidas sin ganar`);
 // parejas
 const hh=Object.entries(S.h2h).map(([k,r])=>{const[a,b]=k.split('|');return{a,b,...r}});
 const vic=by(hh,x=>x.w);if(vic&&vic.w)f('Víctima favorita',`${esc(vic.a)} → ${esc(vic.b)}`,`${esc(vic.a)} ya ganó ${vic.w} veces con ${esc(vic.b)} en la mesa`);
 const ins=by(hh.filter(x=>x.a<x.b),x=>x.g);if(ins)f('Inseparables',`${esc(ins.a)} y ${esc(ins.b)}`,`han compartido mesa ${ins.g} veces`);
 const zero=P.filter(p=>p.P>=5&&!p.W);
 if(zero.length)f('Sin corona todavía',esc(zero.map(p=>p.name).join(', ')),'5 o más partidas y ninguna victoria');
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
  const ek=by(Object.entries(ew),x=>x[1]);if(ek)f('Rey de los paseos',esc(ek[0]),`${ek[1]} victorias sumando todos los GP`)}
 return F.join('')}
