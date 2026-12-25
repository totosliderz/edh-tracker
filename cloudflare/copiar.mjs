// EDH Tracker · copia los datos de Supabase a Cloudflare. Supabase solo se lee: no se cambia nada allá.
//   node cloudflare/copiar.mjs                  respaldo + salida/carga.sql (pide la clave service_role para el historial)
//   node cloudflare/copiar.mjs --sin-historial  lo mismo, sin pedir la clave
//   node cloudflare/copiar.mjs comprobar URL    compara Supabase con el Worker, fila por fila
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';
import {isDeepStrictEqual} from 'node:util';
import {execFileSync} from 'node:child_process';

const AQUI = new URL('./', import.meta.url), leer = (f) => readFileSync(new URL(f, AQUI), 'utf8');
const cfg = leer('../config.js'), dato = (k) => (new RegExp(`^\\s*${k}:\\s*'([^']*)'`, 'm').exec(cfg) || [])[1] || '';
const SB = dato('supabaseUrl').replace(/\/(rest\/v1)?\/?$/, ''), ANON = dato('supabaseKey');
const morir = (m) => { console.error('\n✗ ' + m); process.exit(1); };
if (!SB || !ANON) morir('No encontré la URL o la clave de Supabase en config.js.');

const PK = {players: 'name', decks: 'id', matches: 'id', ideas: 'id', events: 'id', libraries: 'player', library_state: 'player', wishlist: 'id'};
const HIST = ['matches_history', 'decks_history', 'library_state_history', 'wishlist_history'];
const JSONES = ['seats', 'state', 'row'], esJson = (t, c) => JSONES.includes(c) || (t === 'libraries' && c === 'decks');

async function tabla(t, pk, clave) {
  const out = [];
  for (;;) { // de a 500 para no topar con el máximo de filas de Supabase
    const r = await fetch(`${SB}/rest/v1/${t}?select=*&order=${pk}&limit=500&offset=${out.length}`,
      {headers: {apikey: clave, ...(clave.startsWith('sb_') ? {} : {Authorization: 'Bearer ' + clave})}});
    if (!r.ok) morir(`Supabase no entregó ${t} (HTTP ${r.status}): ${(await r.text()).slice(0, 200)}`);
    const f = await r.json(); out.push(...f);
    if (!f.length) return out;
  }
}
const publicas = async () => Object.fromEntries(await Promise.all(Object.entries(PK).map(async ([t, pk]) => [t, await tabla(t, pk, ANON)])));

const esClave = (v) => /^(eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_secret_[\w-]+)$/.test(v.trim());
// En la terminal Ctrl+V no siempre pega, así que se lee lo copiado directamente
function portapapeles() {
  let v = '';
  try { v = execFileSync('powershell.exe', ['-NoProfile', '-Command', 'Get-Clipboard -Raw'], {encoding: 'utf8'}).trim(); } catch { /* se avisa abajo */ }
  if (!esClave(v)) morir('Lo copiado no parece una clave de Supabase. Cópiala con el botón Copy y vuelve a correr el comando.');
  return v;
}
function pedirClave() {
  if (!process.stdin.isTTY) morir('Ejecútalo en una terminal para poder pegar la clave, o usa --sin-historial.');
  process.stdout.write('En Supabase copia la clave service_role (botón Copy), vuelve aquí y aprieta solo Enter: ');
  const rl = createInterface({input: process.stdin, output: new Writable({write: (a, b, c) => c()}), terminal: true});
  return new Promise((ok) => rl.question('', (v) => { rl.close(); console.log(); ok(esClave(v) ? v.trim() : portapapeles()); }));
}

