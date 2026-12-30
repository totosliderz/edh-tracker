// EDH Tracker · Ventana Importar partidas pegando texto.
/* ================= importar partidas pegando texto ================= */
/* Formato del chat: 4 commanders por partida (uno por línea o separados por coma), el ganador con "W" y la fecha.
   El jugador sale del dueño del mazo; si un commander tiene varios dueños se resuelve por descarte en la partida.
   Todo lo dudoso queda marcado y no se guarda hasta que alguien lo elija a mano. */
const idlg=document.getElementById('idlg');let imp=[];
const DAY=864e5,isoAdd=(iso,n)=>new Date(Date.parse(iso+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
const WMARK=/[(\[]\s*(?:w|win|winner|gan[oó]|ganador)\s*[)\]]|👑|🏆|♛|✅|(?:^|\s)[-–:]?\s*(?:w|win|winner|gan[oó]|ganador)\s*[:\-–!]?(?=\s|$)/gi;
const clean=s=>norm(String(s||'')).replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const WDAYS=['domingo','lunes','martes','miercoles','jueves','viernes','sabado'];
/* palabras que pueden ir antes de la duración: "tiempo: 2hrs30", "duracion 30m", "t 1:30" */
const DLBL='(?:tiempo|duraci[oó]n|dur[oó]?|time|t)[\\s:=.\\-]*(?:de\\s+)?',durRe=s=>new RegExp('(?:\\b'+DLBL+'|\\b)'+s,'i');
/* fecha dentro de una línea: 12/12, 12-12-26, 2026-12-12, hoy, ayer, anoche, sábado… y hora opcional (antes de las 6 am = día anterior) */
function findDate(line){const t=logicalToday(),l=raw(line);let date=null,rest=line;
 let m=line.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
 if(m)date=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
 else if(m=line.match(/(?:^|[^\d:t])(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?(?![\d:])/i)){const d=+m[1],mo=+m[2];
  if(d>=1&&d<=31&&mo>=1&&mo<=12){let y=m[3]?+m[3]:+t.slice(0,4);if(y<100)y+=2000;
   date=`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(!m[3]&&date>isoAdd(t,7))date=`${y-1}${date.slice(4)}`}else m=null}
 if(m)rest=line.replace(m[0],' ');
 else{let w;
  if(/\bhoy\b/.test(l)){date=t;w=/\bhoy\b/i}
  else if(/\banoche\b/.test(l)){date=new Date().getHours()<6?t:isoAdd(t,-1);w=/\banoche\b/i}
  else if(/\bayer\b/.test(l)){date=isoAdd(t,-1);w=/\bayer\b/i}
  else{const i=WDAYS.findIndex(d=>new RegExp('(^|[^a-z])'+d+'($|[^a-z])').test(l));
   if(i>=0){const dow=new Date(t+'T12:00:00Z').getUTCDay();date=isoAdd(t,-((dow-i+7)%7));w=new RegExp(WDAYS[i].replace(/[aeiou]/g,v=>`[${v}${'áéíóú'['aeiou'.indexOf(v)]}]`),'i')}}
  if(!date)return null;rest=line.replace(w,' ')}
 const h=rest.match(/(?:a las\s*)?\b(\d{1,2})[:h](\d{2})\s*(am|pm|hrs?)?\b/i);
 /* "tiempo 1:30" o "1h30" al lado de la fecha es duración, no hora */
 const esDur=h&&!/a las/i.test(h[0])&&!/[ap]m/i.test(h[3]||'')&&(new RegExp('\\b'+DLBL+'$','i').test(rest.slice(0,h.index))||(/^\d+h/i.test(h[0])&&+h[1]<6));
 if(h&&!esDur&&(m||/a las/i.test(h[0])||h[3])){let hr=+h[1];if(/pm/i.test(h[3]||'')&&hr<12)hr+=12;if(hr<6)date=isoAdd(date,-1);rest=rest.replace(h[0],' ')}
 return{date,rest}}
/* turnos y duración: "T6", "8 turnos", "2hrs30", "2 hrs", "1h30", "dur 1:30", "90 min", "30m", "tiempo: 1:30", "t 30m", "duracion 45" */
function findExtra(line){let turns=null,dur=null,rest=line,m;
 if(m=rest.match(/\bt[\s:]*(\d{1,2})\b(?!:\d\d\b|\s*(?:h|hs|hrs?|horas?|m|min(?:utos?|s)?)\b)/i)||rest.match(/\b(\d{1,2})\s*(?:turnos?|t)\b/i)){turns=+m[1];rest=rest.replace(m[0],' ')}
 if(m=rest.match(new RegExp('\\b'+DLBL+'(\\d{1,2}):(\\d{2})\\b','i'))||rest.match(durRe('(\\d{1,2})\\s*(?:horas?|hrs?|hs?)\\.?\\s*(?:y\\s*)?(\\d{1,2})?\\s*(?:min(?:utos?|s)?|m)?\\b'))){dur=+m[1]*60+(+m[2]||0);rest=rest.replace(m[0],' ')}
 else if(m=rest.match(durRe('(\\d{1,3})\\s*(?:min(?:utos?|s)?|m)\\b'))||rest.match(/\b(?:tiempo|duraci[oó]n|dur[oó]?|time)[\s:=.\-]*(?:de\s+)?(\d{2,3})\b/i)){dur=+m[1];rest=rest.replace(m[0],' ')}
 if(turns||dur)rest=rest.replace(/[(\[]\s*[)\]]/g,' ').replace(/[\s\/|·,;\-–]+$/,'');
 return{turns,dur,rest}}
const playerIn=s=>db.players.find(p=>raw(p)===raw(s.trim()));
/* "Toto: Kuja", "Toto - Kuja", "Kuja (Toto)", "Kuja - Toto", "Toto Kuja" */
function splitHint(s){let m;
 if(m=s.match(/^\s*([^:\-–()]+?)\s*[:\-–]\s*(.+)$/)){if(playerIn(m[1]))return{hint:playerIn(m[1]),text:m[2]};if(playerIn(m[2]))return{hint:playerIn(m[2]),text:m[1]}}
 if((m=s.match(/^(.+)\s[\-–]\s*(\S+)\s*$/))&&playerIn(m[2]))return{hint:playerIn(m[2]),text:m[1]};
 if((m=s.match(/^(.*?)\s*\(([^)]+)\)\s*$/))&&playerIn(m[2]))return{hint:playerIn(m[2]),text:m[1]};
 if((m=s.match(/^\s*(\S+)\s+(.+)$/))&&playerIn(m[1])&&!deckCands(s).length)return{hint:playerIn(m[1]),text:m[2]};
 return{hint:null,text:s}}
/* qué tan bien calza lo escrito con un commander: 4 igual, 3 empieza igual, 2 cada palabra empieza igual, 1 está contenido */
function cmdScore(q,c){const nq=clean(q);if(!nq)return 0;
 const names=[c,...parts(c),short(c),...parts(c).map(x=>x.split(',')[0])].map(clean);
 if(names.includes(nq))return 4;if(names.some(n=>n.startsWith(nq)))return 3;
 const wn=clean(c).split(' ');if(nq.split(' ').every(w=>wn.some(x=>x.startsWith(w))))return 2;
 return nq.length>=3&&clean(c).replace(/ /g,'').includes(nq.replace(/ /g,''))?1:0}
/* una letra de diferencia: cambiada, de más, de menos o dos dadas vuelta (okaum = Okaun) */
function near(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
 const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2))}
const nearCmd=(q,c)=>{const nq=clean(q);return nq.length>=5&&[c,...parts(c),short(c),...parts(c).map(x=>x.split(',')[0])].some(n=>near(nq,clean(n)))?1:0};
function deckCands(q,owner=null,score=cmdScore){let best=0,out=[];
 for(const d of db.decks){if(owner&&d.owner!==owner)continue;const s=score(q,d.commander);if(s>best){best=s;out=[d]}else if(s&&s===best)out.push(d)}
 const live=out.filter(d=>!d.retired);return live.length?live:out}
/* separa una línea en asientos; une "Kuja, Genome Sorcerer" si las dos partes forman un commander */
function splitSeats(line){const out=[];
 for(const chunk of line.split(/\s*[;|·•]\s*|\s+vs\.?\s+/i)){const ps=chunk.split(/\s*,\s*/);
  for(let i=0;i<ps.length;i++){let p=ps[i];
   while(i+1<ps.length){const sinJug=s=>clean(splitHint(s.replace(WMARK,' ').trim()).text),a=sinJug(p),b=sinJug(p+', '+ps[i+1]);
    if(db.decks.some(d=>[d.commander,...parts(d.commander)].some(n=>clean(n).startsWith(b)))&&!(deckCands(ps[i+1].replace(WMARK,' ')).length&&db.decks.some(d=>clean(d.commander)===a))){p+=', '+ps[++i]}else break}
   if(p.trim())out.push(p)}}
 return out}
function mkSeat(src){WMARK.lastIndex=0;const win=WMARK.test(src);WMARK.lastIndex=0;
 const{hint,text}=splitHint(src.replace(WMARK,' ').replace(/\s+/g,' ').trim());
 return{text:text.trim(),hint,win,deck:'',player:'',manual:false,newDeck:false}}
function parseImport(txt){const t=logicalToday(),groups=[];let cur=null,curDate=null,datesFirst=null,pending=[],next=null;
 const close=()=>{if(cur&&cur.lines.length){groups.push(cur);if(!cur.date)pending.push(cur)}cur=null};
 const open=()=>{if(!cur){cur={lines:[],date:curDate,turns:next?.turns||null,dur:next?.dur||null,src:[]};next=null}};
 /* turnos/duración en su propia línea: son de la partida de arriba, o de la que viene si van de título o la de arriba ya los tiene */
 const extra=(ex,title)=>{if(!ex.turns&&!ex.dur)return;
  if(!cur&&!title&&!next&&groups.length)cur=groups.pop();
  if(cur&&(title||(ex.turns&&cur.turns)||(ex.dur&&cur.dur)))close();
  if(cur){cur.turns??=ex.turns;cur.dur??=ex.dur;if(cur.lines.length>=4)close()}
  else next={turns:ex.turns||next?.turns,dur:ex.dur||next?.dur}};
 for(let line of txt.replace(/\r/g,'').split('\n')){const orig=line.trim();line=orig.replace(/^[\s\-–*•>]+(?=\S)/,'');
  if(!line||/^[-=_~.]{2,}$/.test(line)){close();continue}
  let numbered=false,m=line.match(/^(?:partida|juego|game|mesa)?\s*#?\d{1,3}\s*[.):\-–]\s*/i);
  if(/^(?:partida|juego|game|mesa)\s*#?\d*\s*[.):\-–]?\s*$/i.test(line)){close();continue}
  if(m&&!/^\d{1,2}[\/.\-]\d/.test(line)){numbered=true;line=line.slice(m[0].length)}
  const fd=findDate(line);
  if(fd){const fx=findExtra(fd.rest),left=fx.rest.replace(/\b(?:partidas?|fecha|del?|el|jugadas?|juego)\b/gi,'').replace(/[^a-z0-9À-ɏ]/gi,'');
   if(left.length<3){close();if(datesFirst===null)datesFirst=!groups.length;
    if(!datesFirst)pending.forEach(g=>g.date=fd.date);pending=[];curDate=fd.date;extra(fx,datesFirst);continue}
   line=fd.rest}
  const ex=findExtra(line);
  const title=/^\s*(?:partida|juego|game|mesa)\s*#?\d*\W*$/i.test(ex.rest);
  if((ex.turns||ex.dur)&&(title||!clean(ex.rest.replace(WMARK,' ')))){extra(ex,numbered||title);continue}
  const seats=splitSeats(ex.rest);
  if(numbered||seats.length>=3||(fd&&seats.length>1))close();
  open();if(fd){cur.date=fd.date;curDate=fd.date}cur.turns??=ex.turns;cur.dur??=ex.dur;cur.src.push(orig);
  seats.forEach(s=>cur.lines.push(s));
  if(seats.length>=3)close()}
 close();
 /* una sola fecha en todo el texto: vale para todas */
 const ds=[...new Set(groups.map(g=>g.date).filter(Boolean))];if(ds.length===1)groups.forEach(g=>g.date||=ds[0]);
 /* una lista larga sin separar (8, 12…) se corta de a 4 */
 const out=[];for(const g of groups){if(g.lines.length>=8&&g.lines.length%4===0){for(let i=0;i<g.lines.length;i+=4)out.push({...g,lines:g.lines.slice(i,i+4),cut:true})}else out.push(g)}
 return out.map(g=>{const m={date:g.date||'',turns:g.turns,dur:g.dur,src:g.src.join(' · '),cut:!!g.cut,seats:g.lines.map(mkSeat),include:true};
  const w=m.seats.findIndex(s=>s.win);m.winner=w>=0&&m.seats.filter(s=>s.win).length===1?w:-1;resolveImp(m);return m})}
/* reparte jugadores y mazos por descarte: sirve cualquier combinación donde nadie se repite */
function resolveImp(m){
 const opt=m.seats.map(s=>{if(s.manual)return s.player?[{deck:s.deck,player:s.player}]:null;
  s.cands=deckCands(s.text,s.hint);if(!s.cands.length&&s.hint)s.cands=deckCands(s.text);
  /* nada calza: prueba con una letra de diferencia */
  s.typo=!s.cands.length;if(s.typo){s.cands=deckCands(s.text,s.hint,nearCmd);if(!s.cands.length&&s.hint)s.cands=deckCands(s.text,null,nearCmd);s.typo=!!s.cands.length}
  return s.cands.length?s.cands.map(d=>({deck:d.id,player:s.hint||d.owner})):null});
 const sols=[],pick=[];let n=0;
 (function go(i){if(n>5000)return;if(i===opt.length){n++;sols.push([...pick]);return}
  if(!opt[i]){pick[i]=null;go(i+1);return}
  for(const o of opt[i]){if(pick.slice(0,i).some(x=>x&&x.player===o.player))continue;pick[i]=o;go(i+1)}})(0);
 m.conflict=!sols.length&&opt.some(Boolean);
 m.seats.forEach((s,i)=>{if(s.manual)return;s.opts=[];
  if(!opt[i]){s.deck='';s.player=s.hint||'';s.state='nuevo';return}
  const set=new Map();sols.forEach(x=>set.set(x[i].deck+'|'+x[i].player,x[i]));s.opts=[...set.values()];
  if(s.opts.length===1){s.deck=s.opts[0].deck;s.player=s.opts[0].player;s.state='ok'}
  else{s.deck='';s.player='';s.state=m.conflict?'choque':'duda';if(m.conflict)s.opts=opt[i]}});
 checkImp(m)}
function checkImp(m){const p=[],ps=m.seats.map(s=>s.player).filter(Boolean);
 if(!m.date)p.push('falta la fecha');
 if(m.seats.length<2)p.push('menos de 2 jugadores');
 if(m.conflict)p.push('los mazos no calzan con dueños distintos');
 m.seats.forEach(s=>{if(s.state==='duda'&&!s.manual)p.push(`¿de quién es ${s.text}?`);else if(!s.player)p.push(`falta el jugador de ${s.text||'un asiento'}`);else if(!s.deck&&!s.newDeck)p.push(`elige el mazo de ${s.player}`)});
 if(new Set(ps).size<ps.length)p.push('un jugador aparece dos veces');
 if(m.winner<0)p.push(m.seats.filter(s=>s.win).length>1?'hay más de un ganador':'marca al ganador');
 m.dup=!!m.date&&active().some(x=>x.date===m.date&&x.seats.length===m.seats.length&&m.seats.every(s=>s.deck&&x.seats.some(y=>y.deck===s.deck&&y.p===s.player)));
 m.problems=p;return!p.length}
function seatOpts(s){const seen=new Set(),o=[];const add=(id,lbl)=>{if(!seen.has(id)){seen.add(id);o.push(`<option value="${esc(id)}" ${s.deck===id&&!s.newDeck?'selected':''}>${esc(lbl)}</option>`)}};
 (s.opts||[]).forEach(x=>add(x.deck,`${cmd(x.deck)} (${deckBy(x.deck)?.owner})`));
 (s.cands||[]).forEach(d=>add(d.id,`${short(d.commander)} (${d.owner})`));
 if(s.deck)add(s.deck,`${cmd(s.deck)} (${deckBy(s.deck)?.owner})`);
 if(s.player)ownDecks(s.player).forEach(d=>add(d.id,`${short(d.commander)} (${d.owner})`));
 const nw=s.text&&s.player?`<option value="__new" ${s.newDeck?'selected':''}>＋ Crear "${esc(s.text)}" de ${esc(s.player)}</option>`:'';
 return`<option value="" ${!s.deck&&!s.newDeck?'selected':''}>${s.state==='duda'?'¿Cuál? Elige…':'Elige mazo…'}</option>${o.join('')}${nw}`}
function drawImp(){const box=document.getElementById('iPrev'),sum=document.getElementById('iSum'),btn=document.getElementById('iSave');
 if(!imp.length){box.innerHTML='';sum.textContent='';btn.hidden=true;return}
 const pl=db.players;
 box.innerHTML=imp.map((m,i)=>{const ok=!m.problems.length;
  return`<div class="imatch ${m.include?(ok?'':'bad'):'off'}">
  <div class="row" style="margin:0"><b>Partida ${i+1}</b><input type="date" data-idate="${i}" value="${esc(m.date)}" class="${m.date?'':'warn'}"><input type="number" data-iturns="${i}" value="${m.turns||''}" placeholder="Turnos" min="1" max="40" style="width:100px"><input data-idur="${i}" value="${fmtDur(m.dur)}" placeholder="hh:mm" aria-label="Duración" style="width:90px"><label class="chk" style="min-height:36px"><input type="checkbox" data-iinc="${i}" ${m.include?'checked':''}> Guardar</label></div>
  ${m.src?`<div class="note">“${esc(m.src)}”</div>`:''}
  ${m.seats.map((s,j)=>`<div class="iseat ${s.manual?'':s.state}"><input data-itext="${i}:${j}" value="${esc(s.text)}" placeholder="Commander"><select data-iplayer="${i}:${j}"><option value="">¿Quién?</option>${pl.map(p=>`<option ${p===s.player?'selected':''}>${esc(p)}</option>`).join('')}</select><select data-ideck="${i}:${j}">${seatOpts(s)}</select><button type="button" class="crown ${m.winner===j?'on':''}" data-iwin="${i}:${j}" aria-label="Ganó">♛</button><button type="button" class="ix" data-idel="${i}:${j}" aria-label="Quitar asiento">✕</button></div>`).join('')}
  <div class="row" style="margin:0"><button type="button" class="btn sm" data-iadd="${i}">＋ Asiento</button>
  <span class="note ${m.include?(ok?'okc':'badc'):''}">${m.include?(ok?'✓ Lista':'⚠ '+esc(m.problems.join(' · '))):'No se guardará'}${m.dup?' · ⚠ Parece que ya está guardada':''}${m.cut?' · cortada de a 4, revisa':''}${m.seats.filter(s=>s.typo&&!s.manual&&s.deck).map(s=>` · leí “${esc(s.text)}” como ${esc(cmd(s.deck))}`).join('')}</span></div></div>`}).join('');
 const inc=imp.filter(m=>m.include),bad=inc.filter(m=>m.problems.length);
 sum.textContent=`${imp.length} partida${imp.length===1?'':'s'} leída${imp.length===1?'':'s'} · ${inc.length-bad.length} lista${inc.length-bad.length===1?'':'s'}${bad.length?` · ${bad.length} por revisar`:''}`;
 btn.hidden=false;btn.disabled=!inc.length||bad.length>0;btn.textContent=bad.length?'Revisa lo marcado':`Guardar ${inc.length} partida${inc.length===1?'':'s'}`}
const iAt=v=>{const[i,j]=v.split(':').map(Number);return[imp[i],imp[i].seats[j],i,j]};
document.getElementById('importBtn').onclick=()=>{dlg.close();document.getElementById('iText').value='';imp=[];document.getElementById('iMsg').textContent='';drawImp();idlg.showModal()};
document.getElementById('iCancel').onclick=()=>idlg.close();
document.getElementById('iRead').onclick=()=>{imp=parseImport(document.getElementById('iText').value);
 imp.forEach(m=>{if(m.dup)m.include=false});
 document.getElementById('iMsg').textContent=imp.length?'':'No encontré partidas en el texto.';drawImp()};
idlg.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(d.idate){const m=imp[+d.idate];m.date=t.value;checkImp(m)}
 else if(d.iturns){imp[+d.iturns].turns=+t.value||null}
 else if(d.idur){const v=parseDur(t.value);if(!isNaN(v))imp[+d.idur].dur=v||null}
 else if(d.iinc){imp[+d.iinc].include=t.checked}
 else if(d.itext){const[m,s]=iAt(d.itext);const h=splitHint(t.value);Object.assign(s,{text:h.text.trim(),hint:h.hint,manual:false,newDeck:false});resolveImp(m)}
 else if(d.iplayer){const[m,s]=iAt(d.iplayer);s.player=t.value;
  const own=s.player&&deckCands(s.text,s.player)[0];if(own){s.deck=own.id;s.newDeck=false}else if(!s.deck)s.newDeck=false;
  s.manual=!!s.player;s.hint=s.player||null;if(!s.player){s.manual=false;s.hint=null}resolveImp(m)}
 else if(d.ideck){const[m,s]=iAt(d.ideck);
  if(t.value==='__new'){s.newDeck=true;s.deck='';s.manual=true}
  else if(t.value){s.newDeck=false;s.deck=t.value;s.player=s.manual&&s.player?s.player:deckBy(t.value).owner;s.manual=true;s.hint=s.player}
  else{s.deck='';s.newDeck=false;s.manual=false;s.hint=null}
  resolveImp(m)}
 else return;drawImp()});
idlg.addEventListener('click',e=>{const t=e.target.closest('[data-iwin],[data-idel],[data-iadd]');if(!t)return;const d=t.dataset;
 if(d.iwin){const[m,,,j]=iAt(d.iwin);m.winner=m.winner===j?-1:j;m.seats.forEach((s,k)=>s.win=k===m.winner);checkImp(m)}
 if(d.idel){const[m,,,j]=iAt(d.idel);m.seats.splice(j,1);if(m.winner===j)m.winner=-1;else if(m.winner>j)m.winner--;resolveImp(m)}
 if(d.iadd){const m=imp[+d.iadd];m.seats.push(mkSeat(''));resolveImp(m)}
 drawImp()});
document.getElementById('iSave').onclick=async e=>{const btn=e.currentTarget,msg=document.getElementById('iMsg');
 const todo=imp.filter(m=>m.include);if(!todo.length||todo.some(m=>!checkImp(m))){drawImp();return}
 btn.disabled=true;const newDecks=[],quien=[];let n=0;const antes=logrosSnap();
 try{for(const m of todo){msg.textContent=`Guardando ${n+1}/${todo.length}…`;const st=[];
   for(const s of m.seats){let id=s.deck;
    if(s.newDeck||!id){const name=s.text.trim();id=slug(s.player)+'/'+slug(name);
     if(!deckBy(id)){const d={id,commander:name,owner:s.player,colors:'',ub:false,list:'',retired:false};await store.saveDeck(d);newDecks.push(d)}}
    st.push({p:s.player,deck:id})}
   const x={date:m.date,seats:st,winner:m.seats[m.winner].player};if(m.turns)x.turns=m.turns;if(m.dur)x.dur=m.dur;
   await store.saveMatch(x);quien.push(...st.map(s=>s.p));m.include=false;m.saved=true;n++}
  imp=imp.filter(m=>!m.saved);idlg.close();note(`${n} partida${n===1?'':'s'} guardada${n===1?'':'s'}`);render();avisarLogros(antes,quien);
  for(const d of newDecks){const r=await scry(d.commander).catch(()=>null);if(r){await safe(()=>store.saveDeck({...d,colors:r.colors,ub:r.ub}));render()}}
 }catch(err){imp=imp.filter(m=>!m.saved);drawImp();msg.textContent=`Se guardaron ${n}; error en la siguiente: ${err.message||err}`}finally{btn.disabled=false}};
