// EDH Tracker · Wishlist de un jugador (wishlist.html?p=Nombre, y &d=id para partir en un mazo).
// Página aparte: no comparte variables con los scripts de index.html.
(()=>{
const CFG=window.EDH_CONFIG||{};
const sb=(CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase)?window.supabase.createClient(CFG.supabaseUrl.trim().replace(/\/(rest\/v1)?\/?$/,''),CFG.supabaseKey.trim()):null;
const PRECIOS='https://raw.githubusercontent.com/totosliderz/edh-tracker/precios/ck.json'; // lo arma a diario .github/workflows/precios-ck.yml
const QS=new URLSearchParams(location.search),P=(QS.get('p')||'').trim(),KEY='edh-wishlist-'+P;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const low=s=>String(s||'').trim().toLowerCase();
const plano=s=>low(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’`]/g,"'");
const img=(n,v)=>'https://api.scryfall.com/cards/named?fuzzy='+encodeURIComponent(String(n).split(' // ')[0])+'&format=image&version='+v;
const money=v=>'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fecha=d=>{const[y,m,dd]=String(d).slice(0,10).split('-');return`${+dd}/${+m}/${y}`};
const mostrar=t=>{$('wSub').textContent=t;$('wSub').hidden=!t};

let items=[],decks=[],lib=null,nuevas=[]; // nuevas: agregadas en esta visita, quedan arriba hasta que se reordena

/* ================= mazos ================= */
// Junta los de la Biblioteca (traen lista de cartas) con los del tracker que no estén ahí.
const llave=s=>plano(s).replace(/^the\s+/,'').split(',')[0].trim();
const partes=c=>String(c).split(/\s*(?:\/\/?|&|\+)\s*/).map(llave).filter(Boolean);
const linkOk=u=>/^https?:\/\//i.test(u||'')?u:'';
function armarMazos(L,estado,tracker){
 const out=[],usado=new Set(),st=estado.st||{},mira=estado.t||{};
 for(const d of L){
  const ks=new Set((d.cmd||[]).map(llave)),t=tracker.find(x=>!usado.has(x.id)&&partes(x.commander).some(k=>ks.has(k)));
  if(t)usado.add(t.id);
  const sec=(d.sec||[]).filter(s=>s[0]!=='Sideboard'),n=sec.reduce((a,s)=>a+s[1].reduce((b,c)=>b+c[0],0),0);
  const s=st[d.id]||(t&&t.retired?'retired':n>=99?'shelf':'new');
  out.push({id:d.id,alt:t&&t.id,name:d.name,cmd:(d.cmd||[])[0]||d.name,
   url:linkOk(d.url)||(/^a\d+$/.test(d.id)?'https://archidekt.com/decks/'+d.id.slice(1):'https://moxfield.com/decks/'+encodeURIComponent(d.id)),
   cards:sec.filter(x=>x[0]!=='Commander').flatMap(x=>x[1].map(c=>c[1])),mira:mira[d.id]||[],off:s==='retired'||s==='hidden',wip:s==='new'})}
 for(const t of tracker)if(!usado.has(t.id))out.push({id:t.id,name:t.commander,cmd:t.commander.split(/ & | \/ /)[0],url:linkOk(t.list_url),cards:[],mira:[],off:!!t.retired});
 return out.sort((a,b)=>a.name.localeCompare(b.name,'es'))}
const mazo=id=>decks.find(d=>d.id===id||d.alt===id);
const sitio=d=>/archidekt/i.test(d.url)?'Archidekt':/moxfield/i.test(d.url)?'Moxfield':'la lista';
const enMazo=(d,n)=>d&&n&&d.cards.find(c=>plano(c)===plano(n)||plano(c.split(' // ')[0])===plano(n));

/* ================= guardar ================= */
const T='wishlist';
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(items))}catch(e){}};
async function crear(row){
 if(sb){const r=await sb.from(T).insert({player:P,...row}).select().single();if(r.error)throw r.error;items.push(r.data)}
 else{items.push({id:Date.now(),player:P,created_at:new Date().toISOString(),...row});local()}}
async function cambiar(id,row){
 if(sb){const r=await sb.from(T).update(row).eq('id',id).select().single();if(r.error)throw r.error}
 Object.assign(items.find(x=>x.id===id),row);if(!sb)local()}
// Varias de una vez, en una sola consulta
async function crearVarias(rows){
 if(sb){const r=await sb.from(T).insert(rows.map(x=>({player:P,...x}))).select();if(r.error)throw r.error;const n=r.data.sort((a,b)=>a.id-b.id);items.push(...n);return n}
 const b=Date.now(),n=rows.map((x,i)=>({id:b+i,player:P,created_at:new Date().toISOString(),...x}));items.push(...n);local();return n}
async function cambiarVarias(ids,row){
 if(sb){const r=await sb.from(T).update(row).in('id',ids);if(r.error)throw r.error}
 for(const x of items)if(ids.includes(x.id))Object.assign(x,row);if(!sb)local()}
const activos=()=>items.filter(x=>!x.bought_at&&!x.deleted_at);

/* ================= precios ================= */
// Card Kingdom (archivo diario). Si una carta no está ahí, referencia TCGplayer desde Scryfall, siempre rotulada.
let ck=null,ckFecha='';const ref=new Map(),cola=[];let andando=false;
function precio(q){ // q = nombre de carta, o fila de la wishlist (respeta la versión elegida)
 if(typeof q!=='string'){if(q.version)return precioVer(q);q=q.card}
 const k=low(q),x=ck&&(ck[k]||ck[k.split(' // ')[0]]);
 if(x)return{p:x[0],src:'ck',set:x[1],foil:!!x[3],antes:x[4]||0,u:linkCK(x[2],q)};
 return ref.get(k)||null}
const linkCK=(l,n)=>l?'https://mtgjson.com/links/'+l:'https://www.cardkingdom.com/catalog/search?filter%5Bname%5D='+encodeURIComponent(n);
/* versiones: w.version = "id de Scryfall:acabado"; vacío = la más barata de cada día. Los archivos por grupo los arma .github/precios-ck.mjs */
const grupoDe=n=>{let h=0;for(let i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))|0;return((h>>>0)%256).toString(16).padStart(2,'0')};
const ACAB=['','Foil','Foil etched'],vers=new Map();let sets={};
async function bajarVer(card){const g=grupoDe(low(card));if(vers.get(g))return;
 try{const r=await fetch(PRECIOS.replace('ck.json','v/'+g+'.json'));if(!r.ok)throw 0;vers.set(g,await r.json())}catch(e){vers.set(g,null)}}
async function bajarSets(){if(Object.keys(sets).length)return;try{const r=await fetch(PRECIOS.replace('ck.json','sets.json'));if(r.ok)sets=await r.json()}catch(e){}}
const listaVer=card=>((vers.get(grupoDe(low(card)))||{})[low(card)]||[]).map(x=>({id:x[0]+':'+x[1],sid:x[0],fin:x[1],set:x[2],num:x[3],p:x[4],l:x[5],antes:x[6]||0,dia:x[7]||''}));
function precioVer(w){if(!vers.has(grupoDe(low(w.card))))return null;
 const v=listaVer(w.card).find(x=>x.id===w.version);return v?{p:v.p,src:'ck',set:v.set,foil:v.fin>0,antes:v.antes,dia:v.dia,fija:1,u:linkCK(v.l,w.card)}:{p:0,src:'ck'}}
async function cargarVersiones(){const f=activos().filter(w=>w.version);if(!f.length)return;await Promise.all([...new Map(f.map(w=>[grupoDe(low(w.card)),w.card])).values()].map(bajarVer));refrescar()}
const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function buscarRef(){
 for(const x of activos()){const k=low(x.card);if(!x.version&&!precio(x.card)&&!cola.includes(k))cola.push(k)}
 if(andando)return;andando=true;let fallas=0;
 while(cola.length){const k=cola[0];
  try{const r=await fetch('https://api.scryfall.com/cards/search?order=usd&dir=asc&unique=prints&q='+encodeURIComponent(`!"${k}" -is:digital`));
   if(!r.ok&&r.status!==404)throw 0;
   const c=r.ok&&((await r.json()).data||[]).find(c=>c.prices&&c.prices.usd);
   ref.set(k,c?{p:+c.prices.usd,src:'tcg',set:String(c.set||'').toUpperCase(),u:linkOk((c.purchase_uris||{}).tcgplayer)||linkOk(c.scryfall_uri)}:{p:0});fallas=0}
  catch(e){ // Scryfall corta si se consulta muy seguido: espera y reintenta la misma carta
   if(++fallas<4){await espera(20000);continue}
   ref.set(k,{p:0});fallas=0}
  cola.shift();refrescar();await espera(600)}
 andando=false}
async function cargarPrecios(){
 try{const r=await fetch(PRECIOS);if(!r.ok)throw 0;const j=await r.json();ck=j.c;ckFecha=j.fecha}catch(e){ck=null}
 refrescar();buscarRef();cargarFotosCK()}
function precioHTML(n){const x=precio(n);
 if(!x)return'<small>buscando precio…</small>';
 if(!x.p)return'<small>sin precio</small>';
 return`<a href="${esc(x.u)}" target="_blank" rel="noopener" title="${x.fija?'Versión elegida':'Versión más barata'}: ${esc(x.set)}">${money(x.p)}<small class="${x.src}">${x.src==='ck'?'Card Kingdom':'ref. TCGplayer'} · ${esc(x.set)}${x.foil?' foil':''}${x.fija?' · elegida':''}</small>${x.dia?`<small>al ${fecha(x.dia)}</small>`:''}</a>`}
// Cambio en 30 días de la misma versión: null = sin dato. Menos de 5% se muestra como "=".
const cambio=n=>{const x=precio(n);return x&&x.p&&x.antes?(x.p-x.antes)/x.antes:null};
function tendHTML(n){const c=cambio(n);if(c===null)return'';const igual=Math.abs(c)<.05,x=precio(n),pc=Math.round(Math.abs(c)*100)+'%';
 return`<span class="wten ${igual?'':c>0?'sube':'baja'}" title="Hace 30 días: ${money(x.antes)}" aria-label="${igual?'Precio estable':(c>0?'Subió ':'Bajó ')+pc} en 30 días">${igual?'=':(c>0?'▲ ':'▼ ')+pc}</span>`}
const suma=arr=>arr.reduce((a,x)=>a+((precio(x)||{}).p||0),0);

/* ================= datos de cada carta ================= */
// Foto, tipo, coste y colores, en grupos de 75 por consulta para que Scryfall no corte por exceso.
const datos=new Map(),frente=n=>plano(String(n).split(' // ')[0]),dato=n=>datos.get(frente(n))||{};
let fallasD=0;
function anotar(c){const f=(c.card_faces||[])[0]||{},u=c.image_uris||f.image_uris||{};
 datos.set(frente(c.name),{small:u.small,normal:u.normal,tipo:c.type_line||f.type_line||'',cmc:c.cmc??f.cmc??null,col:'WUBRG'.split('').filter(k=>(c.color_identity||[]).includes(k)).join('')||'C'})}
async function cargarDatos(){
 const n=new Map();for(const x of items)if(!datos.has(frente(x.card)))n.set(frente(x.card),x.card.split(' // ')[0]);
 const todo=[...n];let falla=false;
 for(let i=0;i<todo.length;i+=75){const g=todo.slice(i,i+75);
  try{const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:g.map(x=>({name:x[1]}))})});
   if(!r.ok)throw 0;
   for(const c of(await r.json()).data||[])anotar(c);
   for(const[k]of g)if(!datos.has(k))datos.set(k,{})}
  catch(e){falla=true}}
 if(todo.length)refrescar();
 if(falla&&++fallasD<4)setTimeout(cargarDatos,20000);else if(!falla)fallasD=0}

// Foto de la edición más barata, para que la imagen calce con el precio que se muestra
const fotosCK=new Map(),claveCK=n=>{const x=precio(n);return x&&x.src==='ck'&&x.set?frente(n)+'|'+x.set:''};
async function cargarFotosCK(){
 const m=new Map();for(const w of items)if(!w.version){const k=claveCK(w.card);if(k&&!fotosCK.has(k))m.set(k,{name:w.card.split(' // ')[0],set:k.split('|')[1].toLowerCase()})}
 const todo=[...m];if(!todo.length)return;
 for(let i=0;i<todo.length;i+=75){const g=todo.slice(i,i+75);for(const[k]of g)fotosCK.set(k,null);
  try{const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:g.map(x=>x[1])})});if(!r.ok)throw 0;
   for(const c of(await r.json()).data||[]){const u=c.image_uris||((c.card_faces||[])[0]||{}).image_uris;if(u)fotosCK.set(frente(c.name)+'|'+c.set.toUpperCase(),{small:u.small,normal:u.normal})}}catch(e){}}
 refrescar()}
const fotoSid=(s,v)=>`https://cards.scryfall.io/${v}/front/${s[0]}/${s[1]}/${s}.jpg`;
const fotoDe=(w,v)=>w.version?fotoSid(w.version.split(':')[0],v):(fotosCK.get(claveCK(w.card))||{})[v]||dato(w.card)[v]||(datos.has(frente(w.card))?img(w.card,v):'');

/* ================= tabla ================= */
const nomMazo=x=>x.deck_id?(mazo(x.deck_id)||{}).name||x.deck_name||'Mazo sin nombre':'';
const dia=d=>d?new Date(d).toLocaleDateString('es-CL',{day:'numeric',month:'numeric',year:'numeric'}).replace(/-/g,'/'):'–';
const pips=c=>`<span class="pips" title="${esc(c)}">${c.split('').map(x=>`<i class="pip" style="background:var(--m${x})"></i>`).join('')}</span>`;
const fotoHTML=w=>{const s=fotoDe(w,'small');return s?`<button type="button" class="wfoto" data-zoom="${w.id}" data-peek="${esc(w.card)}" data-src="${esc(fotoDe(w,'normal'))}" aria-label="Ver ${esc(w.card)} en grande"><img alt="" loading="lazy" src="${esc(s)}" onerror="this.style.visibility='hidden'"></button>`:'<span class="wfoto"></span>'};
// v = valor para ordenar (null va al final) · h = contenido · auto = se llena solo según la carta
const COLS={
 foto:{t:'Foto',auto:1,h:w=>fotoHTML(w)},
 carta:{t:'Carta',v:w=>plano(w.card),h:w=>`<input data-c="card" value="${esc(w.card)}" aria-label="Carta" autocomplete="off" spellcheck="false">${enMazo(mazo(w.deck_id),w.card)?'<span class="wtag">Ya está en el mazo</span>':''}`},
 prio:{t:'Prioridad',tc:'Prio',desc:1,v:w=>({low:1,mid:2,high:3})[w.priority]||null,h:w=>`<select data-c="prio" data-v="${esc(w.priority||'')}" aria-label="Prioridad de ${esc(w.card)}">${[['','–'],['high','High'],['mid','Mid'],['low','Low']].map(([k,x])=>`<option value="${k}"${(w.priority||'')===k?' selected':''}>${x}</option>`).join('')}</select>`},
 tipo:{t:'Tipo',auto:1,v:w=>dato(w.card).tipo||null,h:w=>esc(dato(w.card).tipo||'')},
 cmc:{t:'CMC',auto:1,n:1,v:w=>dato(w.card).cmc??null,h:w=>dato(w.card).cmc??''},
 color:{t:'Color',auto:1,v:w=>{const c=dato(w.card).col;return c?(c==='C'?'9':c.length+[...c].map(x=>'WUBRG'.indexOf(x)).join('')):null},h:w=>dato(w.card).col?pips(dato(w.card).col):''},
 precio:{t:'Precio',auto:1,n:1,desc:1,v:w=>(precio(w)||{}).p||null,h:w=>`<div class="wprice">${precioHTML(w)}${tendHTML(w)}</div>`},
 tend:{t:'Tendencia',auto:1,n:1,desc:1,v:w=>cambio(w),h:w=>tendHTML(w)},
 mazo:{t:'Mazo',v:w=>plano(nomMazo(w))||null,h:w=>{const d=mazo(w.deck_id);
  return`<div class="wmz"><select data-c="deck" aria-label="Mazo para ${esc(w.card)}">${opciones(w,d)}</select>${d&&d.url?`<a href="${esc(d.url)}" target="_blank" rel="noopener" title="Abrir en ${sitio(d)}" aria-label="Abrir ${esc(d.name)} en ${sitio(d)}">↗</a>`:''}</div>`}},
 sale:{t:'Reemplaza a',v:w=>plano(w.replaces)||null,h:w=>`<input data-c="rep" value="${esc(w.replaces||'')}" placeholder="${w.deck_id?'Opcional':'Elige un mazo'}" ${w.deck_id?'':'disabled'} aria-label="Carta que reemplaza ${esc(w.card)}" autocomplete="off" spellcheck="false">`},
 fecha:{t:'Agregada',n:1,desc:1,v:w=>Date.parse(w.created_at)||null,h:w=>dia(w.created_at)}};
const guardado=(k,def)=>{try{return JSON.parse(localStorage.getItem(k))||def}catch(e){return def}};
const recordar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let cols=guardado('edh-wishlist-cols',[]).filter(c=>COLS[c]);cols=[...new Set(cols)];
// las columnas nuevas entran en su lugar aunque ya haya un orden guardado
Object.keys(COLS).forEach((k,i,o)=>{if(!cols.includes(k))cols.splice(i?cols.indexOf(o[i-1])+1:0,0,k)});
let orden=guardado('edh-wishlist-orden',{k:'fecha',d:-1});if(!COLS[orden.k]||!COLS[orden.k].v)orden={k:'fecha',d:-1};

function opciones(w,d){
 const o=x=>`<option value="${esc(x.id)}"${d===x?' selected':''}>${esc(x.name)}</option>`,gr=(t,a)=>a.length?`<optgroup label="${t}">${a.map(o).join('')}</optgroup>`:'';
 return`<option value="">Sin mazo</option>${w.deck_id&&!d?`<option value="${esc(w.deck_id)}" selected>${esc(nomMazo(w))}</option>`:''}`+gr('Armados',decks.filter(x=>!x.off&&!x.wip))+gr('En construcción',decks.filter(x=>!x.off&&x.wip))+gr('Desarmados',decks.filter(x=>x.off))}
function visibles(){
 const q=plano($('fTxt').value),v=COLS[orden.k].v;
 return activos().filter(w=>nuevas.includes(w.id)||!q||[w.card,w.replaces,nomMazo(w),dato(w.card).tipo].some(s=>plano(s).includes(q)))
 .sort((x,y)=>{const a=nuevas.indexOf(x.id),b=nuevas.indexOf(y.id);if(a>=0||b>=0)return a<0?1:b<0?-1:a-b;
  const m=v(x),n=v(y);if(m===null||n===null)return(m===null)-(n===null)||x.card.localeCompare(y.card);
  return(m<n?-1:m>n?1:0)*orden.d||x.card.localeCompare(y.card)})}
const celda=(k,h)=>`<td class="c-${k}${COLS[k].n?' n':''}" data-k="${k}">${h}</td>`;
const fila=w=>`<tr data-id="${w.id}">${cols.map(k=>celda(k,COLS[k].h(w))).join('')}<td><div class="wacc"><button type="button" class="wok" data-ok title="Ya la compré" aria-label="Ya compré ${esc(w.card)}">✓</button><button type="button" class="wx" data-del title="Quitar sin comprar" aria-label="Quitar ${esc(w.card)}">✕</button></div></td></tr>`;
function pintar(){
 const r=visibles(),txt=($('wNew')||{}).value||'';
 $('wList').innerHTML=`<table><thead><tr>${cols.map(k=>`<th data-col="${k}" class="${COLS[k].n?'n':''}"${orden.k===k?` aria-sort="${orden.d>0?'ascending':'descending'}"`:''} title="${COLS[k].v?'Clic para ordenar, arrastra para mover':'Arrastra para mover'}"><button type="button">${COLS[k].tc?`<span class="lg-t">${COLS[k].t}</span><span class="sm-t">${COLS[k].tc}</span>`:COLS[k].t}${orden.k===k?(orden.d>0?' ▲':' ▼'):''}</button></th>`).join('')}<th></th></tr></thead><tbody>
  <tr class="wnueva">${cols.map(k=>celda(k,k==='carta'?`<input id="wNew" data-c="new" value="${esc(txt)}" placeholder="+ Agregar carta" aria-label="Agregar carta" autocomplete="off" spellcheck="false">`:'')).join('')}<td><div class="wacc"><button type="button" class="btn sm" data-new>Agregar</button></div></td></tr>
  ${r.map(fila).join('')}</tbody></table>${r.length?'':`<p class="wempty">${activos().length?'Ninguna carta coincide con la búsqueda.':'La wishlist está vacía. Escribe arriba el nombre de una carta.'}</p>`}`;
 resumen();historial()}
function resumen(){
 const n=activos().length,r=visibles(),tot=suma(r),falta=activos().some(x=>(precio(x)||{}).src!=='ck');
 $('wCopy').hidden=$('wBarato').hidden=!n;$('wSub').hidden=false;
 $('wSub').textContent=n?`${r.length<n?r.length+' de ':''}${n} carta${n===1?'':'s'} por comprar${tot?` · ${money(tot)} en total`:''}`:'Cartas que quieres comprar.';
 $('wFoot').innerHTML=(n?`Precios en dólares de la versión más barata, salvo donde elegiste una${ck?`, Card Kingdom al ${fecha(ckFecha)}`:''}. No indican si hay stock.${r.some(x=>cambio(x)!==null)?' Tendencia: cambio en 30 días de esa misma versión.':''}${falta?' Las que dicen “ref. TCGplayer” no tienen precio de Card Kingdom por ahora.':''}`:'')
  +(lib&&lib.synced_at?` Listas de mazos leídas el ${fecha(lib.synced_at)}; se actualizan en la <a href="library.html?p=${encodeURIComponent(P)}">Biblioteca</a>.`:'')}
// Repinta sin interrumpir: si se está escribiendo en la tabla, solo toca las celdas que se llenan solas.
function refrescar(){
 const a=document.activeElement;
 if(!moviendo&&!($('wList').contains(a)&&a!==document.body)){pintar();return}
 for(const w of activos())autos(w);resumen()}
function autos(w){const tr=$('wList').querySelector(`tr[data-id="${w.id}"]`);if(tr)for(const td of tr.children)if(td.dataset.k&&COLS[td.dataset.k].auto)td.innerHTML=COLS[td.dataset.k].h(w)}
// Tras editar, la fila se actualiza en su lugar (no salta de posición) y conserva el foco
function refila(w){const tr=$('wList').querySelector(`tr[data-id="${w.id}"]`);if(!tr){pintar();return}
 const a=document.activeElement,c=tr.contains(a)?a.dataset.c:'';tr.outerHTML=fila(w);
 if(c){const e=$('wList').querySelector(`tr[data-id="${w.id}"] [data-c=${c}]`);if(e&&!e.disabled)e.focus({preventScroll:true})}resumen()}

/* ================= historial ================= */
function historial(){
 const cu=x=>x.bought_at||x.deleted_at,h=items.filter(cu).sort((a,b)=>Date.parse(cu(b))-Date.parse(cu(a)));
 $('wHistT').textContent=`Historial (${h.length})`;
 $('wHistB').innerHTML=h.length?`<table><thead><tr><th></th><th>Carta</th><th>Mazo</th><th>Reemplaza a</th><th>Estado</th><th></th></tr></thead><tbody>${h.map(w=>`<tr><td class="c-foto">${fotoHTML(w)}</td><td><b>${esc(w.card)}</b></td><td>${esc(nomMazo(w))||'–'}</td><td>${esc(w.replaces)||'–'}</td><td>${w.bought_at?'Comprada':'Quitada'} el ${dia(cu(w))}</td><td class="n"><button type="button" class="btn sm" data-volver="${w.id}">Volver a la wishlist</button></td></tr>`).join('')}</tbody></table>`
  :'<p class="note">Aquí quedan las cartas que marcas como compradas o que quitas.</p>'}
$('wHistB').addEventListener('click',e=>{const b=e.target.closest('[data-volver]');if(b)intenta(()=>cambiar(+b.dataset.volver,{bought_at:null,deleted_at:null})).then(()=>{cargarVersiones();buscarRef()})});

/* ================= sugerencias ================= */
const filtra=(arr,q)=>{const k=plano(q);return k?[...arr.filter(c=>plano(c).startsWith(k)),...arr.filter(c=>!plano(c).startsWith(k)&&plano(c).includes(k))]:arr};
const memo=new Map();let pedido=0;
async function sugerirCarta(q){q=q.trim();if(q.length<2)return[];
 const k=low(q),mio=++pedido;if(!memo.has(k)){await espera(180);if(mio!==pedido)return[];
  try{const r=await fetch('https://api.scryfall.com/cards/autocomplete?q='+encodeURIComponent(q));if(!r.ok)return[];memo.set(k,(await r.json()).data||[])}catch(e){return[]}}
 return filtra(memo.get(k),q).slice(0,12).map(n=>{const x=precio(n);return{n,tag:x&&x.p?money(x.p):''}})}
function sugerirSale(w,q){const d=mazo(w.deck_id);if(!d||!d.cards.length)return sugerirCarta(q); // sin lista del mazo: todas las cartas
 const mira=d.mira.filter(c=>d.cards.includes(c)),resto=d.cards.filter(c=>!mira.includes(c)).sort((a,b)=>a.localeCompare(b));
 return filtra([...mira,...resto],q).map(n=>({n,tag:mira.includes(n)?'en la mira':''}))}
const sug=$('wSug');let sInp=null,sel=-1,turno=0;
const itemDe=el=>{const tr=el.closest('tr[data-id]');return tr&&items.find(x=>x.id===+tr.dataset.id)};
function cerrarSug(){turno++;sug.hidden=true;sel=-1;sInp=null}
function ubicarSug(){if(!sInp||sug.hidden)return;const r=sInp.getBoundingClientRect(),abajo=innerHeight-r.bottom-12,arriba=r.top-12,sube=abajo<180&&arriba>abajo,w=Math.max(r.width,250);
 Object.assign(sug.style,{left:Math.max(8,Math.min(r.left,innerWidth-w-8))+'px',width:w+'px',maxHeight:Math.min(300,sube?arriba:abajo)+'px',top:sube?'auto':r.bottom+4+'px',bottom:sube?innerHeight-r.top+4+'px':'auto'})}
async function abrirSug(inp,q){sInp=inp;const t=++turno,w=itemDe(inp),r=await(inp.dataset.c==='rep'?sugerirSale(w,q):sugerirCarta(q));if(t!==turno)return;sel=-1;
 sug.innerHTML=r.map((o,i)=>`<li role="option" id="wSug-${i}" data-n="${esc(o.n)}" data-peek="${esc(o.n)}" aria-selected="false"><span>${esc(o.n)}</span>${o.tag?`<small>${esc(o.tag)}</small>`:''}</li>`).join('');
 sug.hidden=!r.length;sug.scrollTop=0;ubicarSug()}
addEventListener('scroll',e=>{if(e.target!==sug)ubicarSug()},true);addEventListener('resize',ubicarSug);
const elegir=(inp,n)=>{inp.value=n;inp.dataset.ir='1';quitarPeek();inp.blur()};
sug.addEventListener('mousedown',e=>{e.preventDefault();const li=e.target.closest('li');if(li&&sInp)elegir(sInp,li.dataset.n)});

/* ================= editar en la tabla ================= */
const lista=$('wList');
lista.addEventListener('focusin',e=>{const i=e.target;if(!i.matches('input[data-c]'))return;
 i.scrollIntoView({block:'nearest',inline:'nearest'});if(i.dataset.c!=='new')i.select();abrirSug(i,i.dataset.c==='rep'?'':i.dataset.c==='new'?i.value:'')});
lista.addEventListener('input',e=>{if(e.target.matches('input[data-c]'))abrirSug(e.target,e.target.value)});
lista.addEventListener('keydown',e=>{const i=e.target;
 const th=i.closest('th[data-col]');if(th&&e.altKey&&/^Arrow(Left|Right)$/.test(e.key)){e.preventDefault();const k=th.dataset.col,a=cols.indexOf(k),b=a+(e.key==='ArrowLeft'?-1:1);
  if(b>=0&&b<cols.length){cols.splice(a,1);cols.splice(b,0,k);recordar('edh-wishlist-cols',cols);pintar();lista.querySelector(`th[data-col=${k}] button`).focus()}return}
 if(!i.matches('input[data-c]'))return;const n=sug.hidden?0:sug.children.length;
 if((e.key==='ArrowDown'||e.key==='ArrowUp')&&n){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:sel<0?0:-1)+n)%n;[...sug.children].forEach((li,j)=>li.setAttribute('aria-selected',j===sel));sug.children[sel].scrollIntoView({block:'nearest'})}
 else if(e.key==='Enter'){e.preventDefault();elegir(i,sel>=0&&n?sug.children[sel].dataset.n:i.value)}
 else if(e.key==='Escape'){const w=itemDe(i);i.value=w?(i.dataset.c==='card'?w.card:w.replaces||''):'';i.blur()}});
lista.addEventListener('focusout',e=>{const i=e.target;if(!i.matches('input[data-c]')||!i.isConnected)return;cerrarSug();
 const ir=i.dataset.ir;delete i.dataset.ir;
 if(i.dataset.c==='new'){if(ir)agregar(i)}else editar(i)});
// Nombre oficial de la carta: null = no existe. Sin conexión a Scryfall se acepta lo escrito.
async function oficial(n){
 try{const r=await fetch('https://api.scryfall.com/cards/named?exact='+encodeURIComponent(n));if(r.status===404)return null;if(!r.ok)return n;return(await r.json()).name||n}catch(e){return n}}
const repetida=(card,deck,id)=>activos().some(x=>x.id!==id&&low(x.card)===low(card)&&(mazo(x.deck_id)||{id:x.deck_id}).id===deck);
let mazoLink=null; // si se abrió desde un mazo de la Biblioteca, lo nuevo parte en ese mazo mientras siga filtrado
async function agregar(i){const n=i.value.trim();if(!n||i.disabled)return;i.disabled=true;
 try{const card=await oficial(n);if(!card){avisar(`No encontré “${n}”. Elígela de las sugerencias.`);return}
  const d=mazoLink&&$('fTxt').value===mazoLink.name?mazoLink:null;
  if(repetida(card,d?d.id:'')){avisar(`${card} ya está en la wishlist.`);return}
  await crear({card,deck_id:d?d.id:'',deck_name:d?d.name:'',replaces:null});const id=items[items.length-1].id;nuevas.unshift(id);
  $('wNew').value='';pintar();cargarDatos();buscarRef();cargarFotosCK();
  lista.querySelector(`tr[data-id="${id}"] [data-c=${d?'rep':'deck'}]`).focus()
 }catch(e){avisar('No se pudo guardar: '+(e.message||e))}finally{i.disabled=false}}
async function editar(i){const w=itemDe(i);if(!w)return;const campo=i.dataset.c==='card'?'card':'replaces',antes=w[campo]||'',v=i.value.trim();
 if(v===antes){i.value=antes;return}
 const vuelve=t=>{i.value=antes;if(t)avisar(t)};
 if(!v&&campo==='card'){vuelve();return}
 try{let n=null;
  if(v){const d=mazo(w.deck_id);
   if(campo==='replaces'&&d&&d.cards.length){n=enMazo(d,v);if(!n){vuelve(`“${v}” no está en ${d.name}.`);return}}
   else{n=await oficial(v);if(!n){vuelve(`No encontré “${v}”. Elígela de las sugerencias.`);return}}
   if(campo==='card'&&repetida(n,d?d.id:w.deck_id,w.id)){vuelve(`${n} ya está en la wishlist para ese mazo.`);return}}
  await cambiar(w.id,campo==='card'&&w.version?{card:n,version:null}:{[campo]:n});refila(w);if(campo==='card'){cargarDatos();buscarRef();cargarFotosCK()}
 }catch(e){vuelve('No se pudo guardar: '+(e.message||e))}}
lista.addEventListener('change',async e=>{const s=e.target;
 if(s.dataset.c==='prio'){const w=itemDe(s);try{await cambiar(w.id,{priority:s.value||null})}catch(err){avisar(errGuardar(err))}refila(w);return}
 if(s.dataset.c!=='deck')return;const w=itemDe(s),d=mazo(s.value),id=d?d.id:'';
 if(repetida(w.card,id,w.id)){avisar(`${w.card} ya está en la wishlist para ese mazo.`);refila(w);return}
 const rep=d&&w.replaces?(d.cards.length?enMazo(d,w.replaces)||null:w.replaces):null; // la carta que sale es de ese mazo
 try{await cambiar(w.id,{deck_id:id,deck_name:d?d.name:'',replaces:rep})}catch(err){avisar('No se pudo guardar: '+(err.message||err))}
 refila(w)});
$('fTxt').addEventListener('input',()=>{nuevas=[];pintar()});

/* ================= comprada, quitar y avisos ================= */
let tT;
function avisar(t,deshacer,link){const b=$('wToast'),[s,a,u]=b.children;s.textContent=t;a.hidden=!link;if(link){a.href=link.url;a.textContent=link.t}
 u.hidden=!deshacer;u.onclick=()=>{b.hidden=true;deshacer()};b.hidden=false;clearTimeout(tT);tT=setTimeout(()=>b.hidden=true,link?15000:deshacer?8000:4000)}
const intenta=async f=>{try{await f()}catch(e){avisar('No se pudo guardar: '+(e.message||e));return false}pintar();return true};
lista.addEventListener('click',async e=>{
 const th=e.target.closest('th[data-col]');if(th){const k=th.dataset.col;if(arrastro||!COLS[k].v)return;
  orden=orden.k===k?{k,d:-orden.d}:{k,d:COLS[k].desc?-1:1};nuevas=[];recordar('edh-wishlist-orden',orden);pintar();lista.querySelector(`th[data-col=${k}] button`).focus({preventScroll:true});return}
 const b=e.target.closest('button');if(!b)return;
 if('new'in b.dataset){const i=$('wNew');if(i.value.trim())agregar(i);else i.focus();return}
 const w=itemDe(b);if(!w||'zoom'in b.dataset)return;b.disabled=true;quitarPeek();
 if('ok'in b.dataset){if(await intenta(()=>cambiar(w.id,{bought_at:new Date().toISOString()}))){const d=mazo(w.deck_id);
  avisar(d?`¡Comprada! En ${d.name}: ${w.replaces?`sale ${w.replaces} y entra`:'entra'} ${w.card}.`:`${w.card} comprada. Quedó en el historial.`,()=>intenta(()=>cambiar(w.id,{bought_at:null})),d&&d.url?{url:d.url,t:'Abrir en '+sitio(d)}:null)}}
 else if('del'in b.dataset&&await intenta(()=>cambiar(w.id,{deleted_at:new Date().toISOString()})))avisar(`${w.card} quitada. Quedó en el historial.`,()=>intenta(()=>cambiar(w.id,{deleted_at:null})));
 b.disabled=false});
const errGuardar=e=>{const c=/'(version|priority)' column/.exec(e.message||'');return c?`Falta un paso en Supabase: ejecuta supabase/wishlist-${c[1]==='version'?'version':'prioridad'}.sql.`:'No se pudo guardar: '+(e.message||e)};
// La más barata de cada carta: basta con quitar la versión elegida, porque sin versión se sigue siempre la más barata
$('wBarato').onclick=async()=>{const f=activos().filter(w=>w.version),antes=f.map(w=>[w.id,w.version]);
 if(!f.length){avisar('Todas las cartas ya usan la versión más barata.');return}
 const t0=suma(f),todas=async pares=>{const r=await Promise.allSettled(pares.map(([id,v])=>cambiar(id,{version:v})));pintar();buscarRef();cargarFotosCK();const m=r.find(x=>x.status==='rejected');if(m)throw m.reason};
 try{await todas(antes.map(([id])=>[id,null]));const d=t0-suma(f);
  avisar(`${f.length===1?'1 carta cambió':f.length+' cartas cambiaron'} a la versión más barata${d>.004?`: ${money(d)} menos`:''}.`,()=>todas(antes).catch(e=>avisar(errGuardar(e))))}catch(e){avisar(errGuardar(e))}};
$('wCopy').onclick=async()=>{ // formato "2 Carta", el que aceptan las tiendas
 const m=new Map();for(const x of visibles())m.set(x.card,(m.get(x.card)||0)+1);
 try{await navigator.clipboard.writeText([...m].map(([c,n])=>`${n} ${c}`).join('\n'));avisar('Lista copiada')}catch(e){avisar('El navegador no dejó copiar la lista')}};

/* ================= importar una lista pegada ================= */
// Acepta "1 Sol Ring", "1x Sol Ring", "Sol Ring" y lo que exportan Moxfield y Archidekt: "1 Sol Ring (C19) 221 *F* [Ramp] #tag"
const TITULO=/^(deck|decklist|commanders?|companion|main ?(board|deck)|sideboard|maybeboard|considering|tokens?|about|creatures?|instants?|sorcer(y|ies)|artifacts?|enchantments?|lands?|planeswalkers?|battles?|other)\s*(\(\d+\))?\s*:?$/i;
function leerLista(txt){const out=[];let about=false;
 for(const l of txt.split(/\r?\n/)){let s=l.trim();if(!s||/^(\/\/|#)/.test(s))continue;
  if(TITULO.test(s)){about=/^about/i.test(s);continue}if(about&&/^name\s/i.test(s))continue;
  s=s.replace(/^[-•*]\s+/,'').replace(/^SB:\s*/i,'').replace(/^\d+\s*x?\s+/i,'').split('\t')[0]
   .replace(/\s+\$[\d.,]+.*$/,'').replace(/\s+\^.*$/,'').replace(/\s+#.*$/,'').replace(/\s*\[[^\]]*\]\s*$/,'').replace(/\s*\*[A-Z]+\*\s*$/i,'').replace(/\s+\([A-Z0-9]{2,6}\)(\s+\S+)?\s*$/i,'').trim();
  if(s)out.push({n:s,l:l.trim()})}
 return out}
const cara=n=>n.split(/\s*\/\/?\s+/)[0].trim(); // "A // B" o "A / B" se busca por la cara de adelante
async function reconocer(L){ // clave -> nombre oficial; falla si Scryfall no contesta, para no importar a medias
 const m=new Map(),q=[...new Map(L.map(x=>[plano(cara(x.n)),cara(x.n)]))];
 for(let i=0;i<q.length;i+=75){if(i)await espera(150);let r=null;
  for(let k=0;k<3&&!(r&&r.ok);k++){if(k)await espera(1500*k);try{r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:q.slice(i,i+75).map(x=>({name:x[1]}))})})}catch(e){r=null}}
  if(!r||!r.ok)throw new Error('Scryfall no respondió. Espera un momento y vuelve a intentar.');
  for(const c of(await r.json()).data||[]){anotar(c);m.set(frente(c.name),c.name);m.set(plano(c.name),c.name)}}
 return m}
