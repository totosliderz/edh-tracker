// EDH Tracker · Paseos (filtro global), tema claro/oscuro, versión e inicio. Va al final.
/* ================= paseos ================= */
const GLOBE='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>',FLAG='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
const evBtn=document.getElementById('evBtn'),evMenu=document.getElementById('evMenu'),evBar=document.getElementById('evBar');
const fmtRange=e=>{const a=fmtD(e.start),b=fmtD(e.end);return a===b?a:`${a.replace(/\/\d{4}$/,'')} – ${b}`};
function paintEvent(){const e=curEvent();if(evSel&&!e&&db.events&&db.events.length)evSel=null;
 evBtn.innerHTML=e?`${FLAG}<span>${esc(e.name)}</span>`:`${GLOBE}<span>Global</span>`;evBtn.classList.toggle('on',!!e);
 evBar.hidden=!e;evBar.innerHTML=e?`<span>Solo partidas de ${esc(e.name)} · ${fmtRange(e)}</span><button type="button" data-evpick="0">Ver todo</button>`:''}
let evForm=null;
function drawEvMenu(){const evs=db.events||[];
 if(evForm){const f=evForm;evMenu.innerHTML=`<form class="dlg" id="evF" style="padding:10px;gap:10px"><h3>${f.id?'Editar paseo':'Nuevo paseo'}</h3>
  <input id="evName" placeholder="Nombre (ej: #4 GP ...)" value="${esc(f.name||'')}" required>
  <label class="lbl">Desde<input type="date" id="evStart" value="${esc(f.start||'')}" required style="width:100%"></label>
  <label class="lbl">Hasta<input type="date" id="evEnd" value="${esc(f.end||'')}" required style="width:100%"></label>
  <p class="note" id="evMsg" style="margin:0"></p>
  <div class="row" style="margin:0;justify-content:flex-end"><button type="button" class="btn sm" id="evCancel">Cancelar</button><button class="btn sm pri">Guardar</button></div></form>`;
  document.getElementById('evName').focus();return}
 const cnt=e=>active().filter(m=>m.date>=e.start&&m.date<=e.end).length;
 evMenu.innerHTML=`<button type="button" class="evitem ${!evSel?'on':''}" data-evpick="0">${GLOBE}<span class="grow">Global<small>Todas las partidas (${active().length})</small></span></button><div class="evsep"></div>
 ${evs.map(e=>`<div class="evitem ${e.id===evSel?'on':''}" data-evpick="${e.id}" role="button" tabindex="0">${FLAG}<span class="grow">${esc(e.name)}<small>${fmtRange(e)} · ${cnt(e)} partidas</small></span><button type="button" class="evedit" data-evedit="${e.id}" aria-label="Editar ${esc(e.name)}">✎</button></div>`).join('')||'<p class="note" style="padding:8px">Aún no hay paseos.</p>'}
 <div class="evsep"></div><button type="button" class="evitem" data-evnew="1" style="color:var(--acc)"><span class="grow">＋ Nuevo paseo</span></button>
 ${db.events===null?'<p class="note" style="padding:6px 8px;margin:0">Falta crear la tabla de paseos en Supabase.</p>':''}`}
const openEv=o=>{evMenu.hidden=!o;evBtn.setAttribute('aria-expanded',o);if(o){evForm=null;drawEvMenu()}};
evBtn.onclick=e=>{e.stopPropagation();openEv(evMenu.hidden)};
document.addEventListener('click',e=>{if(!evMenu.hidden&&!e.target.closest('.evwrap'))openEv(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!evMenu.hidden)openEv(false)});
const pickEvent=id=>{evSel=id||null;try{localStorage.setItem('edh-event',evSel||'')}catch(e){}selP=null;selD=null;selPD=null;selC=null;paintEvent();openEv(false);render()};
evBar.addEventListener('click',e=>{if(e.target.closest('[data-evpick]'))pickEvent(0)});
evMenu.addEventListener('click',e=>{e.stopPropagation();
 const ed=e.target.closest('[data-evedit]');if(ed){evForm={...db.events.find(x=>x.id===+ed.dataset.evedit)};drawEvMenu();return}
 if(e.target.closest('[data-evnew]')){evForm={};drawEvMenu();return}
 if(e.target.id==='evCancel'){evForm=null;drawEvMenu();return}
 const pk=e.target.closest('[data-evpick]');if(pk)pickEvent(+pk.dataset.evpick)});
evMenu.addEventListener('keydown',e=>{const pk=e.target.closest('[data-evpick]');if(pk&&(e.key==='Enter'||e.key===' ')&&e.target===pk){e.preventDefault();pickEvent(+pk.dataset.evpick)}});
evMenu.addEventListener('submit',async e=>{e.preventDefault();const m=document.getElementById('evMsg');
 const ev={id:evForm.id,name:document.getElementById('evName').value.trim(),start:document.getElementById('evStart').value,end:document.getElementById('evEnd').value};
 if(!ev.name||!ev.start||!ev.end){m.textContent='Completa nombre y fechas.';return}if(ev.end<ev.start){m.textContent='La fecha final es antes que la inicial.';return}
 try{const saved=await store.saveEvent(ev);evForm=null;note('Paseo guardado');pickEvent(saved.id)}catch(err){m.textContent=db.events===null?'Falta crear la tabla de paseos en Supabase.':'No se pudo guardar: '+(err.message||err)}});

/* ================= tema claro / oscuro ================= */
const themeBtn=document.getElementById('themeBtn');
const curTheme=()=>document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
const paintTheme=()=>{const d=curTheme()==='dark';themeBtn.textContent=d?'☀':'☾';themeBtn.setAttribute('aria-label',d?'Cambiar a modo claro':'Cambiar a modo oscuro')};
try{const t=localStorage.getItem('edh-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}
paintTheme();
themeBtn.onclick=()=>{const t=curTheme()==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('edh-theme',t)}catch(e){}paintTheme();render()};

/* ================= versión e historial ================= */
const VER=window.EDH_VERSION||'dev';
document.getElementById('verBtn').textContent='v'+VER;
const cdlg=document.getElementById('cdlg');
document.getElementById('cClose').onclick=()=>cdlg.close();
/* ajustes e historial se cierran al tocar afuera de la ventana */
[cdlg,sdlg].forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
document.getElementById('verBtn').onclick=async()=>{cdlg.showModal();const box=document.getElementById('clog');
 try{const r=await fetch('CAMBIOS.md',{cache:'no-cache'});if(!r.ok)throw 0;const lines=(await r.text()).split(/\r?\n/);
  let o='',open=false;for(const l of lines){if(l.startsWith('## ')){if(open)o+='</ul>';o+=`<h3>${esc(l.slice(3))}</h3><ul>`;open=true}else if(l.startsWith('- ')&&open)o+=`<li>${esc(l.slice(2))}</li>`}
  if(open)o+='</ul>';box.innerHTML=o||'<p class="note">Todavía no hay versiones registradas.</p>'}
 catch(e){box.innerHTML=`<p class="note">Versión actual: v${esc(VER)}. El historial completo está en CAMBIOS.md del repositorio.</p>`}};

/* ================= inicio ================= */
(async()=>{
 paintEvent();
 try{await load()}catch(e){console.error(e);note('No se pudo conectar a la base de datos: '+(e.message||e),0);if(sb)return}
 paintEvent();render();
 cargarTipos(); // tipos de commander para los logros (artefacto, encantamiento…)
})();
