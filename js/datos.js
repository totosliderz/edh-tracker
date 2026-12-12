// EDH Tracker · Pestaña Datos: papelera, respaldo JSON y herramientas.
let scanLog='';
V.datos=()=>{const trash=db.matches.filter(m=>m.deleted);
 return`<h2>Datos</h2><p class="sub">${sb?'Conectado a la base de datos compartida: todo lo que se agrega o edita lo ven todos.':'Modo local: los datos viven solo en este navegador. Al poner las claves de Supabase en config.js, todos comparten los mismos datos.'} <span class="status">${sb?'En línea':'Local'}</span></p>
 <div class="grid">
 <div class="card"><h3>Universes Beyond y colores</h3><p class="note">Revisa cada commander en Scryfall: marca UB si la carta nació en un set UB, y completa colores donde falten. Tarda ~30 s.</p><button class="btn" id="scanAll">Detectar en todos los mazos</button><p class="note" id="scanMsg">${esc(scanLog)}</p></div>
 <div class="card"><h3>Exportar</h3><p class="note">Copia todo (partidas, mazos, jugadores) como JSON, de respaldo.</p><button class="btn" id="copyJ">Copiar JSON</button></div>
 ${sb?'':`<div class="card"><h3>Volver a la planilla</h3><p class="note">Descarta cambios locales y vuelve a las ${seed.matches.length} partidas importadas.</p><button class="btn" id="resetJ">Restaurar</button></div>`}
 </div>
 <section><h3>Papelera (${trash.length})</h3><p class="sub">Las partidas borradas quedan aquí y se pueden recuperar.</p>
 <div class="card">${trash.map(m=>`<div class="game"><span class="note">${fmtD(m.date)}</span><div>${m.seats.map(s=>`<span class="seat ${s.p===m.winner?'w':''}">${esc(s.p)}: ${esc(cmd(s.deck))}</span>`).join('')}</div><button class="btn sm" data-restore="${m.id}">Recuperar</button></div>`).join('')||'<p class="note">Vacía.</p>'}</div></section>`};
