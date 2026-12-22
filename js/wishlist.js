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

let items=[],decks=[],lib=null,ver='',editId=null;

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
const enMazo=(d,n)=>d&&d.cards.find(c=>plano(c)===plano(n)||plano(c.split(' // ')[0])===plano(n));

/* ================= guardar ================= */
const T='wishlist';
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(items))}catch(e){}};
async function crear(row){
 if(sb){const r=await sb.from(T).insert({player:P,...row}).select().single();if(r.error)throw r.error;items.push(r.data)}
 else{items.push({id:Date.now(),player:P,...row});local()}}
async function cambiar(id,row){
 if(sb){const r=await sb.from(T).update(row).eq('id',id).select().single();if(r.error)throw r.error}
 Object.assign(items.find(x=>x.id===id),row);if(!sb)local()}
const activos=()=>items.filter(x=>!x.bought_at&&!x.deleted_at);

/* ================= precios ================= */
// Card Kingdom (archivo diario). Si una carta no está ahí, referencia TCGplayer desde Scryfall, siempre rotulada.
let ck=null,ckFecha='';const ref=new Map(),cola=[];let andando=false;
function precio(n){
 const k=low(n),x=ck&&(ck[k]||ck[k.split(' // ')[0]]);
 if(x)return{p:x[0],src:'ck',set:x[1],foil:!!x[3],u:x[2]?'https://mtgjson.com/links/'+x[2]:'https://www.cardkingdom.com/catalog/search?filter%5Bname%5D='+encodeURIComponent(n)};
 return ref.get(k)||null}
const espera=ms=>new Promise(r=>setTimeout(r,ms));
async function buscarRef(){
 for(const x of activos()){const k=low(x.card);if(!precio(x.card)&&!cola.includes(k))cola.push(k)}
 if(andando)return;andando=true;let fallas=0;
 while(cola.length){const k=cola[0];
  try{const r=await fetch('https://api.scryfall.com/cards/search?order=usd&dir=asc&unique=prints&q='+encodeURIComponent(`!"${k}" -is:digital`));
   if(!r.ok&&r.status!==404)throw 0;
   const c=r.ok&&((await r.json()).data||[]).find(c=>c.prices&&c.prices.usd);
   ref.set(k,c?{p:+c.prices.usd,src:'tcg',set:String(c.set||'').toUpperCase(),u:linkOk((c.purchase_uris||{}).tcgplayer)||linkOk(c.scryfall_uri)}:{p:0});fallas=0}
  catch(e){ // Scryfall corta si se consulta muy seguido: espera y reintenta la misma carta
   if(++fallas<4){await espera(20000);continue}
   ref.set(k,{p:0});fallas=0}
  cola.shift();pintar();await espera(600)}
 andando=false}
async function cargarPrecios(){
 try{const r=await fetch(PRECIOS);if(!r.ok)throw 0;const j=await r.json();ck=j.c;ckFecha=j.fecha}catch(e){ck=null}
 pintar();buscarRef()}
function precioHTML(n){const x=precio(n);
 if(!x)return'<small>buscando precio…</small>';
 if(!x.p)return'<small>sin precio</small>';
 return`<a href="${esc(x.u)}" target="_blank" rel="noopener" title="Versión más barata: ${esc(x.set)}">${money(x.p)}<small>${x.src==='ck'?'Card Kingdom':'ref. TCGplayer'} · ${esc(x.set)}${x.foil?' foil':''}</small></a>`}
const suma=arr=>arr.reduce((a,x)=>a+((precio(x.card)||{}).p||0),0);

