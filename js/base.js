// EDH Tracker · Base: datos (Supabase o modo local), guardar, utilidades, stats y helpers de tablas/gráficos. Va primero.
/* ================= datos ================= */
const seed=window.EDH_SEED;
const GUILDS=seed.guilds;
const CFG=window.EDH_CONFIG||{};
const sb=(CFG.supabaseUrl&&CFG.supabaseKey&&window.supabase)?window.supabase.createClient(CFG.supabaseUrl.trim().replace(/\/(rest\/v1)?\/?$/,''),CFG.supabaseKey.trim()):null;
const KEY='edh-tracker-v2';
let db={players:[],decks:[],matches:[],ideas:[]};

const note=(t,ms=2500)=>{const n=document.getElementById('savedNote');n.textContent=t;clearTimeout(note.t);if(ms)note.t=setTimeout(()=>n.textContent='',ms)};
const saveLocal=()=>{if(sb)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){}};
const fromRow=r=>({id:r.id,date:r.played_on,turns:r.turns,dur:r.duration_min,winner:r.winner,seats:r.seats,note:r.note||'',deleted:!!r.deleted_at});
const deckFromRow=r=>({id:r.id,commander:r.commander,owner:r.owner,colors:r.colors||'',ub:r.ub,list:r.list_url||'',retired:r.retired});

