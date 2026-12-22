-- EDH Tracker · Wishlist de cada jugador. Ejecutar una vez en Supabase → SQL Editor.
-- Una fila por carta: para qué mazo es y qué carta reemplaza.
-- Comprada = bought_at; quitada = deleted_at (nunca se borra la fila).
create table if not exists wishlist (
  id bigint generated always as identity primary key,
  player text not null references players(name) on update cascade,
  card text not null,                  -- carta que falta comprar
  deck_id text not null,               -- id del mazo en la Biblioteca (Moxfield/Archidekt) o en decks; '' = sin mazo
  deck_name text not null default '',  -- nombre al guardarla, por si el mazo desaparece
  replaces text,                       -- carta del mazo que sale (opcional)
  version text,                        -- versión elegida, 'id de Scryfall:acabado' (0 normal, 1 foil, 2 etched); vacío = la más barata
  priority text,                       -- 'low' | 'mid' | 'high'; vacío = sin prioridad
  bought_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists wishlist_player on wishlist (player);
create table if not exists wishlist_history (id bigserial primary key, at timestamptz default now(), op text, row jsonb);
drop trigger if exists wishlist_log on wishlist;
create trigger wishlist_log before update or delete on wishlist for each row execute function log_change();

alter table wishlist enable row level security;
alter table wishlist_history enable row level security;
grant select, insert, update on wishlist to anon, authenticated;
drop policy if exists "leer" on wishlist;    create policy "leer"    on wishlist for select using (true);
drop policy if exists "agregar" on wishlist; create policy "agregar" on wishlist for insert with check (true);
drop policy if exists "editar" on wishlist;  create policy "editar"  on wishlist for update using (true);
