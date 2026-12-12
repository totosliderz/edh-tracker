// EDH Tracker · Ajustes (engranaje junto a "Hecho por Toto"): conexión, UB/colores, respaldo y papelera.
let scanLog='';
const sdlg=document.getElementById('sdlg'),sBody=document.getElementById('sBody');
function drawSettings(){const trash=db.matches.filter(m=>m.deleted);
 sBody.innerHTML=`<p class="sub" style="margin:0 0 14px">${sb?'Conectado a la base de datos compartida: todo lo que se agrega o edita lo ven todos.':'Modo local: los datos viven solo en este navegador. Al poner las claves de Supabase en config.js, todos comparten los mismos datos.'} <span class="status">${sb?'En línea':'Local'}</span></p>
 <div class="grid">
 <div class="card"><h3>Universes Beyond y colores</h3><p class="note">Revisa cada commander en Scryfall: marca UB si la carta nació en un set UB, y completa colores donde falten. Tarda ~30 s.</p><button class="btn" id="scanAll">Detectar en todos los mazos</button><p class="note" id="scanMsg">${esc(scanLog)}</p></div>
 <div class="card"><h3>Exportar</h3><p class="note">Copia todo (partidas, mazos, jugadores) como JSON, de respaldo.</p><button class="btn" id="copyJ">Copiar JSON</button></div>
 ${sb?'':`<div class="card"><h3>Volver a la planilla</h3><p class="note">Descarta cambios locales y vuelve a las ${seed.matches.length} partidas importadas.</p><button class="btn" id="resetJ">Restaurar</button></div>`}
 </div>
 <section style="margin-top:20px"><h3>Papelera (${trash.length})</h3><p class="sub">Las partidas borradas quedan aquí y se pueden recuperar.</p>
 <div class="card">${trash.map(m=>`<div class="game"><span class="note">${fmtD(m.date)}</span><div>${m.seats.map(s=>`<span class="seat ${s.p===m.winner?'w':''}">${esc(s.p)}: ${esc(cmd(s.deck))}</span>`).join('')}</div><button class="btn sm" data-restore="${m.id}">Recuperar</button></div>`).join('')||'<p class="note">Vacía.</p>'}</div></section>`}
document.getElementById('setBtn').onclick=()=>{drawSettings();sdlg.showModal()};
document.getElementById('sClose').onclick=()=>sdlg.close();
sBody.addEventListener('click',async e=>{const t=e.target;
 const rs=t.closest('[data-restore]');if(rs){await safe(()=>store.setDeleted(+rs.dataset.restore,false));note('Partida recuperada');drawSettings();render();return}
 if(t.id==='copyJ'){navigator.clipboard.writeText(JSON.stringify(db)).then(()=>note('JSON copiado'),()=>note('No se pudo copiar'));return}
 if(t.id==='resetJ'){if(t.dataset.sure){localStorage.removeItem(KEY);await load();drawSettings();render()}else{t.dataset.sure=1;t.textContent='Toca otra vez para confirmar'}return}
 if(t.id==='scanAll'){t.disabled=true;const msg=document.getElementById('scanMsg');const changed=[],fail=[];
  for(const[i,d]of db.decks.entries()){msg.textContent=`Revisando ${i+1}/${db.decks.length}: ${d.commander}`;
   try{const r=await scry(d.commander);if(!r){fail.push(d.commander);continue}
    const nd={...d,ub:r.ub,colors:d.colors||r.colors};if(nd.ub!==d.ub||nd.colors!==d.colors){await store.saveDeck(nd);changed.push(`${d.commander}${nd.ub!==d.ub?(nd.ub?' → UB':' → no UB'):''}${nd.colors!==d.colors?' → '+nd.colors:''}`)}}
   catch(err){fail.push(d.commander)}}
  scanLog=`Listo. ${changed.length} cambios${changed.length?': '+changed.join(' · '):''}.${fail.length?` No encontrados en Scryfall: ${fail.join(', ')}.`:''}`;drawSettings();render()}
});