/* ================= lista ================= */
const cartas=n=>`${n} carta${n===1?'':'s'}`;
function grupos(){
 const m=new Map();
 for(const x of activos()){const d=mazo(x.deck_id),id=d?d.id:x.deck_id;
  if(!m.has(id))m.set(id,{id,d,name:d?d.name:x.deck_name||'Mazo sin nombre',arr:[]});m.get(id).arr.push(x)}
 const g=[...m.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'));
 g.forEach(x=>x.arr.sort((a,b)=>a.card.localeCompare(b.card)));return g}
function pintar(){
 const g=grupos(),n=activos().length;if(ver&&!g.some(x=>x.id===ver))ver='';
 const v=ver?g.filter(x=>x.id===ver):g;
 $('wDecks').innerHTML=n?`<button type="button" class="chip ${ver?'':'on'}" data-ver="" aria-pressed="${!ver}">Wishlist completa (${n})</button>${g.map(x=>`<button type="button" class="chip ${ver===x.id?'on':''}" data-ver="${esc(x.id)}" aria-pressed="${ver===x.id}">${esc(x.name)} (${x.arr.length})</button>`).join('')}`:'';
 $('wCopy').hidden=!n;
 $('wList').innerHTML=v.map(x=>`<section class="card wdeck"><header><img alt="" loading="lazy" src="${esc(img(x.d?x.d.cmd:x.name,'art_crop'))}">
   <div><h3>${esc(x.name)}</h3><span class="note">${cartas(x.arr.length)}${suma(x.arr)?' · '+money(suma(x.arr)):''}</span></div>
   ${x.d&&x.d.url?`<a class="btn sm" href="${esc(x.d.url)}" target="_blank" rel="noopener">Abrir en ${sitio(x.d)}</a>`:''}</header>
  <ul>${x.arr.map(w=>`<li class="witem"><button type="button" class="wok" data-ok="${w.id}" title="Ya la compré" aria-label="Ya compré ${esc(w.card)}">✓</button>
   <div class="wname"><b data-peek="${esc(w.card)}">${esc(w.card)}</b>${enMazo(x.d,w.card)?'<span class="wtag">Ya está en el mazo</span>':w.replaces?`<span>Reemplaza a <span data-peek="${esc(w.replaces)}">${esc(w.replaces)}</span></span>`:'<span>Falta elegir qué carta sale</span>'}</div>
   <div class="wprice">${precioHTML(w.card)}</div>
   <div class="wact"><button type="button" data-ed="${w.id}" title="Editar" aria-label="Editar ${esc(w.card)}">✎</button><button type="button" data-del="${w.id}" title="Quitar sin comprar" aria-label="Quitar ${esc(w.card)}">✕</button></div></li>`).join('')}</ul></section>`).join('')
  ||`<div class="card wempty">La wishlist de ${esc(P)} está vacía. Agrega arriba la primera carta y para qué mazo la quieres.</div>`;
 const tot=suma(activos()),falta=activos().some(x=>(precio(x.card)||{}).src!=='ck');
 $('wSub').hidden=false;$('wSub').textContent=n?`${cartas(n)} por comprar en ${g.length} mazo${g.length===1?'':'s'}${tot?` · ${money(tot)} en total`:''}`:'Las cartas que te faltan, para qué mazo son y cuál reemplazan.';
 $('wFoot').textContent=n?`Precios en dólares de la versión más barata${ck?`, Card Kingdom al ${fecha(ckFecha)}`:''}. No indican si hay stock.${falta?' Las que dicen “ref. TCGplayer” no tienen precio de Card Kingdom por ahora.':''}`:''}

/* ================= formulario ================= */
// Cuadro con sugerencias: fuente(texto) devuelve [{n, tag}] (o una promesa).
function combo(inp,ul,fuente,alElegir){
 let op=[],sel=-1,turno=0;
 const cerrar=()=>{turno++;ul.hidden=true;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant');sel=-1};
 const marca=()=>{[...ul.children].forEach((li,i)=>li.setAttribute('aria-selected',i===sel));if(sel>=0){inp.setAttribute('aria-activedescendant',ul.children[sel].id);ul.children[sel].scrollIntoView({block:'nearest'})}};
 const abrir=async()=>{const t=++turno,r=await fuente(inp.value);if(t!==turno)return;op=r;sel=-1;
  ul.innerHTML=op.map((o,i)=>`<li role="option" id="${ul.id}-${i}" data-i="${i}" data-peek="${esc(o.n)}" aria-selected="false"><span>${esc(o.n)}</span>${o.tag?`<small>${esc(o.tag)}</small>`:''}</li>`).join('');
  ul.hidden=!op.length;ul.scrollTop=0;inp.setAttribute('aria-expanded',String(!!op.length))};
 const elegir=i=>{inp.value=op[i].n;cerrar();quitarPeek();alElegir&&alElegir()};
 inp.addEventListener('input',abrir);inp.addEventListener('focus',abrir);inp.addEventListener('blur',cerrar);
 ul.addEventListener('mousedown',e=>{e.preventDefault();const li=e.target.closest('li');if(li)elegir(+li.dataset.i)});
 ul.addEventListener('click',e=>e.preventDefault()); // está dentro del label
 inp.addEventListener('keydown',e=>{if(ul.hidden)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:sel<0?0:-1)+op.length)%op.length;marca()}
  else if(e.key==='Enter'&&sel>=0){e.preventDefault();elegir(sel)}
  else if(e.key==='Escape'){e.preventDefault();cerrar()}})}
