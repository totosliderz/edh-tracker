// EDH Tracker · Pestaña Resumen: tarjetas y gráfico de partidas por mes.
V.resumen=()=>{
 const S=stats(),M=S.M,first=S.sessions[0]?.[0],played=S.dates.size||1;
 const days=first?Math.round((Date.now()-new Date(first))/864e5):0;
 const avgT=S.turns.length?(S.turns.reduce((a,b)=>a+b,0)/S.turns.length).toFixed(1):'–';
 const last=S.sessions[S.sessions.length-1];
 return`<h2>${M.length} partidas en ${S.dates.size} juntas</h2><p class="sub">Desde el ${fmtD(first)}: juegan en promedio cada ${(days/played).toFixed(1)} días y hacen ${(M.length/played).toFixed(1)} partidas por junta. Última junta: ${fmtD(last?.[0])}${last?` (${daysAgo(last[0])})`:''} con ${last?.[1]??0} partidas.</p>
 <div class="grid">
  <div class="card"><div class="lbl">Partidas</div><div class="big">${M.length}</div></div>
  <div class="card"><div class="lbl">Mazos registrados</div><div class="big">${db.decks.length}</div></div>
  <div class="card"><div class="lbl">Días desde el inicio</div><div class="big">${days}</div></div>
  <div class="card"><div class="lbl">Turnos promedio (${S.turns.length} partidas con dato)</div><div class="big">${avgT}</div></div>
  <div class="card"><div class="lbl">Duración promedio (${S.durs.length} partidas con dato)</div><div class="big">${S.durs.length?fmtDurL(Math.round(S.durs.reduce((a,b)=>a+b,0)/S.durs.length)):'–'}</div></div>
 </div>
 <section><h3>Partidas por mes</h3><p class="sub">Cuántas partidas se jugaron cada mes (los meses sin juntas quedan en 0).</p><div class="fig card" style="min-height:240px"><svg id="porMes"></svg></div></section>
 `};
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
V.resumen.after=()=>{const S=stats(),pm=perMonth(S.M);
 chart('porMes',(s,W,H)=>{const every=Math.max(1,Math.ceil(36/((W-36)/Math.max(pm.length,1))));
  bars(s,W,H,pm,{showVal:(W-36)/pm.length>=22,tip:([k,v])=>`${MES[+k.slice(5)-1]} ${k.slice(0,4)}: ${v} partidas`,
   label:([k],i)=>{const m=+k.slice(5);if(m===1||i===0)return m===1?k.slice(0,4):`${MES[m-1]} ${k.slice(2,4)}`;return i%every===0&&(W-36)/pm.length>=22?MES[m-1]:''}})});};