const impMsg=(s,mal)=>{const p=$('wImpM');p.hidden=!s;p.textContent=s||'';p.className=mal?'badc':'okc'};
function abrirImp(si){$('wImpF').hidden=!si;$('wImp').setAttribute('aria-expanded',si);impMsg('');
 if(si){$('wImpD').innerHTML=opciones({deck_id:mazoLink?mazoLink.id:''},mazoLink);$('wImpT').focus()}}
$('wImp').onclick=()=>abrirImp($('wImpF').hidden);$('wImpX').onclick=()=>abrirImp(false);
$('wImpF').addEventListener('submit',async e=>{e.preventDefault();const L=leerLista($('wImpT').value),ok=$('wImpOk');
 if(!L.length){impMsg('Pega al menos una carta.',1);$('wImpT').focus();return}
 ok.disabled=true;ok.textContent='Importando…';impMsg('');
 try{const m=await reconocer(L),d=mazo($('wImpD').value),id=d?d.id:'',rows=[],vistas=new Set(),malas=[];let ya=0;
  for(const x of L){const c=m.get(plano(cara(x.n)))||m.get(plano(x.n));if(!c){malas.push(x.l);continue}
   if(vistas.has(c))continue;vistas.add(c);if(id?repetida(c,id):activos().some(w=>low(w.card)===low(c))){ // sin mazo: basta con que ya esté en la lista
    ya++;continue}rows.push({card:c,deck_id:id,deck_name:d?d.name:'',replaces:null})}
  let ids=[];if(rows.length){ids=(await crearVarias(rows)).map(x=>x.id);nuevas=[...ids,...nuevas];pintar();cargarDatos();cargarFotosCK();buscarRef()}
  const res=`${ids.length===1?'1 carta importada':ids.length+' cartas importadas'}${ya?`; ${ya} ya ${ya===1?'estaba':'estaban'} en la lista`:''}`;
  if(malas.length){$('wImpT').value=malas.join('\n');impMsg(`${res}. No reconocí ${malas.length===1?'esta':'estas '+malas.length}; corrige el nombre y vuelve a importar.`,1)}
  else{$('wImpT').value='';abrirImp(false)}
  avisar(res+'.',ids.length?()=>intenta(()=>cambiarVarias(ids,{deleted_at:new Date().toISOString()})):null)
 }catch(err){impMsg(/^Scryfall/.test(err.message||'')?err.message:errGuardar(err),1)}
 finally{ok.disabled=false;ok.textContent='Importar'}});

