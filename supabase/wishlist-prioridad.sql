-- EDH Tracker · Wishlist: prioridad de cada carta. Ejecutar una vez en Supabase → SQL Editor.
alter table wishlist add column if not exists priority text; -- 'low' | 'mid' | 'high'; vacío = sin prioridad