const DEFAULT_EVENTS=[{id:1,name:'#1 GP LIMACHE 2025',start:'2025-08-08',end:'2025-08-10'},{id:2,name:'#2 GP TUNQUEN 2026',start:'2026-04-30',end:'2026-05-02'},{id:3,name:'#3 GP RAPEL 2026',start:'2026-10-09',end:'2026-10-12'}];
async function load(){
 if(sb){
  const q=t=>sb.from(t).select('*').then(({data,error})=>{if(error)throw error;return data});
  const[pl,dk,mt,id]=await Promise.all([q('players'),q('decks'),sb.from('matches').select('*').order('id').then(({data,error})=>{if(error)throw error;return data}),q('ideas')]);
  db={players:pl.map(p=>p.name),decks:dk.map(deckFromRow),matches:mt.map(fromRow),ideas:id.filter(i=>!i.deleted_at).map(i=>({id:i.id,name:i.name,rule:i.rule,type:i.kind}))};
  const ev=await sb.from('events').select('*').order('start_date');db.events=ev.error?null:ev.data.map(r=>({id:r.id,name:r.name,start:r.start_date,end:r.end_date}));
 }else{
  let l=null;try{l=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  db=l&&l.matches?l:structuredClone({players:seed.players,decks:seed.decks,matches:seed.matches,ideas:seed.ideas});
  db.events??=structuredClone(DEFAULT_EVENTS);
  let n=Math.max(0,...db.ideas.map(x=>x.id||0));db.ideas.forEach(x=>{if(!x.id)x.id=++n});
 }
}
const store={
 async saveEvent(ev){
  if(sb){const row={name:ev.name,start_date:ev.start,end_date:ev.end};
   const r=ev.id?await sb.from('events').update(row).eq('id',ev.id).select().single():await sb.from('events').insert(row).select().single();
   if(r.error)throw r.error;ev={id:r.data.id,name:r.data.name,start:r.data.start_date,end:r.data.end_date}}
  else if(!ev.id)ev.id=Math.max(0,...db.events.map(x=>x.id))+1;
  const i=db.events.findIndex(x=>x.id===ev.id);i>=0?db.events[i]=ev:db.events.push(ev);db.events.sort((a,b)=>a.start.localeCompare(b.start));saveLocal();return ev},
 async saveMatch(m){
  if(sb){const row={played_on:m.date,turns:m.turns||null,duration_min:m.dur||null,winner:m.winner,seats:m.seats};
   if(m.note||m.hadNote)row.note=m.note||null; // solo si hay comentario: así no falla si falta la columna
   const r=m.id?await sb.from('matches').update(row).eq('id',m.id).select().single():await sb.from('matches').insert(row).select().single();
   if(r.error)throw r.error;m=fromRow(r.data)}
  else if(!m.id)m.id=Math.max(0,...db.matches.map(x=>x.id))+1;
  delete m.hadNote;const i=db.matches.findIndex(x=>x.id===m.id);i>=0?db.matches[i]=m:db.matches.push(m);saveLocal();return m},
 async setDeleted(id,flag){
  if(sb){const r=await sb.from('matches').update({deleted_at:flag?new Date().toISOString():null}).eq('id',id);if(r.error)throw r.error}
  db.matches.find(x=>x.id===id).deleted=flag;saveLocal()},
 async saveDeck(d){
  if(sb){const r=await sb.from('decks').upsert({id:d.id,commander:d.commander,owner:d.owner,colors:d.colors,ub:!!d.ub,list_url:d.list||null,retired:!!d.retired});if(r.error)throw r.error}
  const i=db.decks.findIndex(x=>x.id===d.id);i>=0?db.decks[i]=d:db.decks.push(d);saveLocal()},
 async saveIdea(i){
  if(sb){const row={name:i.name||null,rule:i.rule,kind:i.type};
   const r=i.id?await sb.from('ideas').update(row).eq('id',i.id).select().single():await sb.from('ideas').insert(row).select().single();
   if(r.error)throw r.error;i={id:r.data.id,name:r.data.name,rule:r.data.rule,type:r.data.kind}}
  else if(!i.id)i.id=Math.max(0,...db.ideas.map(x=>x.id||0))+1;
  const k=db.ideas.findIndex(x=>x.id===i.id);k>=0?db.ideas[k]=i:db.ideas.push(i);saveLocal();return i},
 async deleteIdea(id){ // borrado suave: queda en la tabla con deleted_at
  if(sb){const r=await sb.from('ideas').update({deleted_at:new Date().toISOString()}).eq('id',id).select().single();if(r.error)throw r.error}
  db.ideas=db.ideas.filter(x=>x.id!==id);saveLocal()},
 async addPlayer(n){
  if(sb){const r=await sb.from('players').insert({name:n});if(r.error)throw r.error}
  db.players.push(n);saveLocal()}
};
const safe=async f=>{try{return await f()}catch(e){console.error(e);note('Error al guardar: '+(e.message||e),6000);throw e}};

/* ================= utilidades ================= */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>isFinite(x)?(x*100).toFixed(1)+'%':'–';
const fmtD=d=>{if(!d)return'Sin fecha';const[y,m,dd]=d.split('-');return`${+dd}/${+m}/${y}`};
const COL={W:'var(--mW)',U:'var(--mU)',B:'var(--mB)',R:'var(--mR)',G:'var(--mG)',C:'var(--mC)'};
const CNAME={W:'Blanco',U:'Azul',B:'Negro',R:'Rojo',G:'Verde'};
const pips=c=>`<span class="pips" title="${esc(c||'?')}">${(c||'?').split('').map(x=>`<i class="pip" style="background:${COL[x]||'transparent'}"></i>`).join('')}</span>`;
/* ELO: por defecto winrate suavizado (planilla); botón "Real ELO" cambia a ELO multijugador partida a partida */
let eloReal=false;try{eloReal=localStorage.getItem('edh-elo')==='real'}catch(e){}
const DIVCUT=()=>eloReal?[1600,1540,1515,1490,1460]:[1650,1500,1350,1200,1120];
const division=e=>{const c=DIVCUT();return e>=c[0]?'Challenger':e>=c[1]?'Diamond':e>=c[2]?'Platinum':e>=c[3]?'Gold':e>=c[4]?'Silver':'Bronze'};
const divText=()=>{const c=DIVCUT();return`Divisiones: Challenger ≥${c[0]}, Diamond ≥${c[1]}, Platinum ≥${c[2]}, Gold ≥${c[3]}, Silver ≥${c[4]}.`};
const eloBtn=()=>`<button class="chip elobtn ${eloReal?'on':''}" data-elomode aria-pressed="${eloReal}" title="Cambiar entre winrate suavizado y ELO real">Real ELO</button>`;
const ELO_K=32,ELO_BASE=1500;
/* ELO real: partidas en orden de fecha; el ganador le gana a cada rival de la mesa (duelos de a pares).
   K=32 por partida, repartido entre los rivales (K/(n-1) por duelo). Todos parten en 1500. */
function realElo(M){const P={},D={};
 const play=(T,ids,w)=>{if(w<0||ids.length<2)return;ids.forEach(i=>T[i]??=ELO_BASE);const k=ELO_K/(ids.length-1),win=ids[w],rw=T[win],d={};
  ids.forEach((id,i)=>{if(i===w)return;const x=k/(1+10**((rw-T[id])/400));d[win]=(d[win]||0)+x;d[id]=(d[id]||0)-x});
  for(const i in d)T[i]+=d[i]};
 M.forEach(m=>{const w=m.seats.findIndex(s=>s.p===m.winner);play(P,m.seats.map(s=>s.p),w);play(D,m.seats.map(s=>s.deck),w)});
 return{P,D}}
const slug=s=>s.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const deckBy=id=>db.decks.find(d=>d.id===id);
const PSEP=/\s+(?:&|\/)\s+/;                                  // "A & B" = commanders partner (no corta "A // B" de cartas de dos caras)
const parts=c=>String(c||'').split(PSEP).filter(Boolean);
const short=c=>{const p=parts(c);return p.length>1?p.map(x=>x.split(',')[0]).join(' & '):c};
const cmd=id=>{const d=deckBy(id);return d?short(d.commander):id};
const active=()=>db.matches.filter(m=>!m.deleted).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||a.id-b.id);
/* paseos (GP): filtro global de fechas para todas las stats */
let evSel=null;try{evSel=+localStorage.getItem('edh-event')||null}catch(e){}
const curEvent=()=>evSel&&(db.events||[]).find(e=>e.id===evSel)||null;
const scoped=()=>{const e=curEvent();const M=active();return e?M.filter(m=>m.date&&m.date>=e.start&&m.date<=e.end):M};
const artUrl=c=>'https://api.scryfall.com/cards/named?format=image&version=art_crop&fuzzy='+encodeURIComponent(String(c).split(' // ')[0]);
const artHTML=c=>{const p=parts(c);return p.length>1?`<div class="art arts2">${p.map(x=>`<img alt="Arte de ${esc(x)}" src="${esc(artUrl(x))}" onerror="this.style.visibility='hidden'">`).join('')}</div>`:`<img class="art" alt="Arte de ${esc(c)}" src="${esc(artUrl(c))}" onerror="this.remove()">`};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function scry(commander){
 const ps=parts(commander),ci=new Set(),found=[];let ub=false;
 for(const part of ps){
  const r=await fetch('https://api.scryfall.com/cards/named?fuzzy='+encodeURIComponent(part));await sleep(110);
  if(!r.ok)continue;const c=await r.json();found.push(c.name);(c.color_identity||[]).forEach(x=>ci.add(x));
  const u=await fetch('https://api.scryfall.com/cards/search?q='+encodeURIComponent(`!"${c.name}" is:ub not:reprint`));await sleep(110);
  if(u.ok)ub=true;
 }
 if(!found.length)return null;
 return{colors:'WUBRG'.split('').filter(x=>ci.has(x)).join('')||'C',ub,found};
}