/* ================= arrastrar columnas ================= */
let moviendo=null,arrastro=false; // arrastro: evita que soltar cuente como clic para ordenar
const limpiaMarcas=()=>lista.querySelectorAll('.antes,.luego').forEach(x=>x.classList.remove('antes','luego'));
lista.addEventListener('pointerdown',e=>{arrastro=false;const th=e.target.closest('th[data-col]');if(!th||e.button)return;moviendo={k:th.dataset.col,x:e.clientX,y:e.clientY,id:e.pointerId}});
addEventListener('pointermove',e=>{const m=moviendo;if(!m||e.pointerId!==m.id)return;
 if(!m.g){if(Math.hypot(e.clientX-m.x,e.clientY-m.y)<6)return;arrastro=true;
  m.g=document.createElement('div');m.g.className='wghost';m.g.textContent=COLS[m.k].t;document.body.append(m.g);document.body.classList.add('arrastra');lista.querySelector(`th[data-col=${m.k}]`).classList.add('mueve')}
 m.g.style.left=e.clientX+'px';m.g.style.top=e.clientY+'px';
 const r=lista.getBoundingClientRect();if(e.clientX>r.right-40)lista.scrollLeft+=14;else if(e.clientX<r.left+40)lista.scrollLeft-=14;
 limpiaMarcas();const ths=[...lista.querySelectorAll('th[data-col]')].filter(t=>t.offsetWidth),i=ths.findIndex(t=>{const b=t.getBoundingClientRect();return e.clientX<b.left+b.width/2});
 m.a=i<0?cols.indexOf(ths[ths.length-1].dataset.col)+1:cols.indexOf(ths[i].dataset.col);i<0?ths[ths.length-1].classList.add('luego'):ths[i].classList.add('antes')});
