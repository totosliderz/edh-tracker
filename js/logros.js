// EDH Tracker · Logros: medallas que cada jugador puede ganar (se ven en su perfil). Usan todas las partidas, sin filtro de paseo.
/* tipo de carta de cada commander (artefacto, encantamiento…), sacado de Scryfall y guardado en el navegador */
let TIPOS={};try{TIPOS=JSON.parse(localStorage.getItem('edh-tipos')||'{}')}catch(e){}
const tipoDe=c=>TIPOS[String(c).split(' // ')[0].toLowerCase()];
async function cargarTipos(){const names=[...new Set(db.decks.flatMap(d=>parts(d.commander)).map(n=>n.split(' // ')[0]))].filter(n=>tipoDe(n)===undefined);if(!names.length)return;
 try{for(let i=0;i<names.length;i+=75){const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:names.slice(i,i+75).map(name=>({name}))})});
   if(!r.ok)break;const j=await r.json();(j.data||[]).forEach(c=>TIPOS[c.name.split(' // ')[0].toLowerCase()]=(c.type_line||'').split(' // ')[0]);for(const x of j.not_found||[]){await sleep(110);const u=await fetch('https://api.scryfall.com/cards/named?fuzzy='+encodeURIComponent(x.name)).catch(()=>null); // nombres mal escritos o cortos
    const c=u&&u.ok?await u.json():null;TIPOS[x.name.toLowerCase()]=c?(c.type_line||'').split(' // ')[0]:''}await sleep(110)}
  try{localStorage.setItem('edh-tipos',JSON.stringify(TIPOS))}catch(e){}render()}catch(e){console.warn('Scryfall: tipos de commander',e)}}
const deckTipo=(d,t)=>d&&parts(d.commander).some(c=>(tipoDe(c)||'').includes(t));