const fmtDur=n=>n?`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`:'';
const fmtDurL=n=>n>=60?`${Math.floor(n/60)} h ${n%60?String(n%60).padStart(2,'0')+' min':''}`.trim():`${n} min`;
const parseDur=s=>{s=(s||'').trim();if(!s)return 0;let h,m;
 if(s.includes(':')){[h,m]=s.split(':').map(x=>parseInt(x||'0',10))}else{const d=s.replace(/\D/g,'');if(!d)return NaN;if(d.length<=2){h=0;m=+d}else{h=+d.slice(0,-2);m=+d.slice(-2)}}
 if(!(h>=0)||!(m>=0)||m>59||h>12)return NaN;return h*60+m};

/* incomplete beta → cuantiles, igual que BETA.INV de la planilla */
const lgamma=x=>{const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.1208650973866179e-2,-.5395239384953e-5];let y=x,t=x+5.5;t-=(x+.5)*Math.log(t);let s=1.000000000190015;for(const v of c)s+=v/++y;return-t+Math.log(2.5066282746310005*s/x)};
const betacf=(a,b,x)=>{let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;d=1/(Math.abs(d)<1e-30?1e-30:d);let h=d;for(let m=1;m<200;m++){let m2=2*m,aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;d=1/(Math.abs(d)<1e-30?1e-30:d);c=1+aa/c;h*=d*c;aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;d=1/(Math.abs(d)<1e-30?1e-30:d);c=1+aa/c;const del=d*c;h*=del;if(Math.abs(del-1)<3e-12)break}return h};
const ibeta=(x,a,b)=>{if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b};
const betaInv=(p,a,b)=>{let lo=0,hi=1;for(let i=0;i<60;i++){const m=(lo+hi)/2;ibeta(m,a,b)<p?lo=m:hi=m}return(lo+hi)/2};