function soltar(ok){const m=moviendo;moviendo=null;if(!m||!m.g)return;m.g.remove();document.body.classList.remove('arrastra');
 if(ok&&m.a!==undefined){const a=cols.indexOf(m.k),b=m.a>a?m.a-1:m.a;cols.splice(a,1);cols.splice(b,0,m.k);recordar('edh-wishlist-cols',cols)}
 pintar();setTimeout(()=>arrastro=false)}
addEventListener('pointerup',()=>soltar(true));addEventListener('pointercancel',()=>soltar(false));

/* ================= foto en grande al tocarla ================= */
// La carta crece desde su foto chica y vuelve a ella al cerrar (tocando afuera o con Escape).
const zoom=$('wZoom'),zImg=zoom.firstElementChild,zP=$('wZp');let zDe=null,zCierra=false,zW=null,zElige=false,zMsg='',zQ='';
const quieto=matchMedia('(prefers-reduced-motion:reduce)');
function vuelo(abre){
 const op={duration:quieto.matches?0:abre?320:220,easing:abre?'cubic-bezier(.2,.9,.3,1.12)':'ease-in',fill:'both'},a=zDe&&zDe.isConnected?zDe.getBoundingClientRect():null,b=zImg.getBoundingClientRect();
 const lejos=a&&a.width&&b.width?{transform:`translate(${a.left+a.width/2-b.left-b.width/2}px,${a.top+a.height/2-b.top-b.height/2}px) scale(${a.width/b.width})`,opacity:.6}:{transform:'scale(.6)',opacity:0};
 const pasos=[lejos,{transform:'none',opacity:1}],fondo=[{opacity:0},{opacity:1}];if(!abre){pasos.reverse();fondo.reverse()}
 zP.animate(fondo,{...op,easing:'ease'});zoom.animate(fondo,{...op,easing:'ease',pseudoElement:'::backdrop'});return zImg.animate(pasos,op)}
