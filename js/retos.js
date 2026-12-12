// EDH Tracker · Pestaña Retos.
let reto=null;
V.retos=()=>{const g=db.ideas.filter(i=>i.type==='General'),p=db.ideas.filter(i=>i.type==='Particular');
 const card=i=>`<div class="card"><span class="lbl">${esc(i.type)}</span><h3>${esc(i.name||'Sin nombre')}</h3><p style="margin:6px 0 0">${esc(i.rule)}</p></div>`;
 return`<h2>Retos de construcción</h2><p class="sub">Tus ideas de la hoja "Ideas". Sortea una restricción general para la mesa y una particular extra.</p>
 <div class="row"><button class="btn pri" id="rollR">Sortear reto</button></div>
 ${reto?`<div class="card" style="margin-bottom:14px"><span class="lbl">Para todos</span><p class="reto">${esc(reto.g.name)}: ${esc(reto.g.rule)}</p><span class="lbl" style="display:block;margin-top:12px">Extra particular</span><p class="reto">${esc(reto.p.name||'Particular')}: ${esc(reto.p.rule)}</p></div>`:''}
 <h3 style="margin:18px 0 10px">Generales</h3><div class="grid">${g.map(card).join('')}</div><h3 style="margin:18px 0 10px">Particulares</h3><div class="grid">${p.map(card).join('')}</div>`};