function stats(all=false){
 const M=all?active():scoped(),P={},D={};const dates=new Set(),turns=[],durs=[],h2h={};
 M.forEach(m=>{if(m.date)dates.add(m.date);if(m.turns)turns.push(+m.turns);if(m.dur)durs.push(+m.dur);const n=m.seats.length;
  m.seats.forEach(s=>{
   const p=P[s.p]??={name:s.p,P:0,W:0,pod:0,colors:{W:0,U:0,B:0,R:0,G:0},streak:0,best:0,borrowed:0};
   const won=m.winner===s.p,dk=deckBy(s.deck);
   p.P++;p.pod+=n;if(won){p.W++;p.streak++;p.best=Math.max(p.best,p.streak)}else p.streak=0;
   if(dk&&dk.owner!==s.p)p.borrowed++;
   (dk?.colors||'').split('').forEach(c=>{if(c in p.colors)p.colors[c]++});
   const d=D[s.deck]??={P:0,W:0,pilots:{},last:null};d.P++;if(won)d.W++;d.pilots[s.p]=(d.pilots[s.p]||0)+1;d.last=m.date;
   m.seats.forEach(o=>{if(o.p===s.p)return;const r=h2h[s.p+'|'+o.p]??={g:0,w:0};r.g++;if(won)r.w++});
  })});
 const players=Object.values(P).map(p=>{const L=p.P-p.W,avgPod=p.pod/p.P;return{...p,L,wr:p.W/p.P,elo:(p.W+25)/(p.P+100)*5000,avgPod,exp:1/avgPod,
  lo:betaInv(.05,1+p.W,L+1),hi:betaInv(.95,1+p.W,L+1)}});
 const RE=eloReal?realElo(M):null;if(RE)players.forEach(p=>p.elo=RE.P[p.name]??ELO_BASE);
 players.sort((a,b)=>b.elo-a.elo);
 players.forEach((p,i)=>p.rank=i+1);
 const decks=db.decks.map(dk=>{const s=D[dk.id]||{P:0,W:0,pilots:{},last:null};const elo=!s.P?null:RE?RE.D[dk.id]??ELO_BASE:(s.W+5)/(s.P+20)*5000;return{...dk,P:s.P,W:s.W,L:s.P-s.W,wr:s.P?s.W/s.P:NaN,elo,div:elo?division(elo):'–',pilots:s.pilots,last:s.last}});
 [...decks].filter(d=>d.elo).sort((a,b)=>b.elo-a.elo).forEach((d,i)=>d.rank=i+1);
 const byDate={};M.forEach(m=>{if(m.date)byDate[m.date]=(byDate[m.date]||0)+1});
 return{M,players,decks,sessions:Object.entries(byDate).sort(),dates,turns,durs,h2h};
}

const tip=document.getElementById('tip');
document.addEventListener('pointermove',e=>{const t=e.target.closest?.('[data-tip]');if(t){tip.textContent=t.dataset.tip;tip.style.display='block';tip.style.left=Math.min(e.clientX+12,innerWidth-270)+'px';tip.style.top=(e.clientY+12)+'px'}else tip.style.display='none'});
const observers=[];
function chart(id,draw){const s=document.getElementById(id);if(!s)return;const ro=new ResizeObserver(()=>draw(s,s.clientWidth,s.clientHeight));ro.observe(s);observers.push(ro)}
const deckCell=d=>`<b title="${esc(d.commander)}">${esc(short(d.commander))}</b>${d.ub?' <span class="div">UB</span>':''}`;

/* ================= vistas ================= */
const V={};
/* orden de tablas: toca un título para ordenar; otra vez para invertir */
const SORT={cold:{k:'P',d:-1},rank:{k:'elo',d:-1},mazos:{k:'elo',d:-1},own:{k:'P',d:-1},opp:{k:'g',d:-1},col:{k:'P',d:-1}};
const ASC=new Set(['name','commander','owner','o','c','rank']);
function sortRows(rows,t,get=(r,k)=>r[k]){const{k,d}=SORT[t];const bad=v=>v==null||v===''||(typeof v==='number'&&!isFinite(v));
 return[...rows].sort((a,b)=>{const x=get(a,k),y=get(b,k);if(bad(x)&&bad(y))return 0;if(bad(x))return 1;if(bad(y))return-1;return(typeof x==='string'?x.localeCompare(y,'es'):x-y)*d})}
const TH=(t,k,label,cls='n',extra='')=>`<th class="${cls}" data-sort="${t}:${k}" ${extra}>${label}${SORT[t].k===k?(SORT[t].d<0?' ▾':' ▴'):''}</th>`;
const logicalToday=()=>{const d=new Date(Date.now()-6*36e5);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const daysAgo=iso=>{if(!iso)return'';const n=Math.round((new Date(logicalToday())-new Date(iso))/864e5);return n<=0?'hoy':n===1?'ayer':`hace ${n} días`};
const rid=id=>id.replace(/[^a-z0-9-]/g,'_');
