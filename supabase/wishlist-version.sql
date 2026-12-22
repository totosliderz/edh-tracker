-- EDH Tracker · Wishlist: versión elegida de cada carta. Ejecutar una vez en Supabase → SQL Editor.
alter table wishlist add column if not exists version text; -- 'id de Scryfall:acabado' (0 normal, 1 foil, 2 etched); vacío = la más barata