function zFoto(chica){const w=zW,grande=fotoDe(w,'normal'),k=w.id+grande;zImg.alt=w.card;zImg.dataset.k=k;zImg.src=chica||grande;
 const p=new Image();p.onload=()=>{if(zImg.dataset.k===k)zImg.src=grande};p.src=grande} // parte con la chica mientras llega la nítida
function abrirZoom(b){zW=items.find(x=>x.id===+b.dataset.zoom);if(!zW)return;
 quitarPeek();zDe=b;zElige=false;zMsg='';zQ='';zImg.getAnimations().forEach(x=>x.cancel());zFoto(b.querySelector('img').currentSrc);zPintar();
 zoom.showModal();vuelo(true);
 if(!zW.bought_at&&!zW.deleted_at){const w=zW;Promise.all([bajarVer(w.card),bajarSets()]).then(()=>{if(zoom.open&&zW===w&&!zElige)zPintar()})}}
const nomSet=v=>`${sets[v.set]||v.set}`;
function zPintar(){const w=zW,act=!w.bought_at&&!w.deleted_at;zP.hidden=!act;zoom.classList.toggle('elige',act&&zElige);if(!act)return;
 const L=listaVer(w.card),v=L.find(x=>x.id===w.version),x=precio(w),b=masBarata(w.card,L),d=v||(!w.version&&b);
 zP.innerHTML=`<p><b>${d?esc(nomSet(d)):w.version?'Versión elegida':'Versión más barata'}</b>${d?` #${esc(d.num)}${d.fin?' · '+ACAB[d.fin]:''}`:''}</p>
  <div class="wprice">${precioHTML(w)}${tendHTML(w)}</div><p class="note">${w.version?'Sigue el precio de esta versión.':'Sigue siempre la versión más barata.'}</p>
  ${zMsg?`<p class="werr" role="alert">${esc(zMsg)}</p>`:''}
  <div class="wzb"><button type="button" class="btn sm" data-z="elige" aria-expanded="${zElige}">${zElige?'Cerrar lista':'Usar otra versión'}</button><button type="button" class="btn sm pri" data-z="barata"${w.version?'':' disabled'}>${w.version?'Usar la más barata':'Es la más barata'}</button></div>
  ${zElige?(L.length>12?`<input type="search" id="zQ" placeholder="Buscar edición" aria-label="Buscar edición" value="${esc(zQ)}">`:'')+'<ul class="wvers" id="zL"></ul>':''}`;
 if(zElige)zLista()}
// Mismo criterio que el precio de la tabla: con precio hoy, y a igual precio la normal antes que la foil
function masBarata(card,L){const c=ck&&(ck[low(card)]||ck[low(card).split(' // ')[0]]);return L.find(x=>c&&c[2]&&x.l===c[2])||L.filter(x=>!x.dia).sort((a,b)=>a.p-b.p||a.fin-b.fin)[0]}
function zLista(){const w=zW,g=vers.get(grupoDe(low(w.card))),L=listaVer(w.card),b=masBarata(w.card,L),q=plano(zQ);
 const r=L.filter(x=>!q||plano(nomSet(x)+' '+x.set+' '+x.num+' '+ACAB[x.fin]).includes(q)).sort((x,y)=>(y===b)-(x===b)||!!x.dia-!!y.dia||x.p-y.p||x.fin-y.fin);
 $('zL').innerHTML=r.map(x=>`<li><button type="button" data-v="${esc(x.id)}" aria-pressed="${x.id===w.version}"><img alt="" loading="lazy" src="${esc(fotoSid(x.sid,'small'))}"><b>${money(x.p)}</b>${x===b?'<i>Más barata</i><br>':''}${esc(nomSet(x))} <small>#${esc(x.num)}${x.fin?' · '+ACAB[x.fin]:''}${x.dia?' · al '+fecha(x.dia):''}</small></button></li>`).join('')
  ||`<li class="note" style="grid-column:1/-1">${g===undefined?'Buscando versiones…':g===null?'No pude cargar las versiones. Prueba más tarde.':L.length?'Ninguna edición coincide.':'Card Kingdom no tiene precio para esta carta.'}</li>`}
