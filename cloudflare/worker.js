// EDH Tracker · Worker de Cloudflare: reemplaza a Supabase (base D1 + puente a Moxfield/Archidekt).
// Sin login a propósito, igual que antes: la web lee, agrega y edita, pero NO borra filas ni ve el historial.
//   POST /db                      una operación sobre una tabla (la arma js/nube.js)
//   GET  /mox/usuario/:u?p=1      lista de mazos · GET /mox/mazo/:id   un mazo
//   GET  /arch/usuario/:u?p=1     lo mismo en Archidekt · GET /arch/mazo/:id
// Los mazos pasan tal cual y los convierte el navegador: el plan gratis da muy poca CPU por consulta.

const TABLAS = {
  players: {pk: 'name', cols: ['name', 'created_at']},
  decks: {pk: 'id', cols: ['id', 'commander', 'owner', 'colors', 'ub', 'list_url', 'retired', 'created_at']},
  matches: {pk: 'id', auto: true, toca: true, cols: ['id', 'played_on', 'turns', 'duration_min', 'winner', 'seats', 'note', 'deleted_at', 'created_at', 'updated_at']},
  ideas: {pk: 'id', auto: true, cols: ['id', 'name', 'rule', 'kind', 'deleted_at']},
  events: {pk: 'id', auto: true, cols: ['id', 'name', 'start_date', 'end_date', 'created_at']},
  libraries: {pk: 'player', cols: ['player', 'moxfield_user', 'source', 'decks', 'synced_at', 'updated_at']},
  library_state: {pk: 'player', cols: ['player', 'state', 'updated_at']},
  wishlist: {pk: 'id', auto: true, cols: ['id', 'player', 'card', 'deck_id', 'deck_name', 'replaces', 'version', 'priority', 'bought_at', 'deleted_at', 'created_at']},
};
const MAX = 1900000; // D1 acepta hasta 2 MB por valor

const permitido = (o) => o === 'https://totosliderz.github.io' || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
class Malo extends Error {}

function armar(b) {
  const t = Object.hasOwn(TABLAS, b.tabla) ? TABLAS[b.tabla] : null;
  if (!t) throw new Malo('tabla desconocida');
  const col = (c) => { if (!t.cols.includes(c)) throw new Malo(`columna desconocida: ${c}`); return `"${c}"`; };
  const args = [];
  const arg = (v) => { args.push(v); return '?' + args.length; };
  const donde = () => {
    const f = (b.donde || []).map(([op, c, v]) => {
      if (op === 'eq') return `${col(c)} = ${arg(v)}`;
      if (op === 'in' && Array.isArray(v)) return `${col(c)} in (select value from json_each(${arg(JSON.stringify(v))}))`;
      if (op === 'is' && v === null) return `${col(c)} is null`;
      throw new Malo('filtro desconocido');
    });
    return f.length ? ' where ' + f.join(' and ') : '';
  };
  const lista = b.cols && b.cols !== '*' ? String(b.cols).split(',').map((c) => col(c.trim())).join(', ') : '*';
  const vuelve = b.devolver ? ` returning ${lista}` : '';

  if (b.op === 'leer') return {sql: `select ${lista} from ${b.tabla}${donde()}${b.orden ? ` order by ${col(b.orden)}` : ''}`, args};

  const filas = Array.isArray(b.filas) ? b.filas : [];
  if (!filas.length || filas.some((f) => !f || typeof f !== 'object' || Array.isArray(f))) throw new Malo('faltan los datos');
  const claves = [...new Set(filas.flatMap(Object.keys))];
  if (!claves.length) throw new Malo('faltan los datos');
  claves.forEach(col);

  if (b.op === 'editar') {
    if (filas.length > 1 || !(b.donde || []).length) throw new Malo('falta decir qué fila editar');
    if (claves.includes('id') || claves.includes('created_at')) throw new Malo('esa columna no se edita');
    const j = arg(JSON.stringify(filas[0]));
    const set = claves.map((c) => `${col(c)} = ${j} ->> '$.${c}'`);
    if (t.toca && !claves.includes('updated_at')) set.push(`"updated_at" = ${arg(new Date().toISOString())}`);
    return {sql: `update ${b.tabla} set ${set.join(', ')}${donde()}${vuelve}`, args};
  }
  if (b.op === 'agregar' || b.op === 'guardar') {
    if (t.auto && (claves.includes('id') || b.op === 'guardar')) throw new Malo('el número lo pone la base');
    if (filas.length > 1000) throw new Malo('demasiadas filas de una vez');
    // Todas las filas en una sola consulta: el plan gratis limita las consultas por llamada
    let sql = `insert into ${b.tabla} (${claves.map(col).join(', ')}) select ${claves.map((c) => `value ->> '$.${c}'`).join(', ')} from json_each(${arg(JSON.stringify(filas))}) where true`;
    if (b.op === 'guardar') {
      if (!claves.includes(t.pk)) throw new Malo('falta la clave');
      const otras = claves.filter((c) => c !== t.pk);
      sql += ` on conflict (${col(t.pk)}) do ` + (otras.length ? `update set ${otras.map((c) => `${col(c)} = excluded.${col(c)}`).join(', ')}` : 'nothing');
    }
    return {sql: sql + vuelve, args};
  }
  throw new Malo('operación desconocida');
}