// Primero las que empiezan con lo escrito, después las que lo contienen
const filtra=(arr,q)=>{const k=plano(q);return k?[...arr.filter(c=>plano(c).startsWith(k)),...arr.filter(c=>!plano(c).startsWith(k)&&plano(c).includes(k))]:arr};
const memo=new Map();
let pedido=0;
async function sugerirCarta(q){q=q.trim();if(q.length<2)return[];
 const k=low(q),mio=++pedido;if(!memo.has(k)){await espera(180);if(mio!==pedido)return[];
  try{const r=await fetch('https://api.scryfall.com/cards/autocomplete?q='+encodeURIComponent(q));if(!r.ok)return[];memo.set(k,(await r.json()).data||[])}catch(e){return[]}}
 return filtra(memo.get(k),q).slice(0,12).map(n=>{const x=precio(n);return{n,tag:x&&x.p?money(x.p):''}})}
const elegido=()=>mazo($('wDeck').value);
function sugerirSale(q){const d=elegido();if(!d)return[];
 if(!d.cards.length)return sugerirCarta(q);
 const mira=d.mira.filter(c=>d.cards.includes(c)),resto=d.cards.filter(c=>!mira.includes(c)).sort((a,b)=>a.localeCompare(b));
 return filtra([...mira,...resto],q).map(n=>({n,tag:mira.includes(n)?'en la mira':''}))}
combo($('wCard'),$('wCardL'),sugerirCarta,()=>{if(!$('wDeck').value)$('wDeck').focus();else $('wRep').focus()});
combo($('wRep'),$('wRepL'),sugerirSale,()=>$('wSave').focus());

