# EDH Tracker

Stats de las partidas de Commander del grupo. Sin login: cualquiera con el link ve, agrega y edita.

## Puesta en marcha (una vez)

1. **Supabase**: crea un proyecto nuevo (gratis). En *SQL Editor* ejecuta `schema.sql` y después `seed.sql` (trae las 284 partidas de la planilla).
2. En *Project Settings → API* copia la **Project URL** y la **anon public key** y pégalas en `config.js`.
3. **GitHub**: sube esta carpeta a un repo público, ve a *Settings → Pages*, elige la rama `main` y la carpeta raíz. Queda en `https://<usuario>.github.io/<repo>/`.
4. Abre la página → pestaña **Datos** → "Detectar en todos los mazos" para marcar UB automáticamente. Revisa los que diga "no encontrados" (por ejemplo "Frodo / Sam": conviene escribir los nombres completos de las cartas).

## Seguridad sin login

- Borrar una partida la manda a la **papelera** (pestaña Datos), no se pierde.
- Cada edición de partidas y mazos queda copiada en `matches_history` / `decks_history`, visibles solo desde el panel de Supabase.
- La web no tiene permiso para borrar filas de verdad.

## Biblioteca de mazos (Deck Library)

Cada jugador tiene una pestaña **Biblioteca** en su perfil (Jugadores → nombre → Biblioteca): una repisa con sus mazos de Moxfield o Archidekt, la lista de cada uno, cartas "en la mira" y una tierlist. Cada uno pega el link de su perfil de Moxfield o de Archidekt la primera vez. También se abre sola en `library.html?p=Nombre`.

Puesta en marcha (una vez):

1. **Base de datos**: en Supabase → *SQL Editor* ejecuta `biblioteca.sql` (crea `libraries` y `library_state`, con historial).
2. **Función que lee Moxfield y Archidekt**: en Supabase → *Edge Functions* → *Deploy a new function* → *Via Editor*. Ponle de nombre `moxfield`, pega el contenido de `supabase/functions/moxfield/index.ts` y toca *Deploy*.
   Con la CLI de Supabase es `supabase functions deploy moxfield`.
3. Archidekt también se puede leer directo desde la página. Si Moxfield bloquea a la función, la página lo detecta y ofrece el plan B: un marcador ("bookmarklet") que se usa estando en Moxfield y se pega de vuelta en la biblioteca.

## Wishlist

Botón **Wishlist** en el perfil de cada jugador (`wishlist.html?p=Nombre`): cartas por comprar, para qué mazo son, cuál reemplazan y su precio en Card Kingdom. Las sugerencias de reemplazo salen de la lista del mazo guardada en la Biblioteca.

Puesta en marcha (una vez):

1. En Supabase → *SQL Editor* ejecuta `supabase/wishlist.sql`.
2. Los precios los arma a diario el workflow **Precios Card Kingdom** (datos de MTGJSON) en la rama `precios`. Parte solo al subir los cambios; para correrlo a mano: *Actions* → *Precios Card Kingdom* → *Run workflow*. Si una carta no tiene precio ahí, se muestra una referencia de TCGplayer, rotulada.
