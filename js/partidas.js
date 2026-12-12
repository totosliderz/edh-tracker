// EDH Tracker · Pestaña Partidas: historial paginado.
let gQ='',gN=50;
V.partidas=()=>{const q=gQ.toLowerCase();const all=scoped();
 const list=all.map((m,i)=>({m,n:i+1})).filter(({m})=>!q||m.seats.some(s=>s.p.toLowerCase().includes(q)||cmd(s.deck).toLowerCase().includes(q))||(m.note||'').toLowerCase().includes(q)).reverse();
 const shown=list.slice(0,gN);let cur=null,o='';shown.forEach(({m,n})=>{if(m.date!==cur){if(cur!==null)o+='</div>';cur=m.date;o+=`<div class="date-h">${fmtD(cur)}</div><div class="glist">`}
  const meta=[m.turns?`${m.turns} turnos`:'',m.dur?fmtDurL(m.dur):''].filter(Boolean).join(' · ');
  o+=`<div class="game"><div class="gnum">#${n}</div><div class="tags">${m.seats.map(s=>{const dk=deckBy(s.deck),w=s.p===m.winner;return`<div class="tag${w?' w':''}"><b>${w?'♛ ':''}${esc(s.p)}</b><span title="${esc(cmd(s.deck))}">${esc(cmd(s.deck))}${dk&&dk.owner!==s.p?` <span class="own">(de ${esc(dk.owner)})</span>`:''}</span></div>`}).join('')}</div><div class="gside"><button class="btn sm" data-edit="${m.id}">Editar</button><span class="note">${meta}</span></div>${m.note?`<p class="gnote">💬 ${esc(m.note)}</p>`:''}</div>`});
 if(cur!==null)o+='</div>';
 const more=list.length>shown.length?`<div class="row" style="justify-content:center;margin-top:16px"><button class="btn" id="gMore">Cargar 50 más</button><button class="btn" id="gAll">Cargar todas (${list.length})</button></div>`:'';
 return`<h2>Historial</h2><div class="row"><input id="gQ" placeholder="Filtrar por jugador, mazo o comentario" value="${esc(gQ)}"><span class="note">${list.length} partidas${list.length>shown.length?` · mostrando las ${shown.length} más recientes`:''}</span></div>${o||'<div class="card"><p>Sin partidas.</p></div>'}${more}`};