/* recorre las partidas en orden y junta lo que necesita cada logro; det[clave] = con qué mazo, a quién o cuándo se ganó (la primera vez) */
function logrosData(){const M=active(),EV=db.events||[],R={},dk={};
 const get=p=>R[p]??={P:0,W:0,cur:0,best:0,lcur:0,lworst:0,decks:new Set,winDecks:new Set,wc:new Set,wid:new Set,ubW:0,ubDecks:new Set,lastWinDeck:null,lastDeck:null,
  same:0,sameMax:0,recent:[],diffMax:0,debuts:0,borrowOwners:new Set,lostTo:null,
  days:{},months:new Set,years:new Set,ev:{},mates:new Set,beaten:new Set,colors:{W:0,U:0,B:0,R:0,G:0},det:{},has:{}};
 const mark=(r,k,t)=>{if(!r.has[k]){r.has[k]=1;r.det[k]=t}};
 M.forEach(m=>{const n=m.seats.length,cu=m.date?` · ${fmtD(m.date)}`:'';
  const hot=m.seats.filter(s=>s.p!==m.winner&&R[s.p]&&R[s.p].cur>=3).map(s=>`${s.p} (${R[s.p].cur} seguidas)`); // rachas antes de esta partida
  const ev=m.date&&EV.find(e=>m.date>=e.start&&m.date<=e.end),here=new Set(m.seats.map(s=>s.p));
  m.seats.forEach(s=>{const r=get(s.p),d=deckBy(s.deck),won=m.winner===s.p,D=dk[s.deck]??={P:0,W:0},dn=`con ${cmd(s.deck)}`,dd=dn+cu;
   const first=r.P===0;r.P++;r.decks.add(s.deck);if(d?.ub)r.ubDecks.add(s.deck);
   (d?.colors||'').split('').forEach(c=>{if(c in r.colors)r.colors[c]++});
   m.seats.forEach(o=>{if(o.p===s.p)return;r.mates.add(o.p);if(won)r.beaten.add(o.p)});
   if(m.date){const x=r.days[m.date]??={P:0,W:0,wd:new Set};x.P++;if(won){x.W++;x.wd.add(s.deck)}r.months.add(m.date.slice(0,7));r.years.add(m.date.slice(0,4))}
   if(ev){const x=r.ev[ev.id]??={P:0,W:0,name:ev.name};x.P++;if(won)x.W++}
   r.same=r.lastDeck===s.deck?r.same+1:1;if(r.same>r.sameMax){r.sameMax=r.same;r.det.mono1=`${r.same} seguidas ${dn}`}
   r.recent.push(s.deck);if(r.recent.length>10)r.recent.shift();if(r.recent.length===10&&new Set(r.recent).size===10)mark(r,'nuncaRepite',`hasta el ${fmtD(m.date)}`);
   if(won){r.W++;r.cur++;r.best=Math.max(r.best,r.cur);if(r.lcur>=10)mark(r,'comeback',`tras ${r.lcur} sin ganar · ${dd}`);r.lcur=0;r.winDecks.add(s.deck);
    if(first)mark(r,'firstWin',dd);if(!D.P){r.debuts++;if(r.debuts>=3)mark(r,'debuts3',`el tercero: ${cmd(s.deck)}${cu}`)}
    if(D.P>=5&&!D.W)mark(r,'porfin',`${dn}, tras ${D.P} partidas${cu}`);
    if(r.lastDeck===s.deck&&r.lastWinDeck===s.deck)mark(r,'doblete',dd);r.lastWinDeck=s.deck;
    if(r.lostTo&&here.has(r.lostTo))mark(r,'revancha',`contra ${r.lostTo} · ${dd}`);
    if(hot.length)mark(r,'corta',`a ${hot.join(', ')}${cu}`);if(n>=5)mark(r,'big',`mesa de ${n} · ${dd}`);if(n===3)mark(r,'trio',dd);
    if(d){const c=(d.colors||'C').replace(/C/g,'');if(c.length<=2)c.split('').forEach(x=>r.wc.add(x)); // WUBRG solo con mazos de 1 o 2 colores
     r.wid.add(c||'C');
     if(d.ub){r.ubW++;mark(r,'ub',dd);if(r.ubW>=10)mark(r,'ub10',`la décima ${dn}${cu}`)}
     if(d.owner!==s.p){mark(r,'borrow',`${dn} de ${d.owner}${cu}`);r.borrowOwners.add(d.owner)}
     if(deckTipo(d,'Artifact'))mark(r,'artefacto',dd);if(deckTipo(d,'Enchantment'))mark(r,'encanta',dd);if(deckTipo(d,'Planeswalker'))mark(r,'pw',dd)}
    if(m.dur&&+m.dur<=45)mark(r,'fast',`${fmtDurL(+m.dur)} · ${dd}`);if(m.turns&&+m.turns<=6)mark(r,'turbo',`${m.turns} turnos · ${dd}`);
    if(m.dur&&+m.dur>=180)mark(r,'maraton',`${fmtDurL(+m.dur)} · ${dd}`);if(m.turns&&+m.turns>=15)mark(r,'aguante',`${m.turns} turnos · ${dd}`)}
   else{r.cur=0;r.lcur++;r.lworst=Math.max(r.lworst,r.lcur);r.lostTo=m.winner;if(m.dur&&+m.dur>=120)mark(r,'longLoss',`${fmtDurL(+m.dur)} · ganó ${m.winner}${cu}`)}
   r.lastDeck=s.deck;D.P++;if(won)D.W++})});
 const today=logicalToday(),lastPlay={};M.forEach(m=>m.seats.forEach(s=>{if(m.date)lastPlay[s.deck]=m.date}));
 const top=(arr,k)=>arr.reduce((a,b)=>!a||k(b)>k(a)?b:a,null);
 Object.entries(R).forEach(([p,r])=>{const own=db.decks.filter(d=>d.owner===p),live=own.filter(d=>!d.retired),dv=Object.entries(r.days);
  const ins=top(own,d=>dk[d.id]?.W||0);r.insignia=ins?dk[ins.id]?.W||0:0;if(ins)r.det.insignia=`${short(ins.commander)}: ${r.insignia} victorias`;
  const fi=top(own,d=>dk[d.id]?.P||0);r.fiel=fi?dk[fi.id]?.P||0:0;if(fi)r.det.fiel=`${short(fi.commander)}: ${r.fiel} partidas`;
  const fe=own.filter(d=>dk[d.id]&&dk[d.id].P>=10&&!dk[d.id].W);r.feCiega=fe.length?1:0;if(fe.length)r.det.feCiega=fe.map(d=>`${short(d.commander)} (${dk[d.id].P})`).join(', ');
  const tl=live.filter(d=>lastPlay[d.id]&&(new Date(today)-new Date(lastPlay[d.id]))/864e5>=365);r.telarana=tl.length?1:0;if(tl.length)r.det.telarana=tl.map(d=>`${short(d.commander)} (desde ${fmtD(lastPlay[d.id])})`).join(', ');
  const tr=top(dv,x=>x[1].W);r.triplete=tr?tr[1].W:0;if(tr)r.det.triplete=`${tr[1].W} el ${fmtD(tr[0])}`;
  const tm=top(dv,x=>x[1].wd.size);r.tresMazos=tm?tm[1].wd.size:0;if(tm)r.det.tresMazos=`${[...tm[1].wd].map(cmd).join(', ')} · ${fmtD(tm[0])}`;
  const lj=top(dv,x=>x[1].P);r.juntaLarga=lj?lj[1].P:0;if(lj)r.det.juntaLarga=`${lj[1].P} el ${fmtD(lj[0])}`;
  const pf=dv.find(x=>x[1].P>=3&&x[1].W===x[1].P);r.perfecto=pf?1:0;if(pf)r.det.perfecto=`${pf[1].W} de ${pf[1].P} el ${fmtD(pf[0])}`;
  const dn=dv.find(x=>x[1].P>=5&&!x[1].W);r.diaNegro=dn?1:0;if(dn)r.det.diaNegro=`0 de ${dn[1].P} el ${fmtD(dn[0])}`;
  const pa=Object.values(r.ev).find(x=>x.P>=5&&!x.W);r.paseoAmargo=pa?1:0;if(pa)r.det.paseoAmargo=`${pa.name}: 0 de ${pa.P}`;
  r.evP=Object.keys(r.ev).length;if(r.evP)r.det.evP=Object.values(r.ev).map(x=>x.name).join(', ');
  r.guilds=[...r.wid].filter(c=>c.length===2);r.det.guilds=r.guilds.map(c=>GUILDS[c]||c).join(', ');
  r.det.borrow3=[...r.borrowOwners].join(', ');
  const others=Object.keys(R).filter(x=>x!==p);r.miss=others.filter(x=>!r.mates.has(x));r.notBeaten=others.filter(x=>!r.beaten.has(x));
  r.elo=(r.W+25)/(r.P+100)*5000;r.wr=r.P?r.W/r.P:0;r.devoto={};r.reyPaseo=[]});
 // únicos: los tiene solo uno (o los empatados)
 const reg=Object.entries(R).filter(([,r])=>r.P>=20);
 'WUBRG'.split('').forEach(c=>{const b=top(reg,([,r])=>r.colors[c]/r.P);if(b){const r=b[1];r.devoto[c]=1;r.det['dev'+c]=`juega ${CNAME[c].toLowerCase()} en el ${Math.round(r.colors[c]/r.P*100)}% de sus partidas, más que nadie`}});
 EV.forEach(e=>{const w=Object.values(R).map(r=>r.ev[e.id]?.W||0),mx=Math.max(0,...w);if(mx<3)return;Object.values(R).forEach(r=>{if((r.ev[e.id]?.W||0)===mx){r.reyPaseo.push(`${e.name} (${mx} victorias)`);r.det.reyPaseo=r.reyPaseo.join(', ')}})});
 const uno=top(Object.entries(R),([,r])=>r.elo);if(uno){uno[1].numeroUno=1;uno[1].det.uno=`${Math.round(uno[1].elo)} de winrate suavizado`}
 return R}

