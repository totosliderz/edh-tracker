// EDH Tracker · Ventana Agregar / editar partida.
/* ================= agregar / editar partida ================= */
const dlg=document.getElementById('dlg');let editId=null,sel=[],seats={},winner=null;
const todayISO=logicalToday; // antes de las 6 am cuenta como el día anterior
const ownDecks=p=>{const S=stats(true);return S.decks.filter(d=>d.owner===p&&!d.retired).sort((a,b)=>(b.last||'').localeCompare(a.last||'')||b.P-a.P)};
function lastOwnDeck(p){const M=active();for(let i=M.length-1;i>=0;i--){const s=M[i].seats.find(x=>x.p===p);if(s&&deckBy(s.deck)?.owner===p)return s.deck}return ownDecks(p)[0]?.id||''}
const raw=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const norm=s=>raw(s).replace(/^the\s+/,'');
function recentOwn(p,n=4){const out=[],M=active();for(let i=M.length-1;i>=0&&out.length<n;i--){const s=M[i].seats.find(x=>x.p===p);const d=s&&deckBy(s.deck);if(d&&d.owner===p&&!d.retired&&!out.includes(d))out.push(d)}
 if(out.length<n)ownDecks(p).forEach(d=>{if(out.length<n&&!out.includes(d))out.push(d)});return out}
function suggest(p){const st=seats[p],q=raw((st.text||'').trim()),own=ownDecks(p);
 const starts=d=>[d.commander,...parts(d.commander)].some(c=>norm(c).startsWith(q)||raw(c).startsWith(q));
 let list=q?own.filter(starts).slice(0,8):recentOwn(p);
 const exact=q&&own.some(d=>raw(d.commander)===q||raw(short(d.commander))===q);
 return list.map(d=>`<button type="button" data-pick="${esc(p)}" data-id="${esc(d.id)}">${esc(short(d.commander))}</button>`).join('')+(q&&!exact?`<button type="button" class="new" data-pick="${esc(p)}" data-id="__new">＋ Crear "${esc(st.text.trim())}"</button>`:'')}
function drawSugg(p){const box=dlg.querySelector(`[data-sugg="${CSS.escape(p)}"]`);if(box)box.innerHTML=suggest(p)}
function drawDlg(){
 const freq=p=>db.matches.filter(m=>m.seats.some(s=>s.p===p)).length;
 if(!drawDlg.order||drawDlg.order.length!==db.players.length)drawDlg.order=[...db.players].sort((a,b)=>freq(b)-freq(a));
 document.getElementById('fPlayers').innerHTML=drawDlg.order.map(p=>`<button type="button" class="chip ${sel.includes(p)?'on':''}" data-chip="${esc(p)}">${esc(p)}</button>`).join('');
 document.getElementById('fSeats').innerHTML=sel.map(p=>{const st=seats[p]||(seats[p]={deck:'',text:''});
  return`<div class="seatrow"><b>${esc(p)}</b><div style="display:grid;gap:6px"><input data-seat="${esc(p)}" class="${st.deck?'ok':''}" value="${esc(st.text||'')}" placeholder="Escribe el commander…" autocomplete="off" autocapitalize="words"><div class="sugg" data-sugg="${esc(p)}" ${st.deck?'hidden':''}>${st.deck?'':suggest(p)}</div></div><button type="button" class="crown ${winner===p?'on':''}" data-win="${esc(p)}" aria-label="Ganó ${esc(p)}">♛</button></div>`}).join('')
  +(sel.length?'<p class="note" style="margin:0">Toca la corona del que ganó. Aparecen los últimos 4 mazos de cada uno; escribe las primeras letras para buscar.</p>':'');
}
function openDlg(id=null){editId=id;const m=id!=null?db.matches.find(x=>x.id===id):null;
 sel=m?m.seats.map(s=>s.p):[];seats=m?Object.fromEntries(m.seats.map(s=>[s.p,{deck:s.deck,text:cmd(s.deck)}])):{};winner=m?.winner||null;
 document.getElementById('fDate').value=m?.date||todayISO();document.getElementById('fTurns').value=m?.turns||'';document.getElementById('fDur').value=fmtDur(m?.dur);document.getElementById('fNote').value=m?.note||'';
 document.getElementById('dlgTitle').textContent=m?'Editar partida':'Nueva partida';
 const del=document.getElementById('delMatch');del.hidden=!m;del.textContent='Borrar';delete del.dataset.sure;
 document.getElementById('fMsg').textContent='';drawDlg();dlg.showModal()}
document.getElementById('addBtn').onclick=()=>openDlg();
document.getElementById('fDur').addEventListener('blur',e=>{const v=parseDur(e.target.value);if(v)e.target.value=fmtDur(v)});
document.getElementById('cancel').onclick=()=>dlg.close();
document.getElementById('samePod').onclick=()=>{const M=active(),m=M[M.length-1];if(!m)return;sel=m.seats.map(s=>s.p);seats={};sel.forEach(p=>{const id=lastOwnDeck(p);seats[p]={deck:id,text:id?cmd(id):''}});winner=null;drawDlg()};
document.getElementById('addPlayer').onclick=async()=>{const n=document.getElementById('newPlayer');const v=n.value.trim();
 if(v&&!db.players.some(p=>p.toLowerCase()===v.toLowerCase())){await safe(()=>store.addPlayer(v));sel.push(v);seats[v]={deck:'',text:''}}n.value='';drawDlg()};
