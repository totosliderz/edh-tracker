// EDH Tracker · Pestaña Ranking de jugadores.
V.ranking=()=>{const S=stats();const ps=sortRows(S.players,'rank');
 return`<h2>Ranking de jugadores</h2>
 <div class="card scroll"><table><thead><tr>${TH('rank','rank','#')}${TH('rank','name','Jugador','')}${TH('rank','elo','ELO')}${TH('rank','P','P')}${TH('rank','W','W')}${TH('rank','wr','WR')}<th class="hide-s" style="width:32%">Rango probable del WR (línea = 25% esperado)</th></tr></thead><tbody>
 ${ps.map(p=>`<tr class="click" data-p="${esc(p.name)}"><td class="n">${p.rank}</td><td><b>${esc(p.name)}</b></td><td class="n">${Math.round(p.elo)} <span class="div ${division(p.elo)}">${division(p.elo)}</span></td><td class="n">${p.P}</td><td class="n">${p.W}</td><td class="n">${pct(p.wr)}</td>
 <td class="hide-s"><svg width="100%" height="18" viewBox="0 0 100 18" preserveAspectRatio="none" data-tip="${esc(p.name)}: entre ${pct(p.lo)} y ${pct(p.hi)}"><line x1="31.25" x2="31.25" y1="0" y2="18" stroke="var(--mut)" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/><rect x="${p.lo*125}" width="${(p.hi-p.lo)*125}" y="6" height="6" rx="3" fill="var(--acc)" opacity=".35"/><rect x="${p.wr*125-0.8}" width="1.6" y="2" height="14" fill="var(--acc)"/></svg></td></tr>`).join('')}
 </tbody></table><p class="note">Escala de la barra: 0% a 80%. Toca un jugador para ver su perfil.</p></div>`};