/* lista de logros: v = valor actual, goal = meta (número o función), k = clave del detalle. Los negativos (neg) llevan 🥀; únicos (solo) los tiene uno */
const LOGROS=(()=>{const L=[];let cat=0;const add=(ic,n,d,v,goal=1,o={})=>L.push({ic,n,d,v,goal,cat,...o}),has=k=>r=>r.has[k]?1:0;
 cat=0; // partidas y victorias
 [[1,'🎲','Primera mesa'],[10,'🃏','Habitual'],[25,'📚','Fichado'],[50,'🏛️','Pilar del grupo'],[100,'💯','Centenario'],[200,'🗿','Leyenda viva'],[300,'🌌','Eterno']].forEach(([g,ic,n])=>add(ic,n,`Jugar ${g} ${g===1?'partida':'partidas'}`,r=>r.P,g));
 [[1,'👑','Primera corona'],[5,'✋','Cinco coronas'],[10,'🔟','Diez coronas'],[25,'🏆','Cazador de coronas'],[50,'💎','Coleccionista de coronas'],[100,'🌟','Rey de reyes']].forEach(([g,ic,n])=>add(ic,n,`Ganar ${g} ${g===1?'partida':'partidas'}`,r=>r.W,g));
 [[2,'✌️','Doble'],[3,'🔥','En llamas'],[5,'☄️','Imparable'],[7,'🐉','Dragón']].forEach(([g,ic,n])=>add(ic,n,`Ganar ${g} partidas seguidas`,r=>r.best,g));
 add('🌅','Debut soñado','Ganar tu primera partida',has('firstWin'),1,{k:'firstWin'});
 add('🎉','Triple estreno','Ganar la primera partida de 3 mazos distintos',r=>r.debuts,3,{k:'debuts3'});
 add('🙏','Por fin','Ganar con un mazo que llevaba 5 o más partidas sin ganar',has('porfin'),1,{k:'porfin'});
 add('🔁','Doblete','Ganar dos partidas seguidas con el mismo mazo',has('doblete'),1,{k:'doblete'});
 add('😤','Revancha','Ganarle justo a quien te ganó la partida anterior',has('revancha'),1,{k:'revancha'});
 add('🎩','Triplete','Ganar 3 partidas en un mismo día',r=>r.triplete,3,{k:'triplete'});
 add('🧰','Tres mazos, tres coronas','Ganar con 3 mazos distintos en un mismo día',r=>r.tresMazos,3,{k:'tresMazos'});
 add('☀️','Día perfecto','Ganar todas las partidas de un día (mínimo 3)',r=>r.perfecto,1,{k:'perfecto'});
 add('🦅','Resurrección','Ganar después de 10 o más partidas seguidas sin ganar',has('comeback'),1,{k:'comeback'});
 add('✂️','Corta rachas','Ganarle a alguien que venía con 3 o más victorias seguidas',has('corta'),1,{k:'corta'});
 cat=1; // colores
 add('🎨','Maestro WUBRG','Ganar con los 5 colores usando mazos de 1 o 2 colores',r=>r.wc.size,5,{miss:r=>'WUBRG'.split('').filter(c=>!r.wc.has(c)).map(c=>CNAME[c].toLowerCase())});
 add('🤝','Diplomático','Ganar con 5 gremios distintos (mazos de 2 colores)',r=>r.guilds.length,5,{k:'guilds'});
 add('🏙️','Ciudadano de Ravnica','Ganar con los 10 gremios',r=>r.guilds.length,10,{miss:r=>Object.keys(GUILDS).filter(c=>c.length===2&&/^[WUBRG]+$/.test(c)&&!r.guilds.includes(c)).map(c=>GUILDS[c])});
 add('🦎','Camaleón','Ganar con 10 identidades de color distintas',r=>r.wid.size,10);
 [['W','🤍','Devoto del blanco'],['U','💙','Devoto del azul'],['B','🖤','Devoto del negro'],['R','❤️','Devoto del rojo'],['G','💚','Devoto del verde']].forEach(([c,ic,n])=>
  add(ic,n,`Ser quien más juega ${CNAME[c].toLowerCase()} (en % de sus partidas, mínimo 20)`,r=>r.devoto[c]||0,1,{k:'dev'+c,solo:1}));
 cat=2; // commanders
 add('⚙️','Herrero','Ganar con un commander artefacto',has('artefacto'),1,{k:'artefacto'});
 add('🔮','Encantador','Ganar con un commander encantamiento',has('encanta'),1,{k:'encanta'});
 add('🧙','Caminante','Ganar con un planeswalker de commander',has('pw'),1,{k:'pw'});
 add('🛸','Viajero del multiverso','Ganar con un mazo Universes Beyond',has('ub'),1,{k:'ub'});
 add('🌠','Domador del UB','Ganar 10 partidas con mazos Universes Beyond',r=>r.ubW,10,{k:'ub10'});
 add('🪐','Fan del UB','Jugar 5 mazos Universes Beyond distintos',r=>r.ubDecks.size,5);
 cat=3; // mazos
 add('🔭','Curioso','Jugar 5 mazos distintos',r=>r.decks.size,5);
 add('🧭','Explorador','Jugar 10 mazos distintos',r=>r.decks.size,10);
 add('🗺️','Trotamundos','Jugar 20 mazos distintos',r=>r.decks.size,20);
 add('🏰','Museo andante','Jugar 30 mazos distintos',r=>r.decks.size,30);
 add('🎭','Versátil','Ganar con 5 mazos distintos',r=>r.winDecks.size,5);
 add('🪞','Mil caras','Ganar con 10 mazos distintos',r=>r.winDecks.size,10);
 add('🎲','Nunca repite','Jugar 10 partidas seguidas, cada una con un mazo distinto',has('nuncaRepite'),1,{k:'nuncaRepite'});
 add('💞','Monógamo','Jugar 10 partidas seguidas con el mismo mazo',r=>r.sameMax,10,{k:'mono1'});
 add('🚩','Mazo insignia','Que un mazo tuyo gane 10 partidas',r=>r.insignia,10,{k:'insignia'});
 add('💍','Fiel','Que un mazo tuyo se juegue 30 veces',r=>r.fiel,30,{k:'fiel'});
 add('🤲','Préstamo ganador','Ganar con un mazo de otro jugador',has('borrow'),1,{k:'borrow'});
 add('🃏','Comodín','Ganar con mazos de 3 jugadores distintos (no tuyos)',r=>r.borrowOwners.size,3,{k:'borrow3'});
 cat=4; // rivales y juntas
 add('🫂','Todos contra todos','Compartir mesa con todos los jugadores',r=>r.mates.size,r=>r.mates.size+r.miss.length,{miss:r=>r.miss});
 add('⚔️','Verdugo','Ganarle a 10 jugadores distintos',r=>r.beaten.size,10,{miss:r=>r.notBeaten});
 add('🍻','Clavo fijo','Jugar en 10 juntas distintas',r=>Object.keys(r.days).length,10);
 add('🏠','De la casa','Jugar en 25 juntas distintas',r=>Object.keys(r.days).length,25);
 add('🌙','Junta eterna','Jugar 8 partidas en un mismo día',r=>r.juntaLarga,8,{k:'juntaLarga'});
 add('📅','Todo el año','Jugar en 12 meses distintos',r=>r.months.size,12);
 add('🕰️','Veterano','Jugar en 2 años distintos',r=>r.years.size,2);
 add('🏕️','Paseante','Jugar en un paseo (GP)',r=>r.evP,1,{k:'evP'});
 add('🚐','Gira completa','Jugar en todos los paseos',r=>r.evP,()=>(db.events||[]).length||1,{miss:r=>(db.events||[]).filter(e=>!r.ev[e.id]).map(e=>e.name)});
 add('🥇','Rey del paseo','Ser quien más ganó en un paseo (mínimo 3 victorias)',r=>r.reyPaseo.length?1:0,1,{k:'reyPaseo',solo:1});
 cat=5; // partidas especiales
 add('⚡','Relámpago','Ganar una partida de 45 minutos o menos',has('fast'),1,{k:'fast'});
 add('🏎️','Turbo','Ganar en 6 turnos o menos',has('turbo'),1,{k:'turbo'});
 add('🐢','Aguante','Ganar una partida de 15 turnos o más',has('aguante'),1,{k:'aguante'});
 cat=6; // ranking (siempre con el winrate suavizado, aunque esté activo el ELO real)
 add('🛡️','Platino','Llegar a Platinum (winrate suavizado 1350 o más)',r=>Math.round(r.elo),1350);
 add('💎','Diamante','Llegar a Diamond (winrate suavizado 1500 o más)',r=>Math.round(r.elo),1500);
 add('🏅','Challenger','Llegar a Challenger (winrate suavizado 1650 o más)',r=>Math.round(r.elo),1650);
 add('☝️','Número uno','Estar primero en el ranking (winrate suavizado)',r=>r.numeroUno||0,1,{k:'uno',solo:1});
 add('📈','Constante','Winrate de 30% o más con 50 partidas o más',r=>r.P>=50&&r.wr>=.3?1:0);
 add('🦾','Mano de hierro','Winrate de 40% o más con 30 partidas o más',r=>r.P>=30&&r.wr>=.4?1:0);
 cat=7; // negativos
 const neg={neg:true};
 add('🥀','Mala racha','Perder 10 partidas seguidas',r=>r.lworst,10,neg);
 add('🥀','Nube negra','Perder 20 partidas seguidas',r=>r.lworst,20,neg);
 add('🥀','Día negro','Jugar 5 o más partidas en un día sin ganar ninguna',r=>r.diaNegro,1,{...neg,k:'diaNegro'});
 add('🥀','Paseo amargo','Jugar 5 o más partidas en un paseo sin ganar ninguna',r=>r.paseoAmargo,1,{...neg,k:'paseoAmargo'});
 add('🥀','Fe ciega','Jugar un mazo tuyo 10 veces sin que gane nunca',r=>r.feCiega,1,{...neg,k:'feCiega'});
 add('🥀','Tiempo perdido','Perder una partida de 2 horas o más',has('longLoss'),1,{...neg,k:'longLoss'});
 add('🥀','Telarañas','Tener un mazo armado que no se juega hace un año',r=>r.telarana,1,{...neg,k:'telarana'});
 return L})();
