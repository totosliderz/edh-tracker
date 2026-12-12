// EDH Tracker · Pestaña Mazos: tabla y detalle de cada mazo.
let dOwner='',dQ='',dMin=1,selD=null;
V.mazos=()=>{const S=stats(),q=dQ.toLowerCase();const ds=sortRows(S.decks.filter(d=>d.P>=dMin&&(!dOwner||d.owner===dOwner)&&(!q||d.commander.toLowerCase().includes(q))),'mazos');
 const owners=[...new Set(db.decks.map(d=>d.owner))].sort();
 return`<div class="elohead"><h2>Mazos</h2>${eloBtn()}</div><p class="sub">${eloReal?'ELO real del mazo: cada partida, en orden de fecha, el mazo ganador le gana a cada mazo de la mesa. Todos parten en 1500.':'ELO de mazo como en tu planilla: suavizado con 20 partidas al 25%.'}</p>
 <div class="row"><input id="dQ" placeholder="Buscar commander" value="${esc(dQ)}"><select id="dOwner"><option value="">Todos los dueños</option>${owners.map(o=>`<option ${o===dOwner?'selected':''}>${esc(o)}</option>`).join('')}</select>
 <select id="dMin">${[1,5,10,20].map(n=>`<option value="${n}" ${n===dMin?'selected':''}>Mín. ${n} partidas</option>`).join('')}<option value="0" ${dMin===0?'selected':''}>Incluir sin jugar</option></select><button class="btn sm" id="newDeck">+ Mazo</button><span class="note">${ds.length} mazos</span></div>
 <div class="card scroll"><table><thead><tr>${TH('mazos','rank','#')}${TH('mazos','commander','Commander','')}${TH('mazos','owner','Dueño','')}<th class="hide-s">Colores</th>${TH('mazos','elo','ELO')}${TH('mazos','P','P')}${TH('mazos','W','W')}${TH('mazos','wr','WR')}${TH('mazos','last','Última vez','n hide-s')}</tr></thead><tbody>
 ${ds.map(d=>`<tr class="click${d.id===selD?' sel':''}" data-d="${esc(d.id)}" id="row-${esc(rid(d.id))}"><td class="n">${d.rank??'–'}</td><td>${deckCell(d)}</td><td>${esc(d.owner)}</td><td class="hide-s">${pips(d.colors)}</td><td class="n">${d.elo?Math.round(d.elo):'–'} ${d.elo?`<span class="div ${d.div}">${d.div}</span>`:''}</td><td class="n">${d.P}</td><td class="n">${d.W}</td><td class="n">${pct(d.wr)}</td><td class="n hide-s">${d.last?fmtD(d.last):'–'}</td></tr>${d.id===selD?`<tr class="detrow"><td colspan="9">${deckDetail(S,d.id)}</td></tr>`:''}`).join('')}
 </tbody></table></div>`};
function deckDetail(S,id){const d=S.decks.find(x=>x.id===id);if(!d)return'';
 return`<div class="card" style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">
 ${artHTML(d.commander)}
 <div><h2>${parts(d.commander).map(esc).join('<br><span class="note" style="font-size:15px">y</span><br>')}</h2><p class="sub">${pips(d.colors)} ${esc(GUILDS[d.colors]||d.colors||'Sin colores')} · de ${esc(d.owner)}${d.ub?' · Universes Beyond':''}${d.retired?' · desarmado':''}</p>
 <p><b>${d.P}</b> partidas · <b>${d.W}</b> victorias · ${pct(d.wr)}${d.elo?` · ELO ${Math.round(d.elo)} (${d.div})`:''}</p>
 <p class="note">Pilotos: ${Object.entries(d.pilots).map(([p,n])=>`${esc(p)} (${n})`).join(', ')||'nadie aún'} · Última vez: ${d.last?fmtD(d.last)+' ('+daysAgo(d.last)+')':'nunca'}</p>
 ${d.list?(/^https?:/.test(d.list)?`<p><a href="${esc(d.list)}" target="_blank" rel="noopener">Ver lista</a></p>`:`<p class="note">Lista: ${esc(d.list)}</p>`):''}
 <div class="row"><button class="btn sm" data-editdeck="${esc(d.id)}">Editar mazo</button><button class="btn sm" id="closeD">Cerrar</button></div></div></div>`}