async function base(req, env) {
  const txt = await req.text();
  if (txt.length > MAX) throw new Malo('es demasiado grande para guardarlo');
  let b;
  try { b = JSON.parse(txt); } catch { throw new Malo('no se entiende la consulta'); }
  if (!b || typeof b !== 'object') throw new Malo('no se entiende la consulta');
  const {sql, args} = armar(b);
  const r = await env.DB.prepare(sql).bind(...args).all();
  return {data: b.op === 'leer' || b.devolver ? r.results : null};
}

const MOX = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*', Origin: 'https://moxfield.com', Referer: 'https://moxfield.com/',
}; // las mismas cabeceras que usaba la función de Supabase
function destino(url) {
  const m = /^\/(mox|arch)\/(usuario|mazo)\/([^/]+)$/.exec(url.pathname);
  if (!m) return null;
  let v;
  try { v = decodeURIComponent(m[3]); } catch { return null; }
  const p = Math.min(20, Math.max(1, parseInt(url.searchParams.get('p'), 10) || 1));
  if (m[2] === 'mazo' && !(m[1] === 'mox' ? /^[\w-]{1,64}$/ : /^\d{1,12}$/).test(v)) return null;
  const u = encodeURIComponent(v);
  if (m[1] === 'mox') return {n: 'Moxfield', h: MOX, u: m[2] === 'mazo' ? `https://api2.moxfield.com/v3/decks/all/${u}`
    : `https://api2.moxfield.com/v2/decks/search?pageNumber=${p}&pageSize=100&sortType=updated&sortDirection=descending&authorUserNames=${u}`};
  return {n: 'Archidekt', h: {Accept: 'application/json'}, u: m[2] === 'mazo' ? `https://archidekt.com/api/decks/${u}/`
    : `https://archidekt.com/api/decks/v3/?ownerUsername=${u}&pageSize=50&page=${p}`};
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin');
    if (o && !permitido(o)) return new Response('Origen no permitido', {status: 403});
    const H = {Vary: 'Origin', 'Cache-Control': 'no-store', ...(o ? {'Access-Control-Allow-Origin': o} : {})};
    const json = (x, status = 200) => new Response(JSON.stringify(x), {status, headers: {...H, 'Content-Type': 'application/json'}});
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: {...H,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400'}});
    const url = new URL(req.url);
    try {
      if (url.pathname === '/db' && req.method === 'POST') return json(await base(req, env));
      const d = req.method === 'GET' && destino(url);
      if (d) {
        const r = await fetch(d.u, {headers: d.h});
        if (!r.ok) return json({error: {message: `${d.n} respondió ${r.status}`}}, 502);
        return new Response(r.body, {headers: {...H, 'Content-Type': 'application/json'}});
      }
      return json({error: {message: 'no existe'}}, 404);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (!(e instanceof Malo)) console.error(m);
      return json({error: {message: m, code: /no such table/.test(m) ? '42P01' : ''}}, e instanceof Malo || /constraint/i.test(m) ? 400 : 500);
    }
  },
};
