# EDH Tracker — instrucciones para Claude

Stats de partidas de Commander (EDH) del grupo de Toto. Responde en español, simple y directo. Versión en `version.js`; historial en `CAMBIOS.md`.

## Dónde vive
- Página: https://totosliderz.github.io/edh-tracker/ (GitHub Pages desde `main`; cada push se publica solo).
- Repo `totosliderz/edh-tracker` **público**: nunca subir secretos ni la clave `service_role`. `config.js` (URL + anon key) sí puede ir.
- Supabase gratis, proyecto `gllnbrjcljdvwncghnyc`. Sin login a propósito.
- **Base actual: Cloudflare** (Worker + D1 `edh`, `https://edh-tracker.totosliderz.workers.dev`; migración en `cloudflare/PASOS.md`). Supabase queda solo como vuelta atrás. Si `config.js` trae `nubeUrl`, la página usa el Worker + D1 (`cloudflare/worker.js`) a través de `js/nube.js`, que imita a supabase-js; vacío = Supabase. Una columna o tabla nueva va también en `cloudflare/tablas.sql`, `disparadores.sql` y `worker.js`; una operación nueva de supabase-js, en `js/nube.js`.
- La app está separada en archivos (sin build, todo se carga desde `index.html`). Lee solo el que necesitas:
  - `index.html`: solo el HTML (banner, pestañas, ventanas) y el orden de carga de los scripts.
  - `css/estilos.css`: todos los estilos.
  - `js/planilla.js`: copia de la planilla (modo local si `config.js` está vacío) y nombres de gremios. Grande: no leer salvo que haga falta.
  - `js/base.js`: datos, Supabase, guardar, utilidades, `stats()`, gráficos y orden de tablas. Va primero.
  - Una pestaña por archivo: `js/resumen.js`, `ranking.js`, `jugadores.js`, `mazos.js`, `partidas.js`, `colores.js`, `retos.js` (incluye ventana de reto), `datos.js` (datos curiosos; también arma las medallas del perfil de jugador), `logros.js` (logros que se ganan, en el perfil; usa todas las partidas sin filtro de paseo).
  - `js/navegacion.js`: render de la pestaña y clics dentro de la vista. `js/form-partida.js`, `js/importar.js`, `js/form-mazo.js`: ventanas. `js/ajustes.js`: ventana de ajustes (engranaje junto a "Hecho por Toto": UB, copiar JSON, papelera). `js/app.js`: paseos, tema, versión e inicio (va al final).
  - Son scripts normales que comparten variables globales: el orden en `index.html` importa y no se pueden repetir nombres entre archivos.
- `library.html` = Biblioteca (ver README). `wishlist.html` + `js/wishlist.js` + `css/wishlist.css` = wishlist personal (página aparte, no comparte variables con `index.html`). `schema.sql` es solo referencia; `seed.sql` ya se corrió.

## Base de datos
- `players`(name). `decks`(id, commander, owner, colors, ub, list_url, retired): id = `dueño/slug-del-commander`, no cambia al renombrar; colors en orden WUBRG, `C` = incoloro; partners = nombres oficiales unidos con ` & ` (la app los muestra cortos).
- `matches`(id, played_on, turns, duration_min, winner, seats jsonb `[{p, deck}]`, deleted_at): borrar = papelera.
- `events` = paseos/GP. `ideas` = retos (la web agrega/edita; borrar = `deleted_at`).
- `matches_history`/`decks_history` los llena el trigger `log_change()`, que debe ser **security definer** (si no, falla editar/borrar).
- `wishlist`(player, card, deck_id, deck_name, replaces, version, priority, bought_at, deleted_at): comprada = `bought_at`, quitada = `deleted_at`. `deck_id` = id de la Biblioteca, o de `decks` si el mazo no está ahí; `''` = sin mazo. `version` = `idScryfall:acabado`; vacío = sigue la más barata. `priority` = low/mid/high. Las compradas y quitadas forman el historial. SQL en `supabase/wishlist.sql`.
- RLS: la web lee, agrega y edita, pero no borra filas.

## Reglas (decididas por Toto)
- La página no se recarga sola.
- Corte de día a las **6 am**: antes cuenta para el día anterior.
- Agregar partida: botones de jugador fijos; caja de mazo muestra los últimos 4 mazos **propios** y filtra por **inicio** de lo escrito; corona al ganador; turnos y duración (hh:mm) opcionales.
- ELO jugador (W+25)/(P+100)×5000; mazo (W+5)/(P+20)×5000.
- Divisiones: Challenger ≥1650, Diamond ≥1500, Platinum ≥1350, Gold ≥1200, Silver ≥1120, Bronze.
- Tablas ordenables tocando el título; detalles se abren dentro de la lista sin saltar arriba.
- Filtro de paseos (🌐 Global, arriba a la derecha): #1 GP Limache 2025 (8–10/8/2025), #2 GP Tunquén 2026 (30/4–2/5/2026), #3 GP Rapel 2026 (9–12/10/2026).
- UB: Scryfall `!"nombre" is:ub not:reprint` (ya no imprimen el triángulo) + corrección a mano.
- Estilo: verde petróleo oscuro + cobre, pips WUBRG, Beleren títulos, Inter texto, modo claro/oscuro en el banner.
- Jugadores: Toto, Rama, Pipe, Mella, Rodo, Nico, Chino, Berni, Jose, Feli, Simi, Cami, Leo, Cesar.

## Flujo de trabajo
1. Al terminar, anota en `.cambios` (ignorado por git) qué funcionalidad cambió: palabras simples, una línea por cambio, sin nombres de archivo.
2. Toto hace commit con mensaje `.` en GitHub Desktop; los hooks arman el mensaje, suben la versión y escriben `CAMBIOS.md`. Salto grande: pon la versión nueva en `version.js` antes.
3. Cada PC necesita una vez `git config core.hooksPath .githooks`.
- Cambios de BD: dale a Toto **solo el SQL nuevo** para el SQL Editor, nunca `schema.sql` entero; igual actualiza `schema.sql`.
- Partidas por chat: 4 commanders, ganador con "W", fecha. Deduce jugador por dueño del mazo; commanders con varios dueños (Ashling, Hearthhull, Azula, Omnath, Frodo/Sam) se resuelven por descarte en la partida. Si es ambiguo, pregunta antes de subir.

## Otros
- Workflow `mantener-supabase.yml` evita la pausa de Supabase: corre a diario y llama a `latido()` (`supabase/keepalive.sql`), con reintentos; GitHub lo apaga tras 60 días sin commits (reactivar en Actions).
- Workflow `precios-ck.yml`: precios Card Kingdom (vía MTGJSON; la tienda y Moxfield bloquean consultas directas) a `ck.json` en la rama `precios`, a diario, con el precio de hace 30 días de la misma versión (para la tendencia), y a `v/*.json` (precio de cada versión, 256 archivos por hash del nombre). No mezclar esa rama con `main`.
- Sin respaldos automáticos: ⚙ Ajustes → "Copiar JSON".
- Pendiente: mostrar últimas stats guardadas si Supabase no responde; importar partidas pegando texto.
