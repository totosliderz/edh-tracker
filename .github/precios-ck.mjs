// EDH Tracker · Arma ck.json: el precio Card Kingdom más barato de cada carta (lo usa la wishlist).
// Lo corre .github/workflows/precios-ck.yml. Uso: node precios-ck.mjs <salida.json> [carpeta con los csv.gz ya bajados]
// Los datos vienen de MTGJSON (mtgjson.com), que publica a diario los precios de Card Kingdom:
// la tienda bloquea las consultas automáticas directas.
// Formato: {fecha, c:{"sol ring":[precio, "SET", "código del link", 1 si es foil]}}
import {createReadStream, writeFileSync} from 'node:fs';
import {createGunzip} from 'node:zlib';
import {Readable} from 'node:stream';

const [salida = 'ck.json', carpeta] = process.argv.slice(2);

async function abrir(f) {
  if (carpeta) return createReadStream(`${carpeta}/${f}.csv.gz`);
  const r = await fetch(`https://mtgjson.com/api/v5/csv/${f}.csv.gz`);
  if (!r.ok) throw new Error(`MTGJSON respondió ${r.status} en ${f}`);
  return Readable.fromWeb(r.body);
}
// Lee un CSV por partes (soporta comillas y saltos de línea dentro de un campo) y llama fn(valores) con las columnas pedidas.
async function leer(f, cols, fn) {
  const origen = await abrir(f), gz = createGunzip();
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

const carta = new Map(); // uuid -> [nombre, set]
await leer('cards', ['uuid', 'name', 'setCode', 'availability', 'isOversized'], ([u, n, s, av, big]) => {
  if (/paper/.test(av) && !/^(true|1)$/i.test(big)) carta.set(u, [n.toLowerCase(), s]);
});
const mejor = new Map(); let fecha = '';
await leer('cardPrices', ['uuid', 'price', 'cardFinish', 'priceProvider', 'providerListing', 'date', 'currency'], ([u, p, fin, prov, lista, dia, mon]) => {
  if (prov !== 'cardkingdom' || lista !== 'retail' || mon !== 'USD' || !(+p > 0)) return;
  const c = carta.get(u); if (!c) return;
  if (dia > fecha) fecha = dia;
  const foil = fin === 'normal' ? 0 : 1, a = mejor.get(c[0]);
  // gana la versión normal más barata; foil solo si no hay normal
  if (!a || foil < a.foil || (foil === a.foil && +p < a.p)) mejor.set(c[0], {p: +p, s: c[1], u, foil, fin});
});
const link = new Map();
await leer('cardPurchaseUrls', ['uuid', 'cardKingdom', 'cardKingdomFoil', 'cardKingdomEtched'], ([u, n, f, e]) => link.set(u, {normal: n, foil: f, etched: e}));

const c = {};
for (const n of [...mejor.keys()].sort()) {
  const m = mejor.get(n), l = (link.get(m.u) || {})[m.fin] || '';
  c[n] = [m.p, m.s, l.replace('https://mtgjson.com/links/', '')]; if (m.foil) c[n].push(1);
}
const total = Object.keys(c).length;
if (total < 20000) throw new Error(`Solo encontré ${total} cartas con precio; no publico un archivo incompleto`);
writeFileSync(salida, JSON.stringify({fecha, c}));
console.log(`${total} cartas con precio Card Kingdom al ${fecha}`);