dlg.addEventListener('click',e=>{const c=e.target.closest('[data-chip]');if(c){const p=c.dataset.chip;if(sel.includes(p)){sel=sel.filter(x=>x!==p);if(winner===p)winner=null}else{sel.push(p);seats[p]??={deck:'',text:''}}drawDlg();return}
 const w=e.target.closest('[data-win]');if(w){winner=winner===w.dataset.win?null:w.dataset.win;dlg.querySelectorAll('[data-win]').forEach(x=>x.classList.toggle('on',x.dataset.win===winner));return}
 const pk=e.target.closest('[data-pick]');if(pk){const p=pk.dataset.pick,st=seats[p];
  if(pk.dataset.id==='__new'){st.deck='';st.text=st.text.trim()}else{st.deck=pk.dataset.id;st.text=cmd(pk.dataset.id)}
  const inp=dlg.querySelector(`[data-seat="${CSS.escape(p)}"]`);inp.value=st.text;inp.classList.toggle('ok',!!st.deck);
  const box=dlg.querySelector(`[data-sugg="${CSS.escape(p)}"]`);box.hidden=true;box.innerHTML='';
  if(pk.dataset.id==='__new'){inp.classList.add('ok');st.isNew=true}
  const i=sel.indexOf(p),next=sel.slice(i+1).find(q=>!seats[q].deck&&!seats[q].isNew);if(next)dlg.querySelector(`[data-seat="${CSS.escape(next)}"]`)?.focus();else inp.blur()}});
dlg.addEventListener('input',e=>{const p=e.target.dataset.seat;if(!p)return;const st=seats[p];st.text=e.target.value;st.isNew=false;
 const m=ownDecks(p).find(d=>norm(d.commander)===norm(st.text.trim())||norm(short(d.commander))===norm(st.text.trim()));st.deck=m?m.id:(st.deck&&cmd(st.deck)===st.text?st.deck:'');
 e.target.classList.toggle('ok',!!st.deck);const box=dlg.querySelector(`[data-sugg="${CSS.escape(p)}"]`);box.hidden=false;box.innerHTML=suggest(p)});
dlg.addEventListener('focusin',e=>{const p=e.target.dataset?.seat;if(!p)return;const box=dlg.querySelector(`[data-sugg="${CSS.escape(p)}"]`);if(box.hidden){box.hidden=false;box.innerHTML=suggest(p)}if(seats[p].deck)e.target.select()});
dlg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-pick]'))e.preventDefault()});
document.getElementById('delMatch').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='¿Seguro? Toca otra vez';return}
 await safe(()=>store.setDeleted(editId,true));dlg.close();note('Partida enviada a la papelera');render()};
document.getElementById('mform').addEventListener('submit',async e=>{e.preventDefault();const msg=document.getElementById('fMsg');
 if(sel.length<2){msg.textContent='Elige al menos 2 jugadores.';return}
 for(const p of sel){const st=seats[p]||{};if(!st.deck&&!(st.text||'').trim()){msg.textContent=`Falta el mazo de ${p}.`;return}}
 if(!winner){msg.textContent='Marca quién ganó con la corona.';return}
 const dur=parseDur(document.getElementById('fDur').value);if(isNaN(dur)){msg.textContent='La duración va como hh:mm, por ejemplo 1:30.';return}
 const btn=document.getElementById('saveMatch');btn.disabled=true;msg.textContent='Guardando…';
 try{
  const newDecks=[];
  const st=[];for(const p of sel){let id=seats[p].deck;
   if(!id){const name=seats[p].text.trim();id=slug(p)+'/'+slug(name);
    if(!deckBy(id)){const d={id,commander:name,owner:p,colors:'',ub:false,list:'',retired:false};await store.saveDeck(d);newDecks.push(d)}}
   st.push({p,deck:id})}
  const m={id:editId||undefined,date:document.getElementById('fDate').value,seats:st,winner};const t=document.getElementById('fTurns').value;if(t)m.turns=+t;if(dur)m.dur=dur;
  const nt=document.getElementById('fNote').value.trim().slice(0,280);if(nt)m.note=nt;if(editId&&db.matches.find(x=>x.id===editId)?.note)m.hadNote=true;
  const antes=editId?null:logrosSnap();
  await store.saveMatch(m);dlg.close();note('Partida guardada');render();if(antes)avisarLogros(antes,st.map(s=>s.p));
  for(const d of newDecks){const r=await scry(d.commander).catch(()=>null);if(r){await safe(()=>store.saveDeck({...d,colors:r.colors,ub:r.ub}));note(`${d.commander}: colores ${r.colors}${r.ub?' · UB':''}`);render()}}
 }catch(err){msg.textContent='No se pudo guardar: '+(err.message||err)}finally{btn.disabled=false}
});