const logroOk=(l,r)=>l.v(r)>=(typeof l.goal==='function'?l.goal(r):l.goal);

function logrosHTML(name){const R=logrosData(),r=R[name];if(!r)return'';
 const rows=LOGROS.map(l=>{const g=typeof l.goal==='function'?l.goal(r):l.goal,v=l.v(r),ok=v>=g,who=Object.keys(R).filter(p=>logroOk(l,R[p])).sort((a,b)=>a.localeCompare(b,'es')),miss=l.miss?l.miss(r):[];return{...l,g,v,ok,who,det:l.k&&r.det[l.k],miss}});
 const won=rows.filter(x=>x.ok),ord=(a,b)=>a.neg-b.neg||a.who.length-b.who.length||a.cat-b.cat,pos=won.filter(x=>!x.neg).sort(ord),neg=won.filter(x=>x.neg).sort(ord),lock=rows.filter(x=>!x.ok).sort(ord);
 const rare=x=>{if(!x.who.length)return`<small class="rare">${x.solo?'lo tiene uno solo · ':''}nadie lo tiene aún</small>`;
  const t=x.who.length===1?(x.ok?'solo tú lo tienes':'lo tiene 1 jugador'):`lo tienen ${x.who.length} jugadores`,list=x.who.join(', ');
  return`<details class="who"><summary class="rare" data-tip="${esc(list)}">${t} <span class="ibtn" aria-hidden="true">i</span></summary><small>${esc(list)}</small></details>`};
 const card=x=>`<div class="logro${x.ok?'':' off'}${x.neg?' neg':''}"><span class="mico" aria-hidden="true">${x.ic}</span><span><b>${esc(x.n)}</b><small>${esc(x.d)}</small>`+
  (x.ok&&x.det?`<small class="ldet">${esc(x.det)}</small>`:'')+
  (!x.ok&&x.g>1?`<span class="lbar" aria-hidden="true"><i style="width:${Math.min(100,Math.max(0,x.v/x.g*100))}%"></i></span><small>${Math.max(0,x.v)} de ${x.g}</small>`:'')+
  (!x.ok&&x.miss.length&&x.miss.length<=6?`<small>Falta: ${esc(x.miss.join(', '))}</small>`:'')+rare(x)+`</span></div>`;
 return`<div class="card" style="margin-top:14px"><h3>Logros · ${pos.length} de ${rows.filter(x=>!x.neg).length}${neg.length?` <span class="note">(y ${neg.length} 🥀)</span>`:''}</h3>
 <p class="note">Cuentan todas las partidas, sin importar el filtro de paseo. Los grises todavía no los tiene: ahí dice cómo ganarlos. Toca la <b>i</b> para ver quién más lo tiene.</p>
 ${won.length?`<div class="logros">${[...pos,...neg].map(card).join('')}</div>`:''}
 ${lock.length?`<h4 class="lhead">Por ganar (${lock.length})</h4><div class="logros">${lock.map(card).join('')}</div>`:''}</div>`}