async function copiar() {
  if (dato('nubeUrl')) morir('config.js ya usa Cloudflare. Volver a cargar borraría lo anotado allá, así que no sigo.');
  const D = await publicas();
  if (!process.argv.includes('--sin-historial')) {
    const clave = await pedirClave();
    if (!clave) morir('Sin clave no puedo leer el historial. Usa --sin-historial si no lo necesitas.');
    if (clave === ANON) morir('Esa es la clave pública; el historial necesita la service_role.');
    for (const t of HIST) D[t] = await tabla(t, 'id', clave);
    if (!HIST.some((t) => D[t].length)) morir('El historial llegó vacío: revisa que sea la clave service_role.');
  }

  const tablas = leer('tablas.sql'), columnas = {};
  for (const m of tablas.matchAll(/create table (\w+) \((.*?)\);\n/gs)) columnas[m[1]] = m[2];
  const sql = ['drop table if exists carga;', ...[...Object.keys(PK), ...HIST].reverse().map((t) => `drop table if exists ${t};`), tablas,
    'create table carga (k integer, i integer, t text, primary key (k, i));'];
  const q = (s) => "'" + s.replaceAll("'", "''") + "'";
  let k = 0;
  const lit = (v) => {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean') return v ? '1' : '0';
    if (typeof v === 'number') return String(v);
    if (v.length <= 5000) return q(v);
    k++; // D1 no acepta consultas de más de 100 KB: los textos largos entran por partes y se juntan
    for (let i = 0, n = 0; i < v.length; n++) {
      let f = Math.min(i + 20000, v.length);
      if (f < v.length && /[\uD800-\uDBFF]/.test(v[f - 1])) f--;
      sql.push(`insert into carga values (${k}, ${n}, ${q(v.slice(i, f))});`); i = f;
    }
    return `(select group_concat(t, '' order by i) from carga where k = ${k})`;
  };
  for (const [t, filas] of Object.entries(D)) for (const f of filas) {
    const cs = Object.keys(f), rara = cs.find((c) => !new RegExp(`\\b${c}\\b`).test(columnas[t]));
    if (rara) morir(`La tabla ${t} tiene una columna que no conozco (${rara}). Agrégala a tablas.sql, disparadores.sql y worker.js.`);
    const vals = cs.map((c) => lit(f[c] !== null && esJson(t, c) ? JSON.stringify(f[c]) : f[c]));
    sql.push(`insert into ${t} (${cs.map((c) => `"${c}"`).join(', ')}) values (${vals.join(', ')});`);
  }
  sql.push('drop table carga;', leer('disparadores.sql'));

  mkdirSync(new URL('salida/', AQUI), {recursive: true});
  const resp = `salida/respaldo-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`;
  writeFileSync(new URL(resp, AQUI), JSON.stringify(D));
  writeFileSync(new URL('salida/carga.sql', AQUI), sql.join('\n'));
  for (const [t, f] of Object.entries(D)) console.log(String(f.length).padStart(6), t);
  console.log(`\n✓ Listo: cloudflare/${resp} (guárdalo) y cloudflare/salida/carga.sql`);
}

async function comprobar(url) {
  if (!/^https?:\/\//.test(url || '')) morir('Falta la dirección del Worker: node cloudflare/copiar.mjs comprobar https://…');
  const D = await publicas(); let mal = 0;
  for (const [t, pk] of Object.entries(PK)) {
    const r = await fetch(url.replace(/\/+$/, '') + '/db', {method: 'POST', body: JSON.stringify({tabla: t, op: 'leer'})});
    const j = await r.json(); if (!r.ok) morir(`El Worker no entregó ${t}: ${j.error?.message}`);
    const alla = new Map(j.data.map((f) => [f[pk], f])), dif = [];
    for (const f of D[t]) {
      const g = alla.get(f[pk]); alla.delete(f[pk]);
      if (!g || Object.keys(f).some((c) => !isDeepStrictEqual(f[c], g[c] === null ? null : esJson(t, c) ? JSON.parse(g[c]) : typeof f[c] === 'boolean' ? !!g[c] : g[c]))) dif.push(f[pk]);
    }
    dif.push(...alla.keys()); mal += dif.length;
    console.log(dif.length ? '✗' : '✓', t.padEnd(14), D[t].length, dif.length ? 'distintas: ' + dif.slice(0, 10).join(', ') : '');
  }
  if (mal) morir(`${mal} filas distintas. Si alguien anotó algo mientras tanto, repite la copia.`);
  console.log('\n✓ Todo igual en las dos bases (el historial no se compara).');
}

await (process.argv[2] === 'comprobar' ? comprobar(process.argv[3]) : copiar());
