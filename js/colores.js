// EDH Tracker · Pestaña Colores: identidades de color.
let selC=null;
function colorDecks(S,c){const ds=sortRows(S.decks.filter(d=>(d.colors||'?')===c),'cold');
 if(!ds.length)return'<div class="card"><p class="note" style="margin:0">Nadie tiene un mazo de esta identidad todavía.</p></div>';
 return`<div class="card scroll"><table><thead><tr>${TH('cold','commander','Commander','')}${TH('cold','owner','Dueño','')}${TH('cold','P','P')}${TH('cold','wr','WR')}<th class="n">Lista</th></tr></thead><tbody>
 ${ds.map(d=>`<tr><td><a href="#mazos" data-gotod="${esc(d.id)}">${esc(short(d.commander))}</a>${d.ub?' <span class="div">UB</span>':''}${d.retired?' <span class="own">desarmado</span>':''}</td><td>${esc(d.owner)}</td><td class="n">${d.P}</td><td class="n">${pct(d.wr)}</td><td class="n">${d.list&&/^https?:/.test(d.list)?`<a href="${esc(d.list)}" target="_blank" rel="noopener">Ver ↗</a>`:'–'}</td></tr>`).join('')}
 </tbody></table><p class="note" style="margin:8px 0 0">Toca un commander para verlo en Mazos.</p></div>`}
V.colores=()=>{const S=stats(),by={};S.decks.forEach(d=>{const c=d.colors||'?';const r=by[c]??={c,n:0,P:0,W:0};r.n++;r.P+=d.P;r.W+=d.W});
 Object.keys(GUILDS).forEach(c=>by[c]??={c,n:0,P:0,W:0});
 const gname=c=>GUILDS[c]||(c==='?'?'Sin colores':c);
 const rows=sortRows(Object.values(by).map(r=>({...r,wr:r.P?r.W/r.P:NaN})),'col',(r,k)=>k==='c'?gname(r.c):r[k]),maxP=Math.max(1,...rows.map(r=>r.P));
 const tot={W:0,U:0,B:0,R:0,G:0};S.players.forEach(p=>'WUBRG'.split('').forEach(c=>tot[c]+=p.colors[c]));const tt=Object.values(tot).reduce((a,b)=>a+b,0)||1;
 return`<h2>Identidades de color</h2><p class="sub">Cuántos mazos hay de cada identidad, cuántas veces salió a la mesa y cuánto gana.</p>
 <div class="card" style="margin-bottom:14px"><h3>Colores en mesa (total)</h3><div class="bar" style="height:22px;margin:10px 0">${'WUBRG'.split('').map(c=>`<i style="width:${tot[c]/tt*100}%;background:${COL[c]}" data-tip="${CNAME[c]}: ${tot[c]}"></i>`).join('')}</div>${'WUBRG'.split('').map(c=>`<span class="seat">${pips(c)} ${CNAME[c]} ${tot[c]}</span>`).join('')}</div>
 <div class="card scroll"><table><thead><tr>${TH('col','c','Identidad','')}${TH('col','n','Mazos')}${TH('col','P','Veces jugado')}<th class="hide-s" style="width:30%"></th>${TH('col','wr','WR')}</tr></thead><tbody>
 ${rows.map(r=>`<tr class="click${r.c===selC?' sel':''}" data-col="${esc(r.c)}"><td>${pips(r.c)} ${esc(gname(r.c))}</td><td class="n">${r.n}</td><td class="n">${r.P}</td><td class="hide-s"><div class="bar"><i style="width:${r.P/maxP*100}%;background:var(--acc)"></i></div></td><td class="n">${pct(r.wr)}</td></tr>${r.c===selC?`<tr class="detrow"><td colspan="5">${colorDecks(S,r.c)}</td></tr>`:''}`).join('')}
 </tbody></table></div>`};
