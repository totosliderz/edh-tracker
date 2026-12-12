// EDH Tracker · Ventana Editar mazo.
/* ================= editar mazo ================= */
const ddlg=document.getElementById('ddlg');let dEdit=null,dCols=new Set();
function drawMana(){document.getElementById('dMana').innerHTML=['W','U','B','R','G','C'].map(c=>`<button type="button" data-mana="${c}" class="${dCols.has(c)?'on':''}" style="background:${COL[c]}" aria-label="${CNAME[c]||'Incoloro'}">${c}</button>`).join('')}
function openDeck(id){dEdit=id?deckBy(id):null;const d=dEdit||{commander:'',owner:db.players[0],colors:'',ub:false,list:'',retired:false};
 document.getElementById('ddTitle').textContent=dEdit?'Editar mazo':'Nuevo mazo';
 {const ps=parts(d.commander);document.getElementById('dCmd').value=ps[0]||'';document.getElementById('dCmd2').value=ps[1]||'';setPartner(ps.length>1)}
 document.getElementById('dOwnerSel').innerHTML=db.players.map(p=>`<option ${p===d.owner?'selected':''}>${esc(p)}</option>`).join('');
 dCols=new Set((d.colors||'').split('').filter(Boolean));drawMana();
 document.getElementById('dUB').checked=!!d.ub;document.getElementById('dList').value=d.list||'';document.getElementById('dRet').checked=!!d.retired;
 document.getElementById('dScryMsg').textContent='';ddlg.showModal()}
document.getElementById('dMana').addEventListener('click',e=>{const b=e.target.closest('[data-mana]');if(!b)return;const c=b.dataset.mana;
 if(c==='C'){dCols=dCols.has('C')?new Set():new Set(['C'])}else{dCols.delete('C');dCols.has(c)?dCols.delete(c):dCols.add(c)}drawMana()});
document.getElementById('dCancel').onclick=()=>ddlg.close();
function setPartner(on){document.getElementById('dPartWrap').hidden=!on;const b=document.getElementById('dPartBtn');b.textContent=on?'Quitar partner':'＋ Partner';if(!on)document.getElementById('dCmd2').value=''}
document.getElementById('dPartBtn').onclick=()=>{const on=document.getElementById('dPartWrap').hidden;setPartner(on);if(on)document.getElementById('dCmd2').focus()};
const dCmdVal=()=>[document.getElementById('dCmd').value.trim(),document.getElementById('dPartWrap').hidden?'':document.getElementById('dCmd2').value.trim()].filter(Boolean).join(' & ');
document.getElementById('dScry').onclick=async()=>{const m=document.getElementById('dScryMsg'),c=dCmdVal();if(!c)return;m.textContent='Buscando…';
 try{const r=await scry(c);if(!r){m.textContent='No lo encontré en Scryfall.';return}dCols=new Set(r.colors.split(''));drawMana();document.getElementById('dUB').checked=r.ub;m.textContent=`Encontrado: ${r.found.join(' + ')}${r.ub?' · UB':''}`}
 catch(e){m.textContent='Scryfall no responde desde aquí.'}};
document.getElementById('dform').addEventListener('submit',async e=>{e.preventDefault();
const commander=dCmdVal(),owner=document.getElementById('dOwnerSel').value;if(!commander)return;
 const colors='WUBRGC'.split('').filter(c=>dCols.has(c)).join('');
 const d={id:dEdit?.id||slug(owner)+'/'+slug(commander),commander,owner,colors,ub:document.getElementById('dUB').checked,list:document.getElementById('dList').value.trim(),retired:document.getElementById('dRet').checked};
 if(!dEdit&&deckBy(d.id)){document.getElementById('dScryMsg').textContent=`${owner} ya tiene ese mazo.`;return}
 await safe(()=>store.saveDeck(d));ddlg.close();selD=d.id;note('Mazo guardado');render()});
