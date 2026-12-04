// @ts-nocheck
// EDH Tracker · Supabase Edge Function "moxfield"
// Lee desde Moxfield los mazos públicos de un usuario y los precios de Card Kingdom,
// para la Deck Library de cada jugador. La página no puede consultar Moxfield directo
// (el navegador lo bloquea), así que esta función hace de puente desde el servidor.
//
// También lee Archidekt (src:'archidekt'), que tiene una API pública.
//
// Acciones (POST, JSON):
//   {action:'decks', user:'Sliderz', known:{publicId: lastUpdatedAtUtc}}  -> {decks, ids, fails}
//      known permite saltarse los mazos que no cambiaron desde la última vez.
//   {action:'prices', cards:['Sol Ring', ...]}                            -> {px:{'sol ring':{p,s,sn,u}}}
//      precio Card Kingdom NM de la versión no digital más barata.

const A = 'https://api2.moxfield.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const HDR = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Origin': 'https://moxfield.com',
  'Referer': 'https://moxfield.com/',
};
const json = (b: unknown) => new Response(JSON.stringify(b), {headers: {...CORS, 'Content-Type': 'application/json'}});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJ(u: string) {
  const r = await fetch(u, {headers: HDR});
  if (!r.ok) throw new Error(`Moxfield respondió ${r.status}`);
  return await r.json();
}

const ORDER = ['Commander', 'Planeswalkers', 'Creatures', 'Battles', 'Sorceries', 'Instants', 'Artifacts', 'Enchantments', 'Lands', 'Other', 'Sideboard'];
const cat = (tl: string) =>
  /\bLand\b/.test(tl) && !/Creature/.test(tl.split('//')[0]) ? 'Lands'
  : /Creature/.test(tl) ? 'Creatures' : /Planeswalker/.test(tl) ? 'Planeswalkers' : /Battle/.test(tl) ? 'Battles'
  : /Sorcery/.test(tl) ? 'Sorceries' : /Instant/.test(tl) ? 'Instants' : /Artifact/.test(tl) ? 'Artifacts'
  : /Enchantment/.test(tl) ? 'Enchantments' : 'Other';
// deno-lint-ignore no-explicit-any
const list = (o: any): any[] => !o ? [] : Object.values(o.cards || o).filter((x: any) => x && x.card);

// deno-lint-ignore no-explicit-any
function conv(s: any, d: any) {
  const B = d.boards || {mainboard: d.mainboard, commanders: d.commanders, sideboard: d.sideboard, companions: d.companions};
  const groups: Record<string, [number, string][]> = {};
  // deno-lint-ignore no-explicit-any
  const add = (k: string, x: any) => (groups[k] ||= []).push([x.quantity || 1, x.card.name]);
  const cmds = list(B.commanders);
  cmds.forEach((x) => add('Commander', x));
  list(B.companions).forEach((x) => add('Commander', x));
  list(B.mainboard).forEach((x) => add(cat(x.card.type_line || ''), x));
  list(B.sideboard).forEach((x) => add('Sideboard', x));
  const sec = ORDER.filter((k) => groups[k]).map((k) => [k, groups[k].sort((a, b) => a[1].localeCompare(b[1]))]);
  let ci: string[] = s.colorIdentity || d.colorIdentity || [];
  if (!ci.length) cmds.forEach((x) => (x.card.color_identity || []).forEach((c: string) => ci.includes(c) || ci.push(c)));
  const cis = 'WUBRG'.split('').filter((c) => ci.includes(c)).join('') || 'C';
  const br = [s.bracket, d.bracket, s.userBracket, d.userBracket, s.autoBracket, d.autoBracket].find((v) => typeof v === 'number' && v > 0);
  const u = String(s.lastUpdatedAtUtc || d.lastUpdatedAtUtc || '');
  return {name: s.name, id: s.publicId, cmd: cmds.map((x) => x.card.name), br: br ? 'B' + br : '', upd: u.slice(0, 10), u, ci: cis, fmt: s.format || d.format || '', sec};
}

async function decks(user: string, known: Record<string, string> | null) {
  // deno-lint-ignore no-explicit-any
  let all: any[] = [];
  let p = 1, tp = 1;
  do {
    const j = await getJ(`${A}/v2/decks/search?pageNumber=${p}&pageSize=100&sortType=updated&sortDirection=descending&authorUserNames=${encodeURIComponent(user)}`);
    all = all.concat(j.data || []);
    tp = j.totalPages || 1; p++;
  } while (p <= tp && p <= 10);
  const todo = all.filter((s) => !known || known[s.publicId] !== s.lastUpdatedAtUtc);
  // deno-lint-ignore no-explicit-any
  const out: any[] = [], fails: string[] = [];
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(todo.slice(i, i + 4).map(async (s) => {
      try { out.push(conv(s, await getJ(`${A}/v3/decks/all/${s.publicId}`))); }
      catch (_e) { fails.push(s.name); }
    }));
    await wait(150);
  }
  return {decks: out, ids: all.map((s) => s.publicId), fails};
}

