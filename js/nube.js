// EDH Tracker · Conexión a Cloudflare. Solo actúa si config.js trae nubeUrl; si está vacío, todo sigue en Supabase.
// Imita la parte de supabase-js que usan index.html, library.html y wishlist.html, para no tocar el resto del código.
// Va después de supabase-js y antes de los demás scripts.
(()=>{
const CFG=window.EDH_CONFIG||{},URL_=String(CFG.nubeUrl||'').trim().replace(/\/+$/,'');
if(!URL_)return;
const JSONES=['seats','decks','state'],SINO=['ub','retired']; // D1 los guarda como texto y 0/1
const fila=r=>{for(const c of JSONES)if(typeof r[c]==='string')r[c]=JSON.parse(r[c]);for(const c of SINO)if(c in r)r[c]=!!r[c];return r};
async function pedir(ruta,cuerpo){
 let r;try{r=await fetch(URL_+ruta,cuerpo?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)}:{})}
 catch(e){throw{message:'sin conexión con la base'}}
 let j=null;try{j=await r.json()}catch(e){}
 if(!r.ok||!j)throw(j&&j.error)||{message:'el servidor respondió '+r.status};
 return j}

class Consulta{
 constructor(tabla){this.q={tabla,op:'leer',donde:[]}}
 select(cols='*'){this.q.cols=cols;if(this.q.op!=='leer')this.q.devolver=true;return this}
 insert(x){return this.escribe('agregar',x)}
 update(x){return this.escribe('editar',x)}
 upsert(x){return this.escribe('guardar',x)}
 escribe(op,x){this.q.op=op;this.q.filas=Array.isArray(x)?x:[x];return this}
 eq(c,v){this.q.donde.push(['eq',c,v]);return this}
 in(c,v){this.q.donde.push(['in',c,v]);return this}
 is(c,v){this.q.donde.push(['is',c,v]);return this}
 order(c){this.q.orden=c;return this}
 single(){this.una=1;return this}
 maybeSingle(){this.una=2;return this}
 async correr(){
  try{let{data}=await pedir('/db',this.q);if(data)data=data.map(fila);
   if(this.una){if(data.length>1||(!data.length&&this.una===1))throw{message:data.length?'hay más de una fila':'no rows: esa fila no existe',code:'PGRST116'};data=data[0]||null}
   return{data,error:null}}
  catch(e){return{data:null,error:{message:e.message||String(e),code:e.code||''}}}}
 then(a,b){return this.correr().then(a,b)}
}

/* ================= mazos de Moxfield y Archidekt (antes: función "moxfield" de Supabase) ================= */
const ORDER=['Commander','Planeswalkers','Creatures','Battles','Sorceries','Instants','Artifacts','Enchantments','Lands','Other','Sideboard'];
const cat=tl=>/\bLand\b/.test(tl)&&!/Creature/.test(tl.split('//')[0])?'Lands':/Creature/.test(tl)?'Creatures':/Planeswalker/.test(tl)?'Planeswalkers':/Battle/.test(tl)?'Battles':/Sorcery/.test(tl)?'Sorceries':/Instant/.test(tl)?'Instants':/Artifact/.test(tl)?'Artifacts':/Enchantment/.test(tl)?'Enchantments':'Other';
const secciones=g=>ORDER.filter(k=>g[k]).map(k=>[k,g[k].sort((a,b)=>a[1].localeCompare(b[1]))]);
const wubrg=ci=>'WUBRG'.split('').filter(c=>ci.includes(c)).join('')||'C';
const lista=o=>!o?[]:Object.values(o.cards||o).filter(x=>x&&x.card);
function deMoxfield(s,d){
 const B=d.boards||{mainboard:d.mainboard,commanders:d.commanders,sideboard:d.sideboard,companions:d.companions},g={},add=(k,x)=>(g[k]||=[]).push([x.quantity||1,x.card.name]);
 const cmds=lista(B.commanders);cmds.forEach(x=>add('Commander',x));lista(B.companions).forEach(x=>add('Commander',x));
 lista(B.mainboard).forEach(x=>add(cat(x.card.type_line||''),x));lista(B.sideboard).forEach(x=>add('Sideboard',x));
 const propio=s.colorIdentity||d.colorIdentity||[],ci=propio.length?propio:cmds.flatMap(x=>x.card.color_identity||[]);
 const br=[s.bracket,d.bracket,s.userBracket,d.userBracket,s.autoBracket,d.autoBracket].find(v=>typeof v==='number'&&v>0),u=String(s.lastUpdatedAtUtc||d.lastUpdatedAtUtc||'');
 return{name:s.name,id:s.publicId,cmd:cmds.map(x=>x.card.name),br:br?'B'+br:'',upd:u.slice(0,10),u,ci:wubrg(ci),fmt:s.format||d.format||'',sec:secciones(g)}}
function deArchidekt(s,d){
 const CI={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'},incl={},g={},cmds=[],ci=[];for(const c of d.categories||[])incl[c.name]=c.includedInDeck;
 for(const x of d.cards||[]){const oc=x&&!x.deletedAt&&x.card&&x.card.oracleCard;if(!oc)continue;const cats=x.categories||[];let k;
  if(cats.includes('Commander')){k='Commander';cmds.push(oc.name);(oc.colorIdentity||[]).forEach(c=>CI[c]&&ci.push(CI[c]))}
  else if(cats[0]==='Sideboard'||cats.some(c=>incl[c]===false))k='Sideboard';
  else k=cat([].concat(oc.superTypes||[],oc.types||[]).join(' '));
  (g[k]||=[]).push([x.quantity||1,oc.name])}
 const br=d.edhBracket||s.edhBracket;
 return{name:s.name,id:'a'+s.id,url:'https://archidekt.com/decks/'+s.id,cmd:cmds,br:br?'B'+br:'',upd:String(s.updatedAt||'').slice(0,10),u:s.updatedAt,ci:wubrg(ci),sec:secciones(g)}}
async function mazos({src,user,known}){
 const arch=src==='archidekt',base=arch?'/arch/':'/mox/',u=encodeURIComponent(user),id=s=>arch?'a'+s.id:s.publicId,al=s=>arch?s.updatedAt:s.lastUpdatedAtUtc;
 let all=[],p=1,mas;
 do{const j=await pedir(`${base}usuario/${u}?p=${p}`);all=all.concat((arch?j.results:j.data)||[]);mas=arch?!!j.next:p<(j.totalPages||1);p++}while(mas&&p<=(arch?12:10));
 if(!all.length&&arch)throw{message:`no encontré mazos públicos de ${user} en Archidekt`};
 const todo=all.filter(s=>!known||known[id(s)]!==al(s)),decks=[],fails=[];
 for(let i=0;i<todo.length;i+=4){
  await Promise.all(todo.slice(i,i+4).map(async s=>{try{const d=await pedir(`${base}mazo/${arch?s.id:s.publicId}`);decks.push(arch?deArchidekt(s,d):deMoxfield(s,d))}catch(e){fails.push(s.name)}}));
  await new Promise(r=>setTimeout(r,150))}
 return{decks,ids:all.map(id),fails}}

CFG.supabaseUrl=URL_;CFG.supabaseKey='nube'; // las páginas miran estos dos para saber que hay base
window.supabase={createClient:()=>({from:t=>new Consulta(t),functions:{invoke:async(n,{body})=>{
 try{return{data:await mazos(body),error:null}}catch(e){return{data:null,error:{message:e.message||String(e)}}}}}})};
})();
