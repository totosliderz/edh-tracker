// EDH Tracker · Pestaña Jugadores: perfil y biblioteca de cada jugador.
let selP=null,pendingP=null,selPD=null,pTab='stats';
const BOOK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5 2.5 2.5 0 0 0 6.5 24H19"/><path d="M8 7h7M8 11h5"/></svg>';
const STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
const ptabs=n=>`<div class="ptabs" role="tablist" aria-label="Perfil de ${esc(n)}"><button class="chip ${pTab==='stats'?'on':''}" data-ptab="stats" role="tab" aria-selected="${pTab==='stats'}">Estadísticas</button><button class="chip ${pTab==='lib'?'on':''}" data-ptab="lib" role="tab" aria-selected="${pTab==='lib'}">${BOOK}Biblioteca</button><a class="chip" href="wishlist.html?p=${encodeURIComponent(n)}" target="_blank" rel="noopener" title="Se abre en otra pestaña">${STAR}Wishlist</a></div>`;
const libHTML=n=>`<iframe class="libframe" src="library.html?p=${encodeURIComponent(n)}&embed=1" title="Biblioteca de mazos de ${esc(n)}"></iframe><p class="note"><a href="library.html?p=${encodeURIComponent(n)}" target="_blank" rel="noopener">Abrir la biblioteca de ${esc(n)} en pantalla completa</a></p>`;
V.jugadores=()=>{const S=stats();const gp=Object.fromEntries(S.players.map(p=>[p.name,p.P]));const names=[...db.players].sort((a,b)=>(gp[b]||0)-(gp[a]||0)||a.localeCompare(b,'es'));
 return`<h2>Jugadores</h2><div class="pnames">${names.map(n=>`<button class="chip ${n===selP?'on':''}" data-pp="${esc(n)}">${esc(n)}</button>`).join('')}</div>
 <section id="pdet">${selP?ptabs(selP)+(pTab==='lib'?libHTML(selP):playerDetail(S,selP)||`<p class="sub">${esc(selP)} todavía no tiene partidas.</p>`):'<p class="sub">Elige un jugador para ver su perfil: mazos, colores y enfrentamientos.</p>'}</section>`};
function playerDetail(S,name){const p=S.players.find(x=>x.name===name);if(!p)return'';
 const tot=Object.values(p.colors).reduce((a,b)=>a+b,0)||1;
 const own=sortRows(S.decks.filter(d=>d.owner===name),'own');
 const opp=sortRows(S.players.filter(o=>o.name!==name).map(o=>{const a=S.h2h[name+'|'+o.name],b=S.h2h[o.name+'|'+name];return a?{o:o.name,g:a.g,w:a.w,l:b.w}:null}).filter(Boolean),'opp');
 const pm=S.M.filter(m=>m.seats.some(s=>s.p===name)),last=pm[pm.length-1],lastDeck=last&&deckBy(last.seats.find(s=>s.p===name).deck);
 return`<h2>${esc(name)}</h2><p class="sub">Racha máxima ${p.best}.${p.borrowed?` Jugó ${p.borrowed} ${p.borrowed===1?'vez':'veces'} con mazo prestado.`:''}</p>
 ${medalsHTML(S,name)}
 <div class="grid" style="margin-bottom:14px">
  <div class="card"><div class="lbl">Partidas · victorias</div><div class="big">${p.P} · ${p.W}</div><span class="note">${pct(p.wr)} de winrate</span></div>
  <div class="card"><div class="lbl">Última partida</div><div class="big">${last?esc(daysAgo(last.date)):'–'}</div><span class="note">${last?fmtD(last.date):''}${last?(last.winner===name?' · la ganó':' · la perdió'):''}</span></div>
  <div class="card"><div class="lbl">Último mazo</div><b style="display:block;font-size:18px;margin-top:4px">${lastDeck?esc(short(lastDeck.commander)):'–'}</b><span class="note">${lastDeck?pips(lastDeck.colors):''}${lastDeck&&lastDeck.owner!==name?' · de '+esc(lastDeck.owner):''}</span></div>
 </div>
 <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
 <div class="card"><h3>Colores que juega</h3><p class="note">Cada partida suma los colores de la identidad del mazo.</p>
  <div class="bar" style="height:22px;margin:10px 0">${'WUBRG'.split('').map(c=>`<i style="width:${p.colors[c]/tot*100}%;background:${COL[c]}" data-tip="${CNAME[c]}: ${p.colors[c]}"></i>`).join('')}</div>
  ${'WUBRG'.split('').map(c=>`<span class="seat">${pips(c)} ${CNAME[c]} ${Math.round(p.colors[c]/tot*100)}%</span>`).join('')}</div>
 <div class="card scroll"><h3>Contra cada rival</h3><table><thead><tr>${TH('opp','o','Rival','')}${TH('opp','g','Mesas')}${TH('opp','w','Gana '+esc(name))}${TH('opp','l','Gana rival')}</tr></thead><tbody>${opp.map(r=>`<tr><td>${esc(r.o)}</td><td class="n">${r.g}</td><td class="n">${r.w}</td><td class="n">${r.l}</td></tr>`).join('')}</tbody></table></div>
 </div>
 <div class="card scroll" style="margin-top:14px"><h3>Sus mazos (${own.length})</h3><table><thead><tr>${TH('own','commander','Commander','')}<th class="hide-s">Colores</th>${TH('own','P','P')}${TH('own','W','W')}${TH('own','wr','WR')}${TH('own','last','Última vez')}</tr></thead><tbody>${own.map(d=>`<tr class="click${d.id===selPD?' sel':''}" data-pd="${esc(d.id)}"><td>${deckCell(d)}${d.retired?' <span class="own">desarmado</span>':''}</td><td class="hide-s">${pips(d.colors)}</td><td class="n">${d.P}</td><td class="n">${d.W}</td><td class="n">${pct(d.wr)}</td><td class="n">${d.last?fmtD(d.last):'–'}</td></tr>${d.id===selPD?`<tr class="detrow"><td colspan="6">${deckDetail(S,d.id)}</td></tr>`:''}`).join('')}</tbody></table></div>
 ${logrosHTML(name)}`}

/* el título dice con qué mazo o junto a quién se ganó (se omite si solo repite el nombre del jugador) */
const medalWho=(b,name)=>{const t=String(b).replace(/<[^>]*>/g,'').trim();return t&&t!==esc(name)?`<small class="ldet">${b}</small>`:''};
const NEG=/Peor racha|Sequía|Sin corona|maldito|polvo|Alergia/;
function medalsHTML(S,name){const ms=medals(S,name);if(!ms.length)return'';
 return`<div class="medals" aria-label="Medallas de ${esc(name)}">${ms.map(x=>`<div class="medal${NEG.test(x.l)?' neg':''}"><span class="mico" aria-hidden="true">${NEG.test(x.l)?'🥀':x.l.includes('🔥')?'🔥':'🏅'}</span><span><b>${medalName(x.l).replace(' 🔥','')}</b>${medalWho(x.b,name)}<small>${x.n}</small></span></div>`).join('')}</div>`}
