# Pasar EDH Tracker de Supabase a Cloudflare

Hasta el paso 6 la página sigue en Supabase y no cambia nada para nadie.
Los comandos se corren desde la carpeta del repo, en PowerShell. La primera vez `npx` pide instalar `wrangler` (la herramienta oficial de Cloudflare): acepta.

## 1. Cuenta
Crea una cuenta gratis en https://dash.cloudflare.com/sign-up (no pide tarjeta). Luego conecta este PC (se abre el navegador):

    npx.cmd wrangler login

## 2. Crear la base

    npx.cmd wrangler d1 create edh

Copia el `database_id` que muestra y pégalo en `cloudflare/wrangler.toml`. Si ofrece agregarlo solo a la configuración, di que no.

## 3. Publicar el Worker

    npx.cmd wrangler deploy --config cloudflare/wrangler.toml

La primera vez pide elegir un subdominio. Al final muestra la dirección: `https://edh-tracker.TU-SUBDOMINIO.workers.dev`.

## 4. Probar Moxfield (lo único incierto)
Abre en el navegador `https://edh-tracker.TU-SUBDOMINIO.workers.dev/mox/usuario/Sliderz`.
- Sale un texto largo con mazos: funciona.
- Sale "Moxfield respondió 403" u otro error: Moxfield bloquea a Cloudflare. Todo lo demás sirve igual, pero los mazos de Moxfield se actualizarían con el marcador de la Biblioteca. Decide si sigues.

## 5. Copiar los datos
Avisa al grupo que no anote nada hasta terminar el paso 6.

    node cloudflare/copiar.mjs

Pide la clave `service_role` (Supabase → Project Settings → API Keys): cópiala con el botón Copy y en la terminal aprieta solo Enter, sin pegarla. Solo se usa para leer el historial: no se guarda. No la pegues en ningún archivo ni chat.
Deja en `cloudflare/salida/` un respaldo (guárdalo también fuera del repo) y `carga.sql`. Para subirlo:

    npx.cmd wrangler d1 execute edh --remote --config cloudflare/wrangler.toml --file cloudflare/salida/carga.sql

Este comando **reemplaza** lo que haya en la base de Cloudflare: no lo repitas después del paso 6. Comprueba:

    node cloudflare/copiar.mjs comprobar https://edh-tracker.TU-SUBDOMINIO.workers.dev

Tiene que decir "Todo igual en las dos bases".

## 6. Activar
En `config.js` pon la dirección en `nubeUrl` y haz commit y push. En un par de minutos la página usa Cloudflare.
Pide a todos recargar: una pestaña abierta de antes sigue guardando en Supabase.
Prueba: agregar una partida y mandarla a la papelera, editar un mazo, la wishlist y "Actualizar mazos" en la Biblioteca.

**Volver atrás:** deja `nubeUrl: ''` y haz push. Lo anotado mientras tanto queda solo en Cloudflare.

## 7. Liberar el cupo de Supabase
Cuando todo ande bien, en Supabase: Project Settings → General → **Pause project**. Pausado ya no cuenta para el límite de 2.
Bórralo recién después de unas semanas y con el respaldo guardado.

## Después
- El historial (`matches_history`, etc.) se mira en Cloudflare → Storage & Databases → D1 → edh → Console.
- D1 gratis permite volver la base a cualquier momento de los últimos 7 días (Time Travel).
- Si cambias `worker.js`, repite el comando del paso 3.