async function prices(cards: string[]) {
  const px: Record<string, unknown> = {};
  for (const n of cards) {
    // deno-lint-ignore no-explicit-any
    let best: any = null, pg = 1, more = true;
    try {
      while (more && pg <= 6) {
        const j = await getJ(`${A}/v2/cards/search?q=${encodeURIComponent('!"' + n + '" unique:prints')}&page=${pg}`);
        for (const c of j.data || []) {
          const v = c.prices && +c.prices.ck;
          if (!c.digital && v > 0 && (!best || v < best.p)) {
            best = {p: v, s: String(c.set || '').toUpperCase(), sn: c.set_name || '', u: c.cardKingdomUrl ? 'https://www.cardkingdom.com/' + String(c.cardKingdomUrl).replace(/^\//, '') : ''};
          }
        }
        more = !!j.hasMore; pg++;
      }
    } catch (_e) { /* sin precio para esta carta */ }
    px[n.toLowerCase()] = best ? {n, ...best} : {n, p: 0};
    await wait(100);
  }
  return px;
}

// Archidekt: misma función que usa la página (library.html) como plan B
async function archLoad(user, known, say) {
  const A = 'https://archidekt.com/api';
  const getJ = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Archidekt respondió ' + r.status); return r.json(); };
  const CI = {White: 'W', Blue: 'U', Black: 'B', Red: 'R', Green: 'G'};
  const ORDER = ['Commander','Planeswalkers','Creatures','Battles','Sorceries','Instants','Artifacts','Enchantments','Lands','Other','Sideboard'];
  const cat = tl => /\bLand\b/.test(tl) && !/Creature/.test(tl) ? 'Lands' : /Creature/.test(tl) ? 'Creatures' : /Planeswalker/.test(tl) ? 'Planeswalkers' : /Battle/.test(tl) ? 'Battles' : /Sorcery/.test(tl) ? 'Sorceries' : /Instant/.test(tl) ? 'Instants' : /Artifact/.test(tl) ? 'Artifacts' : /Enchantment/.test(tl) ? 'Enchantments' : 'Other';
  let all = [], url = A + '/decks/v3/?ownerUsername=' + encodeURIComponent(user) + '&pageSize=50';
  while (url && all.length < 600) { const j = await getJ(url); all = all.concat(j.results || []); url = j.next ? String(j.next).replace(/^http:/, 'https:') : null; }
  if (!all.length) throw new Error('no encontré mazos públicos de ' + user + ' en Archidekt');
  const todo = all.filter(s => !known || known['a' + s.id] !== s.updatedAt);
  const out = [], fails = [];
  for (let i = 0; i < todo.length; i++) {
    const s = todo[i]; if (say) say(i + 1, todo.length, s.name);
    try {
      const d = await getJ(A + '/decks/' + s.id + '/');
      const incl = {}; for (const c of d.categories || []) incl[c.name] = c.includedInDeck;
      const groups = {}, cmds = [], ci = new Set();
      for (const x of d.cards || []) {
        const oc = x && !x.deletedAt && x.card && x.card.oracleCard; if (!oc) continue;
        const cats = x.categories || [];
        let k;
        if (cats.includes('Commander')) { k = 'Commander'; cmds.push(oc.name); (oc.colorIdentity || []).forEach(c => CI[c] && ci.add(CI[c])); }
        else if (cats[0] === 'Sideboard' || cats.some(c => incl[c] === false)) k = 'Sideboard';
        else k = cat([].concat(oc.superTypes || [], oc.types || []).join(' '));
        (groups[k] ||= []).push([x.quantity || 1, oc.name]);
      }
      const sec = ORDER.filter(k => groups[k]).map(k => [k, groups[k].sort((a, b) => a[1].localeCompare(b[1]))]);
      const br = d.edhBracket || s.edhBracket;
      out.push({name: s.name, id: 'a' + s.id, url: 'https://archidekt.com/decks/' + s.id, cmd: cmds, br: br ? 'B' + br : '', upd: String(s.updatedAt || '').slice(0, 10), u: s.updatedAt, ci: 'WUBRG'.split('').filter(c => ci.has(c)).join('') || 'C', sec});
    } catch (e) { fails.push(s.name); }
    await new Promise(r => setTimeout(r, 120));
  }
  return {decks: out, ids: all.map(s => 'a' + s.id), fails};
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', {headers: CORS});
  try {
    const b = await req.json();
    if (b.action === 'decks') {
      if (!b.user) return json({error: 'falta el usuario'});
      if (b.src === 'archidekt') return json(await archLoad(String(b.user), b.known || null, null));
      return json(await decks(String(b.user), b.known || null));
    }
    if (b.action === 'prices') return json({px: await prices((b.cards || []).map(String).slice(0, 40))});
    return json({error: 'acción desconocida'});
  } catch (e) {
    return json({error: String((e as Error).message || e)});
  }
});
