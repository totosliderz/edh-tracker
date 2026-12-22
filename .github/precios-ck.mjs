// EDH Tracker · Arma ck.json: el precio Card Kingdom más barato de cada carta (lo usa la wishlist).
// Lo corre .github/workflows/precios-ck.yml. Uso: node precios-ck.mjs <salida.json> [carpeta con los csv.gz ya bajados]
// Los datos vienen de MTGJSON (mtgjson.com), que publica a diario los precios de Card Kingdom:
// la tienda bloquea las consultas automáticas directas.
// Al lado de ck.json deja también:
//   v/00.json … v/ff.json: precio de cada versión, repartido en 256 archivos para bajar solo el de la carta que se mira.
//     {"sol ring":[[id de Scryfall, acabado (0 normal, 1 foil, 2 etched), "SET", "número", precio, "link", precio hace 30 días o 0, "último día con precio" si no es hoy]]}
//   sets.json: {"RNA":"Ravnica Allegiance"}
// Formato: {fecha, c:{"sol ring":[precio, "SET", "código del link", 1 si es foil, precio hace 30 días]}}
// El precio de hace 30 días es de la misma versión de la carta; falta si no hay dato.
import {createReadStream, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {createGunzip} from 'node:zlib';
import {Readable} from 'node:stream';

const [salida = 'ck.json', carpeta] = process.argv.slice(2);

async function abrir(f) {
  if (carpeta) return createReadStream(`${carpeta}/${f}`);
  const r = await fetch(`https://mtgjson.com/api/v5/${f.endsWith('.csv.gz') ? 'csv/' : ''}${f}`);
  if (!r.ok) throw new Error(`MTGJSON respondió ${r.status} en ${f}`);
  return Readable.fromWeb(r.body);
}
// Lee un CSV por partes (soporta comillas y saltos de línea dentro de un campo) y llama fn(valores) con las columnas pedidas.
async function leer(f, cols, fn) {
  const origen = await abrir(f + '.csv.gz'), gz = createGunzip();
  origen.on('error', e => gz.destroy(e)); origen.pipe(gz); gz.setEncoding('utf8');
  let idx = null, fila = [], campo = '', q = false, posible = false;
  const cierra = () => {
    fila.push(campo); campo = '';
    if (!idx) { idx = cols.map(c => fila.indexOf(c)); if (idx.includes(-1)) throw new Error(`Cambiaron las columnas de ${f}`); }
    else if (fila.length > 1) fn(idx.map(i => fila[i]));
    fila = [];
  };
  for await (const trozo of gz) for (const ch of trozo) {
    if (posible) { posible = false; if (ch === '"') { campo += '"'; continue; } q = false; } // "" = comilla escapada
    if (q) { if (ch === '"') posible = true; else campo += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { fila.push(campo); campo = ''; }
    else if (ch === '\n') cierra();
    else if (ch !== '\r') campo += ch;
  }
  if (campo || fila.length) cierra();
}

const carta = new Map(); // uuid -> [nombre, set, número]
await leer('cards', ['uuid', 'name', 'setCode', 'availability', 'isOversized', 'number'], ([u, n, s, av, big, num]) => {
  if (/paper/.test(av) && !/^(true|1)$/i.test(big)) carta.set(u, [n.toLowerCase(), s, num]);
});
const ACAB = ['normal', 'foil', 'etched'];
const precios = new Map(); // "uuid acabado" -> {p, dia, antes}
const mejor = new Map(); let fecha = '';
await leer('cardPrices', ['uuid', 'price', 'cardFinish', 'priceProvider', 'providerListing', 'date', 'currency'], ([u, p, fin, prov, lista, dia, mon]) => {
  if (prov !== 'cardkingdom' || lista !== 'retail' || mon !== 'USD' || !(+p > 0)) return;
  const c = carta.get(u); if (!c) return;
  if (dia > fecha) fecha = dia;
  if (ACAB.includes(fin)) precios.set(u + ' ' + fin, {p: +p, dia, antes: 0});
  const foil = fin === 'normal' ? 0 : 1, a = mejor.get(c[0]);
  // gana la más barata; a igual precio, la normal antes que la foil
  if (!a || +p < a.p || (+p === a.p && foil < a.foil)) mejor.set(c[0], {p: +p, s: c[1], u, foil, fin});
});
const link = new Map();
await leer('cardPurchaseUrls', ['uuid', 'cardKingdom', 'cardKingdomFoil', 'cardKingdomEtched'], ([u, n, f, e]) => link.set(u, {normal: n, foil: f, etched: e}));

// Historial de 90 días (AllPrices, ~150 MB comprimido): se lee por partes y solo se abre lo de Card Kingdom.
// Se compara la misma versión y acabado: Card Kingdom no tiene precio todos los días para todas,
// y comparar la más barata de cada fecha mostraría subidas y bajadas falsas.
async function historial() {
  const dia = n => new Date(Date.parse(fecha) - n * 864e5).toISOString().slice(0, 10), hasta = dia(30), desde = dia(37);
  const ver = (u, s) => {
    if (!carta.has(u)) return;
    const k = '"cardkingdom":', i = s.indexOf(k); if (i < 0) return;
    let j = i + k.length, d = 0;
    for (; j < s.length; j++) { const ch = s.charCodeAt(j); if (ch === 123) d++; else if (ch === 125 && --d === 0) break; }
    const r = JSON.parse(s.slice(i + k.length, j + 1)).retail || {};
    for (const fin of ACAB) {
      const h = r[fin]; if (!h) continue;
      let ult = '', previo = '';
      for (const f in h) if (h[f] > 0) { if (f <= fecha && f > ult) ult = f; if (f <= hasta && f >= desde && f > previo) previo = f; } // si ese día falta, sirve uno de la semana previa
      const id = u + ' ' + fin, x = precios.get(id);
      if (x) { if (previo) x.antes = h[previo]; }
      else if (ult) precios.set(id, {p: h[ult], dia: ult, antes: 0}); // hoy no tiene precio: queda el último conocido
    }
  };
  const origen = await abrir('AllPrices.json.gz'), gz = createGunzip();
  origen.on('error', e => gz.destroy(e)); origen.pipe(gz); gz.setEncoding('utf8');
  const re = /"([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})":\{/g; let buf = '';
  for await (const trozo of gz) {
    buf += trozo; re.lastIndex = 0; let m, previo = null;
    while ((m = re.exec(buf))) { if (previo) ver(previo[1], buf.slice(previo.index, m.index)); previo = m; }
    if (previo) buf = buf.slice(previo.index);
  }
  const m = /^"([0-9a-f-]{36})":/.exec(buf); if (m) ver(m[1], buf);
}
try { await historial(); } catch (e) { console.log('::warning::Sin tendencia de precios hoy: ' + e.message); }

const c = {}; let conAntes = 0;
for (const n of [...mejor.keys()].sort()) {
  const m = mejor.get(n), l = (link.get(m.u) || {})[m.fin] || '';
  c[n] = [m.p, m.s, l.replace('https://mtgjson.com/links/', '')]; const a = precios.get(m.u + ' ' + m.fin).antes; if (a) conAntes++; if (m.foil || a) c[n].push(m.foil); if (a) c[n].push(a);
}
const total = Object.keys(c).length;
if (total < 20000) throw new Error(`Solo encontré ${total} cartas con precio; no publico un archivo incompleto`);
writeFileSync(salida, JSON.stringify({fecha, c}));
console.log(`${total} cartas con precio Card Kingdom al ${fecha}; ${conAntes} con precio de hace 30 días`);

// ---- precio de cada versión ----
const sid = new Map(), sets = {};
await leer('cardIdentifiers', ['uuid', 'scryfallId'], ([u, s]) => { if (carta.has(u)) sid.set(u, s); });
await leer('sets', ['code', 'name'], ([k, n]) => { sets[k] = n; });
const grupo = n => { let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return ((h >>> 0) % 256).toString(16).padStart(2, '0'); }; // igual que en js/wishlist.js
const partes = {}, vistos = new Set(), usados = {}; let nv = 0;
for (const [id, x] of precios) {
  const [u, fin] = id.split(' '), [n, s, num] = carta.get(u), sc = sid.get(u), f = ACAB.indexOf(fin);
  if (!sc || vistos.has(sc + f)) continue; vistos.add(sc + f); // las de dos caras vienen repetidas
  const l = ((link.get(u) || {})[fin] || '').replace('https://mtgjson.com/links/', ''), fila = [sc, f, s, num, x.p, l, x.antes];
  if (x.dia !== fecha) { fila[6] = 0; fila.push(x.dia); }
  ((partes[grupo(n)] ||= {})[n] ||= []).push(fila); usados[s] = sets[s] || s; nv++;
}
const dir = dirname(salida); mkdirSync(join(dir, 'v'), {recursive: true});
for (const g in partes) writeFileSync(join(dir, 'v', g + '.json'), JSON.stringify(partes[g]));
writeFileSync(join(dir, 'sets.json'), JSON.stringify(usados));
console.log(`${nv} versiones en ${Object.keys(partes).length} archivos`);