async function zUsar(v){const w=zW;zMsg='';
 try{await cambiar(w.id,{version:v})}catch(e){if(zW===w){zMsg=errGuardar(e);zPintar()}return}
 refila(w);cargarFotosCK();buscarRef();if(zW!==w||!zoom.open)return;
 zElige=false;zPintar();zFoto();if(!quieto.matches)zImg.animate([{transform:'scale(.94)',opacity:.4},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'})}
zP.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.v)zUsar(b.dataset.v);else if(b.dataset.z==='barata')zUsar(null);
 else{zElige=!zElige;zQ='';zPintar();const w=zW;if(zElige){await Promise.all([bajarVer(w.card),bajarSets()]);if(zElige&&zW===w)zPintar()}}});
zP.addEventListener('input',e=>{if(e.target.id==='zQ'){zQ=e.target.value;zLista()}});
async function cerrarZoom(){if(zCierra||!zoom.open)return;zCierra=true;if(!zDe.isConnected)zDe=lista.querySelector(`[data-zoom="${zW.id}"]`);try{await vuelo(false).finished}catch(e){}zoom.close();zCierra=false}
document.addEventListener('click',e=>{const b=e.target.closest('[data-zoom]');if(b)abrirZoom(b);else if(e.target===zoom)cerrarZoom()});
zoom.addEventListener('cancel',e=>{e.preventDefault();cerrarZoom()});

