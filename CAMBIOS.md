# Historial de versiones del EDH Tracker

## v2.15 · 30/12/2026
- pegar partidas: la duración también se reconoce con tiempo, duracion o t adelante (T6 sigue siendo 6 turnos)
- pegar partidas: reconoce un mazo aunque tenga una letra mal escrita, como okaum, y avisa cuál leyó

## v2.14 · 30/12/2026
- pegar partidas: el ganador se puede marcar con W, win o winner
- pegar partidas: reconoce duraciones de menos de una hora escritas como 30m

## v2.13 · 30/12/2026
- pegar partidas: ahora reconoce los turnos escritos como T6 y la duración como 2hrs30, en la misma línea, abajo o arriba de cada partida
- pegar partidas: la duración leída se ve y se puede corregir antes de guardar
- pegar partidas: ya no separa en dos un mazo con coma en el nombre cuando va con el jugador

## v2.12 · 25/12/2026
- La base de datos ahora está en Cloudflare en vez de Supabase; todo funciona igual y con el mismo link

## v2.11 · 22/12/2026
- wishlist: botón Importar lista de cartas, para pegar una lista completa y agregarlas todas de una vez
- wishlist: nueva columna Prioridad (low, mid, high), que se puede ordenar

## v2.10 · 22/12/2026
- wishlist: tendencia del precio en 30 días (sube en rojo, baja en verde), en una columna ordenable; en el celular va bajo el precio
- wishlist: al tocar la foto se puede elegir otra versión de la carta y seguir el precio de esa, o volver a la más barata
- wishlist: botón Usar las más baratas, que busca la versión más barata de todas las cartas de la lista
- wishlist: la foto es la de la edición a la que corresponde el precio; la más barata ahora también considera las foil

## v2.9 · 22/12/2026
- wishlist: ahora es una sola tabla con foto, nombre, tipo, coste, color, precio, mazo, carta que reemplaza y fecha
- wishlist: todo se agrega y se edita en la misma tabla, sin ventanas; tipo, coste, color y precio se llenan solos
- wishlist: el mazo y la carta que reemplaza son opcionales
- wishlist: las columnas se ordenan con un clic y se cambian de lugar arrastrándolas (se recuerda)
- wishlist: las cartas compradas o quitadas quedan en un historial y se pueden devolver a la lista
- wishlist: en el celular la tabla es compacta y muestra solo foto, carta, precio, mazo y carta que reemplaza, con botones chicos
- wishlist: al tocar la foto de una carta se agranda con una animación; se cierra tocando afuera

## v2.8 · 22/12/2026
- perfil de jugador: nuevo botón Wishlist junto a Estadísticas y Biblioteca; abre la wishlist personal en otra pestaña
- wishlist: cada carta se guarda con el mazo que la va a usar y la carta que reemplaza, con sugerencias sacadas de la lista de ese mazo
- wishlist: precio de Card Kingdom de cada carta (versión más barata), total por mazo y total general; se actualiza una vez al día
- wishlist: botón ✓ de comprada, que quita la carta y sugiere ir a Moxfield a hacer el cambio (se puede deshacer)
- wishlist: vista completa de todos los mazos o de uno solo, botón para abrir cada mazo en Moxfield y copiar la lista
- biblioteca: la wishlist de cada mazo ahora abre la página nueva; el marcador de Moxfield ya no lee precios

## v2.7 · 22/12/2026
- la tarea que mantiene activa la base ahora corre a diario y escribe un latido

## v2.6 · 12/12/2026
- logros: se quitan los de ganar con mazo de 1, 3, 4 o 5 colores e incoloro, los de mazos armados y el de ganar en un paseo
- logros: los de mazos cuentan mazos distintos jugados (5, 10, 20 y 30)
- logros: tiempo perdido baja a 2 horas
- logros: nuevos logros difíciles: devoto de cada color, rey del paseo, número uno, mano de hierro, herrero (commander artefacto), encantador, caminante (planeswalker), monógamo, nunca repite, comodín, revancha, triple estreno, junta eterna, domador del UB y más
- logros: cada logro tiene una i que muestra quién más lo tiene
- logros: ordenados de los más únicos a los más comunes, y luego por categoría
- logros: Maestro WUBRG ahora solo cuenta victorias con mazos de 1 o 2 colores
- logros: se quitan los de mesa de 3, mesa de 5 o más y partida de 3 horas

## v2.5 · 12/12/2026
- ranking y mazos: nuevo botón Real ELO que cambia el winrate suavizado por un ELO real calculado partida por partida (se recuerda la elección)
- ranking y mazos: las divisiones se ajustan a la escala del ELO real cuando está activo
- jugadores: nueva sección de logros en el perfil con 72 medallas para ganar (65 positivas y 7 con 🥀), las bloqueadas en gris con su condición, avance y cuántos jugadores la tienen
- jugadores: cada logro ganado dice con qué mazo, contra quién o en qué fecha se ganó
- jugadores: las medallas de títulos muestran el mazo o el otro jugador involucrado
- jugadores: se quita el tamaño de mesa promedio del perfil
- ajustes e historial de versiones: se cierran al tocar afuera de la ventana
- mazos: se quita la explicación de las divisiones
- agregar e importar partidas: si alguien gana un logro nuevo, sale una ventana que dice quién lo ganó, qué es y con qué mazo

## v2.4 · 11/12/2026
- resumen: se quita el gráfico de partidas por año
- resumen: la última junta muestra cuántos días han pasado
- los datos curiosos pasan a la pestaña Datos
- nuevo botón de engranaje junto a "Hecho por Toto" que abre los ajustes (detectar UB, copiar JSON, restaurar y papelera)
- retos: ahora se pueden agregar, editar y borrar
- ranking: se quita el texto explicativo del ELO
- jugadores: el perfil muestra como medallas los títulos de los datos curiosos que tiene cada jugador (el más variado, rey del UB, coleccionista, etc.)

## v2.3 · 11/12/2026
- resumen: el gráfico de sesiones se cambia por partidas por mes (meses sin juntas en 0) y partidas por año
- datos curiosos: más de 30 datos nuevos (coleccionista, fan y alergia a un color, rey del UB, puristas, UB vs clásico, arcoíris, mazo maldito, juntando polvo, peor racha, sequía, víctima favorita, inseparables, junta récord, día favorito, rey de los paseos y más)
- historial: carga las 50 partidas más recientes con botones "Cargar 50 más" y "Cargar todas"
- historial: número de partida a la izquierda y cada partida en su propia tarjeta separada
- comentario opcional al agregar o editar una partida (máx. 280 caracteres), se ve en el historial en un cuadrito y también se puede buscar
- la página se separó en varios archivos (estilos, una parte por pestaña y la planilla aparte) para que sea más fácil de mantener; se ve y funciona igual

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
