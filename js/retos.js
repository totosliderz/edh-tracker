// EDH Tracker · Pestaña Retos: sorteo, y agregar / editar / borrar retos.
let reto=null;
V.retos=()=>{const g=db.ideas.filter(i=>i.type==='General'),p=db.ideas.filter(i=>i.type==='Particular');
 const card=i=>`<div class="card retocard"><span class="lbl">${esc(i.type)}</span><h3>${esc(i.name||'Sin nombre')}</h3><p style="margin:6px 0 0">${esc(i.rule)}</p><button type="button" class="evedit" data-editreto="${i.id}" aria-label="Editar ${esc(i.name||'reto')}" title="Editar">✎</button></div>`;
 const rp=x=>x?`${esc(x.name||x.type)}: ${esc(x.rule)}`:'—';
 return`<h2>Retos de construcción</h2><p class="sub">Sortea una restricción general para la mesa y una particular extra. Toca ✎ para editar o borrar un reto.</p>
 <div class="row"><button class="btn pri" id="rollR"${g.length&&p.length?'':' disabled'}>Sortear reto</button><button class="btn" id="newReto">＋ Nuevo reto</button></div>
 ${reto?`<div class="card" style="margin-bottom:14px"><span class="lbl">Para todos</span><p class="reto">${rp(reto.g)}</p><span class="lbl" style="display:block;margin-top:12px">Extra particular</span><p class="reto">${rp(reto.p)}</p></div>`:''}
 <h3 style="margin:18px 0 10px">Generales</h3><div class="grid">${g.map(card).join('')||'<p class="note">Aún no hay.</p>'}</div><h3 style="margin:18px 0 10px">Particulares</h3><div class="grid">${p.map(card).join('')||'<p class="note">Aún no hay.</p>'}</div>`};

/* ventana de reto */
const rdlg=document.getElementById('rdlg');let retoEd=null;
const rFail=err=>{const m=String(err?.message||err);return/deleted_at|row-level|policy|0 rows|no rows|coerce/i.test(m)?'Falta correr el SQL nuevo de retos en Supabase.':'No se pudo guardar: '+m};
function openReto(id){retoEd=id?db.ideas.find(x=>x.id===id):null;const i=retoEd||{};
 document.getElementById('rTitle').textContent=retoEd?'Editar reto':'Nuevo reto';
 document.getElementById('rName').value=i.name||'';document.getElementById('rRule').value=i.rule||'';document.getElementById('rType').value=i.type||'General';
 document.getElementById('rMsg').textContent='';const del=document.getElementById('rDel');del.hidden=!retoEd;del.textContent='Borrar';delete del.dataset.sure;
 rdlg.showModal();document.getElementById(retoEd?'rRule':'rName').focus()}
document.getElementById('rCancel').onclick=()=>rdlg.close();
document.getElementById('rform').onsubmit=async e=>{e.preventDefault();const msg=document.getElementById('rMsg');
 const i={id:retoEd?.id,name:document.getElementById('rName').value.trim(),rule:document.getElementById('rRule').value.trim(),type:document.getElementById('rType').value};
 if(!i.rule){msg.textContent='Escribe la regla del reto.';return}
 try{await store.saveIdea(i);reto=null;rdlg.close();note('Reto guardado');render()}catch(err){console.error(err);msg.textContent=rFail(err)}};
document.getElementById('rDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='¿Seguro? Toca otra vez';return}
 try{await store.deleteIdea(retoEd.id);reto=null;rdlg.close();note('Reto borrado');render()}catch(err){console.error(err);document.getElementById('rMsg').textContent=rFail(err)}};
