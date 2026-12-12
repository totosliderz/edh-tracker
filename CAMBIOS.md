# Historial de versiones del EDH Tracker

## v2.3 · 12/12/2026
- si la base de datos no responde (o tarda más de 10 segundos), la página muestra las últimas stats guardadas en ese navegador, con un aviso que dice de qué fecha son y un botón para reintentar
- sin conexión no se pueden agregar, editar ni borrar partidas, mazos, jugadores ni paseos; el botón + Partida queda apagado hasta que vuelva la conexión
- si la base de datos responde tarde, la página cambia sola a los datos al día sin recargar

## v2.2 · 12/12/2026
- pegar varias partidas de una vez: en "+ Partida" → "📋 Pegar varias", se pega el texto del chat (commanders, ganador con W y fecha) y se arma cada partida sola
- el jugador sale del dueño del mazo; los commanders con varios dueños (Ashling, Azula, Omnath, Hearthhull, Frodo/Sam…) se resuelven por descarte dentro de la partida
- vista previa editable antes de guardar: lo dudoso queda marcado y no se guarda hasta elegirlo; avisa si una partida ya estaba guardada
- entiende fechas como 12/12, hoy, ayer o sábado, y una hora antes de las 6 am cuenta para el día anterior; también lee turnos y duración

## v2.1 · 04/12/2026
- filtro de paseos (GP) arriba a la derecha: botón Global o un paseo, y todas las stats, rankings e historial muestran solo las partidas de esas fechas
- se pueden agregar y editar paseos con nombre y fechas; vienen cargados #1 GP Limache 2025, #2 GP Tunquén 2026 y #3 GP Rapel 2026

## v2.0 · 04/12/2026
- nueva pestaña Biblioteca en el perfil de cada jugador: su repisa de mazos de Moxfield con listas, cartas en la mira, wishlists con precio Card Kingdom y tierlist
- cada jugador conecta su biblioteca pegando el link de su perfil de Moxfield o de Archidekt; se actualiza con un botón
- en la biblioteca, cada mazo muestra sus partidas y winrate del tracker
- función en Supabase (moxfield) que lee Moxfield y Archidekt desde el servidor, con marcador de respaldo si Moxfield la bloquea
- mazos con dos commanders (partner): botón "+ Partner" al crear o editar un mazo, y el arte muestra a los dos lado a lado (también en la Biblioteca)
- nombres completos para los mazos partner: Jeska & Ardenn, Frodo & Sam, Malcolm & Breeches, Okaun & Zndrsplt y Sixth Doctor & Peri Brown
- la página ya no se recarga sola al volver a la pestaña (alt-tab); para ver partidas nuevas se recarga el navegador
- ordenar tablas o abrir un mazo ya no hace parpadear la página
- en Colores, al tocar una identidad se despliegan sus mazos con dueño, partidas, winrate y link a la lista
- se quita el subtítulo "Commander del grupo" del título

## v1.3 · 25/11/2026
- se corrige error al borrar o editar partidas (permisos del historial de cambios en la base de datos)
- en el perfil de cada jugador, sus mazos se abren dentro de la lista sin salir del perfil
- perfil con última partida (fecha y hace cuánto), último mazo usado y "última vez" de cada mazo
- todas las tablas se ordenan tocando el título (otra vez para invertir)
- historial de partidas con cada jugador y su mazo como etiqueta, en dos columnas y dos filas
- las partidas jugadas antes de las 6 am cuentan para el día anterior

## v1.2 · 24/11/2026
- pestaña Jugadores ordenada por cantidad de partidas jugadas
- en Mazos, el detalle de cada mazo se abre dentro de la lista, justo bajo el mazo, sin volver arriba

## v1.1 · 24/11/2026
- agregar partida: la ventana queda fija arriba y crece hacia abajo, los nombres ya no se mueven al tocarlos
- elegir mazo escribiendo: muestra los últimos 4 mazos del jugador y filtra solo los que empiezan con las letras que escribes
- duración opcional de la partida (hh:mm), visible en el historial y como promedio en el resumen
- título de la app y títulos principales con la fuente Beleren de Magic
- botón de modo claro / oscuro junto a la versión
- pestaña Ranking (antes Jugadores) y nueva pestaña Jugadores con los perfiles de cada uno
- se quita "powered by Claude" del banner

## v1.0 · 24/11/2026
- primera versión web del EDH Tracker: ranking de jugadores y mazos, historial, colores, retos y datos curiosos
- agregar partidas rápido: cada jugador ve solo sus mazos, "misma mesa que la última" y corona para el ganador
- base de datos compartida en Supabase, sin login, con papelera e historial de cambios
- mazos separados en commander + dueño, con detección automática de colores y Universes Beyond vía Scryfall
- 284 partidas importadas desde la planilla, con fechas invertidas y la partida #227 corregidas
- versión automática en cada commit, historial de versiones (CAMBIOS.md) y banner inferior con la versión