function opciones(){
 const o=d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`,gr=(t,a)=>a.length?`<optgroup label="${t}">${a.map(o).join('')}</optgroup>`:'';
 $('wDeck').innerHTML='<option value="">Elige un mazo</option>'+gr('Armados',decks.filter(d=>!d.off&&!d.wip))+gr('En construcción',decks.filter(d=>!d.off&&d.wip))+gr('Desarmados',decks.filter(d=>d.off))}
function cambioMazo(limpia){const d=elegido(),r=$('wRep');if(limpia)r.value='';
 r.disabled=!d;r.placeholder=!d?'Elige primero un mazo':d.cards.length?'Escribe o elige del mazo':'Carta que sale (opcional)';
 const L=`<a href="library.html?p=${encodeURIComponent(P)}">Biblioteca</a>`;
 $('wHint').innerHTML=!decks.length?`${esc(P)} todavía no tiene mazos. Conecta su Moxfield o Archidekt en la ${L}.`
  :d&&!d.cards.length?`No tengo la lista de este mazo, así que sugiero entre todas las cartas. Para ver solo las del mazo, conéctalo en la ${L}.`
  :d&&lib&&lib.synced_at?`Lista del mazo leída el ${fecha(lib.synced_at)}. Si cambiaste cartas después, toca “Actualizar mazos” en la ${L}.`:''}
$('wDeck').addEventListener('change',()=>{cambioMazo(true);if(elegido())$('wRep').focus()});
const error=t=>{$('wErr').textContent=t;$('wErr').hidden=!t};
function modoEditar(x){editId=x?x.id:null;error('');
 $('wfTitle').textContent=x?'Editar carta':'Agregar a la wishlist';$('wSave').textContent=x?'Guardar':'Agregar';$('wCancel').hidden=!x;
 $('wCard').value=x?x.card:'';
 if(x){const d=mazo(x.deck_id);$('wDeck').value=d?d.id:'';cambioMazo(true);$('wRep').value=x.replaces||''}
 else $('wRep').value=''}
$('wCancel').onclick=()=>modoEditar(null);
// Nombre oficial de la carta: null = no existe. Sin conexión a Scryfall se acepta lo escrito.
async function oficial(n){
 try{const r=await fetch('https://api.scryfall.com/cards/named?exact='+encodeURIComponent(n));if(r.status===404)return null;if(!r.ok)return n;return(await r.json()).name||n}catch(e){return n}}
$('wForm').addEventListener('submit',async e=>{e.preventDefault();error('');
 const c=$('wCard').value.trim(),d=elegido();let rep=$('wRep').value.trim()||null;const id=editId;
 if(!c){error('Escribe la carta que necesitas.');$('wCard').focus();return}
 if(!d){error('Elige para qué mazo es.');$('wDeck').focus();return}
 if(rep&&d.cards.length){const real=enMazo(d,rep);if(!real){error(`“${rep}” no está en ${d.name}. Elige una de la lista.`);$('wRep').focus();return}rep=real}
 $('wSave').disabled=true;
 try{
  const card=await oficial(c);
  if(!card){error(`No encontré “${c}”. Elígela de las sugerencias.`);$('wCard').focus();return}
  if(rep&&!d.cards.length){const real=await oficial(rep);if(!real){error(`No encontré “${rep}”. Elígela de las sugerencias.`);$('wRep').focus();return}rep=real}
  if(activos().some(x=>x.id!==id&&low(x.card)===low(card)&&mazo(x.deck_id)===d)){error(`${card} ya está en la wishlist de ${d.name}.`);return}
  const row={card,deck_id:d.id,deck_name:d.name,replaces:rep};
  if(id)await cambiar(id,row);else await crear(row);
  if(ver&&ver!==d.id)ver='';
  modoEditar(null);pintar();buscarRef();$('wCard').focus();avisar(id?'Cambios guardados':`${card} agregada para ${d.name}`)
 }catch(err){error('No se pudo guardar: '+(err.message||err))}
 finally{$('wSave').disabled=false}});

/* ================= comprada, quitar y avisos ================= */
let tT;
function avisar(t,deshacer){const b=$('wToast');b.firstElementChild.textContent=t;const u=b.lastElementChild;u.hidden=!deshacer;
 u.onclick=()=>{b.hidden=true;deshacer()};b.hidden=false;clearTimeout(tT);tT=setTimeout(()=>b.hidden=true,deshacer?8000:3000)}
const intenta=async f=>{try{await f()}catch(e){avisar('No se pudo guardar: '+(e.message||e));return false}pintar();return true};
const dlg=$('wDlg');
async function comprada(x){
 if(!await intenta(()=>cambiar(x.id,{bought_at:new Date().toISOString()})))return;
 if(editId===x.id)modoEditar(null);
 const d=mazo(x.deck_id),name=d?d.name:x.deck_name,s=d&&d.url?sitio(d):'';
 $('wDlgB').innerHTML=`<h2 id="wdT">¡Comprada! Ahora cámbiala en el mazo</h2>
  <p class="sub" style="margin:0">${esc(name)}${s?`: ábrelo en ${s}, ${x.replaces?`saca ${esc(x.replaces)} y agrega ${esc(x.card)}`:`agrega ${esc(x.card)} y saca la que quieras`}.`:''}</p>
  <div class="wswap"><div>Sale${x.replaces?`<img alt="${esc(x.replaces)}" src="${esc(img(x.replaces,'normal'))}">`:'<div class="wq">Sin definir</div>'}</div><i aria-hidden="true">→</i><div>Entra<img alt="${esc(x.card)}" src="${esc(img(x.card,'normal'))}"></div></div>
  <div class="wdact">${s?`<a class="btn pri" href="${esc(d.url)}" target="_blank" rel="noopener">Abrir en ${s}</a>`:''}<button class="btn" type="button" data-x>Listo</button><button class="btn" type="button" data-undo>Deshacer</button></div>`;
 $('wDlgB').onclick=e=>{if(e.target.closest('[data-x]'))dlg.close();
  if(e.target.closest('[data-undo]')){dlg.close();intenta(()=>cambiar(x.id,{bought_at:null}))}};
 quitarPeek();dlg.showModal()}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
$('wList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 const x=items.find(i=>i.id===+(b.dataset.ok||b.dataset.ed||b.dataset.del));if(!x)return;
 if(b.dataset.ed){modoEditar(x);$('wForm').scrollIntoView({block:'center',behavior:'smooth'});$('wCard').focus({preventScroll:true});return}
 b.disabled=true;
 if(b.dataset.ok)await comprada(x);
 else if(await intenta(()=>cambiar(x.id,{deleted_at:new Date().toISOString()}))){if(editId===x.id)modoEditar(null);avisar(`${x.card} quitada`,()=>intenta(()=>cambiar(x.id,{deleted_at:null})))}
 b.disabled=false});
$('wDecks').addEventListener('click',e=>{const b=e.target.closest('[data-ver]');if(!b)return;ver=b.dataset.ver;
 if(ver&&!editId&&mazo(ver)&&elegido()!==mazo(ver)){$('wDeck').value=mazo(ver).id;cambioMazo(true)}pintar()});
$('wCopy').onclick=async()=>{ // formato "2 Carta", el que aceptan las tiendas
 const m=new Map();for(const x of activos()){const d=mazo(x.deck_id);if(ver&&(d?d.id:x.deck_id)!==ver)continue;m.set(x.card,(m.get(x.card)||0)+1)}
 try{await navigator.clipboard.writeText([...m].map(([c,n])=>`${n} ${c}`).join('\n'));avisar('Lista copiada')}catch(e){avisar('El navegador no dejó copiar la lista')}};

/* ================= vista de la carta al pasar el mouse ================= */
const peek=$('wPeek');function quitarPeek(){peek.hidden=true;peek.dataset.n=''}
peek.onload=()=>{if(peek.dataset.n)peek.hidden=false};peek.onerror=quitarPeek;
document.addEventListener('mouseover',e=>{const el=e.target.closest('[data-peek]');if(!el){quitarPeek();return}
 const n=el.dataset.peek;if(peek.dataset.n===n)return;peek.hidden=true;peek.dataset.n=n;peek.src=img(n,'normal')});
document.addEventListener('mousemove',e=>{const w=peek.offsetWidth||230,h=w*1.4;
 peek.style.left=Math.max(8,e.clientX+24+w>innerWidth?e.clientX-w-24:e.clientX+24)+'px';peek.style.top=Math.max(8,Math.min(e.clientY-60,innerHeight-h-8))+'px'});

/* ================= inicio ================= */
(async()=>{
 if(!P){mostrar('Abre la wishlist desde el perfil de un jugador en el EDH Tracker.');return}
 document.title=`Wishlist de ${P} · EDH Tracker`;$('wTitle').textContent=`Wishlist de ${P}`;
 if(sb){
  const[w,pl,L,st,dk]=await Promise.all([sb.from(T).select('*').eq('player',P).is('deleted_at',null).is('bought_at',null),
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
  try{items=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){}
  let l=null;try{l=JSON.parse(localStorage.getItem('edh-tracker-v2'))}catch(e){}
  decks=armarMazos([],{},((l&&l.decks)||[]).filter(d=>d.owner===P).map(d=>({...d,list_url:d.list})))}
 $('wApp').hidden=false;opciones();
 const d0=mazo(QS.get('d'));if(d0){$('wDeck').value=d0.id;ver=d0.id}
 cambioMazo(true);pintar();cargarPrecios();
})().catch(e=>mostrar('No se pudo cargar la wishlist: '+(e.message||e)));
})();