/* aviso al agregar partidas: foto de los logros antes de guardar y popup con los nuevos de los jugadores de esas partidas */
function logrosSnap(){const R=logrosData(),o={};for(const p in R)o[p]=new Set(LOGROS.filter(l=>logroOk(l,R[p])).map(l=>l.n));return o}
function avisarLogros(antes,jugadores){const R=logrosData(),nuevos=[];
 [...new Set(jugadores)].forEach(p=>{const r=R[p];if(!r)return;LOGROS.forEach(l=>{if(logroOk(l,r)&&!antes[p]?.has(l.n))nuevos.push({p,l,det:l.k&&r.det[l.k]})})});
 if(!nuevos.length)return;
 const d=document.createElement('dialog');d.className='ldlg';
 d.innerHTML=`<div class="dlg"><h2>${nuevos.some(x=>!x.l.neg)?'🎉 ¡Nuevo logro!':'🥀 Logro de los malos'}</h2><div class="logros">${nuevos.sort((a,b)=>a.l.neg-b.l.neg).map(x=>`<div class="logro${x.l.neg?' neg':''}"><span class="mico" aria-hidden="true">${x.l.ic}</span><span><b>${esc(x.p)}: ${esc(x.l.n)}</b><small>${esc(x.l.d)}</small>${x.det?`<small class="ldet">${esc(x.det)}</small>`:''}</span></div>`).join('')}</div>
 <div class="row" style="margin:14px 0 0;justify-content:flex-end"><button class="btn">Genial</button></div></div>`;
 document.body.appendChild(d);const close=()=>{d.close();d.remove()};d.querySelector('.btn').onclick=close;d.addEventListener('click',e=>{if(e.target===d)close()});d.addEventListener('cancel',()=>setTimeout(()=>d.remove()));d.showModal()}