/* ================= vista grande al pasar el mouse ================= */
const peek=$('wPeek');function quitarPeek(){peek.hidden=true;peek.dataset.n=''}
peek.onload=()=>{if(peek.dataset.n)peek.hidden=false};peek.onerror=quitarPeek;
if(matchMedia('(hover:hover)').matches)document.addEventListener('mouseover',e=>{const el=e.target.closest('[data-peek]');if(!el||moviendo||zoom.open){quitarPeek();return}
 const n=el.dataset.src||el.dataset.peek;if(peek.dataset.n===n)return;peek.hidden=true;peek.dataset.n=n;peek.src=el.dataset.src||dato(n).normal||img(n,'normal')});
document.addEventListener('mousemove',e=>{const w=peek.offsetWidth||240,h=w*1.4;
 peek.style.left=Math.max(8,e.clientX+24+w>innerWidth?e.clientX-w-24:e.clientX+24)+'px';peek.style.top=Math.max(8,Math.min(e.clientY-60,innerHeight-h-8))+'px'});

/* ================= inicio ================= */
(async()=>{
 if(!P){mostrar('Abre la wishlist desde el perfil de un jugador en el EDH Tracker.');return}
 document.title=`Wishlist de ${P} · EDH Tracker`;$('wTitle').textContent=`Wishlist de ${P}`;
 if(sb){
  const[w,pl,L,st,dk]=await Promise.all([sb.from(T).select('*').eq('player',P),
   sb.from('players').select('name').eq('name',P).maybeSingle(),
   sb.from('libraries').select('decks,synced_at').eq('player',P).maybeSingle(),
   sb.from('library_state').select('state').eq('player',P).maybeSingle(),
   sb.from('decks').select('id,commander,retired,list_url').eq('owner',P)]);
  if(w.error){const falta=/PGRST205|42P01/.test(w.error.code||'');
   mostrar(falta?'Falta crear la tabla de wishlist: ejecuta supabase/wishlist.sql en el SQL Editor de Supabase.':'No se pudo cargar la wishlist: '+(w.error.message||'sin conexión')+'. Recarga la página para reintentar.');return}
  if(!pl.error&&!pl.data){mostrar(`No conozco a ningún jugador llamado “${P}”.`);return}
  items=w.data;lib=L.data;decks=armarMazos((L.data&&L.data.decks)||[],(st.data&&st.data.state)||{},dk.data||[]);
  if(L.error||dk.error)avisar('No pude cargar todos los mazos. Recarga para reintentar.');
 }else{
  items=guardado(KEY,[]);const l=guardado('edh-tracker-v2',null);
  decks=armarMazos([],{},((l&&l.decks)||[]).filter(d=>d.owner===P).map(d=>({...d,list_url:d.list})))}
 $('wApp').hidden=false;mazoLink=QS.get('d')?mazo(QS.get('d')):null;if(mazoLink)$('fTxt').value=mazoLink.name;
 pintar();cargarDatos();cargarPrecios();cargarVersiones();
})().catch(e=>mostrar('No se pudo cargar la wishlist: '+(e.message||e)));
})();
