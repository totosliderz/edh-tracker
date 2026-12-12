// EDH Tracker · Navegación: render de la pestaña activa y clics/inputs dentro de la vista.
let lastView=null;
function render(){const h=(location.hash||'#resumen').slice(1),v=V[h]?h:'resumen';
 observers.splice(0).forEach(o=>o.disconnect());
 document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));
 const el=document.getElementById('view');el.classList.toggle('anim',v!==lastView);lastView=v;
 el.innerHTML=V[v]();V[v].after?.()}
let pendingD=null;
addEventListener('hashchange',()=>{selP=pendingP;pendingP=null;selD=pendingD;pendingD=null;render();if(selD)document.getElementById('row-'+rid(selD))?.scrollIntoView({block:'center'})});

const view=document.getElementById('view');
view.addEventListener('click',async e=>{const t=e.target;
 const so=t.closest('[data-sort]');if(so){const[tb,k]=so.dataset.sort.split(':');const s=SORT[tb];if(s.k===k)s.d=-s.d;else{s.k=k;s.d=ASC.has(k)?1:-1}render();return}
 if(t.closest('[data-elomode]')){eloReal=!eloReal;try{localStorage.setItem('edh-elo',eloReal?'real':'')}catch(e){}render();return}
 const pt=t.closest('[data-ptab]');if(pt){pTab=pt.dataset.ptab;render();return}
 const pd=t.closest('[data-pd]');if(pd){selPD=selPD===pd.dataset.pd?null:pd.dataset.pd;render();return}
 const pr=t.closest('[data-p]');if(pr){pendingP=pr.dataset.p;location.hash='#jugadores';return}
 const pp=t.closest('[data-pp]');if(pp){selP=pp.dataset.pp;selPD=null;render();return}
 const ed=t.closest('[data-editdeck]');if(ed){openDeck(ed.dataset.editdeck);return}
 const gd=t.closest('[data-gotod]');if(gd){e.preventDefault();dMin=0;dQ='';dOwner='';pendingD=gd.dataset.gotod;location.hash='#mazos';return}
 const cl=t.closest('[data-col]');if(cl&&!t.closest('a')){selC=selC===cl.dataset.col?null:cl.dataset.col;render();return}
 const dr=t.closest('[data-d]');if(dr){const id=dr.dataset.d;
  if(location.hash!=='#mazos'){dMin=0;dQ='';dOwner='';pendingD=id;location.hash='#mazos'}
  else{selD=selD===id?null:id;render()}return}
 if(t.id==='closeD'){selD=null;selPD=null;render();return}
 if(t.id==='gMore'){gN+=50;render();return}
 if(t.id==='gAll'){gN=Infinity;render();return}
 if(t.id==='newDeck'){openDeck(null);return}
 const em=t.closest('[data-edit]');if(em){openDlg(+em.dataset.edit);return}
 if(t.id==='rollR'){const g=db.ideas.filter(i=>i.type==='General'),p=db.ideas.filter(i=>i.type==='Particular');reto={g:g[Math.random()*g.length|0],p:p[Math.random()*p.length|0]};render();return}
 const er=t.closest('[data-editreto]');if(er){openReto(+er.dataset.editreto);return}
 if(t.id==='newReto'){openReto(null);return}
});
view.addEventListener('input',e=>{const t=e.target;const keep=()=>{render();const n=document.getElementById(t.id);n.focus();n.setSelectionRange?.(n.value.length,n.value.length)};
 if(t.id==='dQ'){dQ=t.value;keep()}if(t.id==='gQ'){gQ=t.value;keep()}});
view.addEventListener('change',e=>{const t=e.target;if(t.id==='dOwner'){dOwner=t.value;render()}if(t.id==='dMin'){dMin=+t.value;render()}});
