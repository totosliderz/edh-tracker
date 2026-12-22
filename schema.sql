-- EDH Tracker · esquema para Supabase (pegar en SQL Editor y ejecutar)
-- Sin login: cualquiera con el link puede ver, agregar y editar.
-- Protección: no se borra nada de verdad (borrado = papelera) y cada cambio
-- queda copiado en *_history, así siempre se puede recuperar.

create table players (
  name text primary key,
  created_at timestamptz default now()
);

create table decks (
  id text primary key,                 -- 'toto/ashling-the-limitless'
  commander text not null,
  owner text not null references players(name) on update cascade,
  colors text not null default '',     -- identidad en orden WUBRG, 'C' = incoloro
  ub boolean not null default false,   -- Universes Beyond
  list_url text,
  retired boolean not null default false,
  created_at timestamptz default now(),
  unique (owner, commander)
);

create table matches (
  id bigserial primary key,
  played_on date not null,
  turns int,
  duration_min int,                    -- duración de la partida en minutos (opcional)
  winner text references players(name) on update cascade,
  seats jsonb not null,                -- [{"p":"Toto","deck":"toto/kuja-genome-sorcerer"}, ...]
  note text,                           -- comentario opcional de la partida (máx. 280 caracteres en la app)
  deleted_at timestamptz,              -- papelera
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table ideas (
  id bigserial primary key,
  name text,
  rule text not null,
  kind text                            -- 'General' | 'Particular'
);

-- Historial: copia de cada fila antes de cada cambio
create table matches_history (id bigserial primary key, at timestamptz default now(), op text, row jsonb);
create table decks_history   (id bigserial primary key, at timestamptz default now(), op text, row jsonb);

-- security definer: guarda el historial con permisos del dueño (la web no puede leerlo ni escribirlo directo)
create or replace function log_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  execute format('insert into %I(op,row) values ($1,$2)', TG_TABLE_NAME || '_history')
    using TG_OP, to_jsonb(OLD);
  if TG_OP = 'UPDATE' and TG_TABLE_NAME = 'matches' then NEW.updated_at = now(); end if;
  return coalesce(NEW, OLD);
end $$;
create trigger matches_log before update or delete on matches for each row execute function log_change();
create trigger decks_log   before update or delete on decks   for each row execute function log_change();

-- Acceso público (anon): leer, agregar y editar. Sin DELETE desde la web.
alter table players enable row level security;
alter table decks   enable row level security;
alter table matches enable row level security;
alter table ideas   enable row level security;
alter table matches_history enable row level security;
alter table decks_history   enable row level security;

create policy "leer"    on players for select using (true);
create policy "agregar" on players for insert with check (true);
create policy "editar"  on players for update using (true);
create policy "leer"    on decks   for select using (true);
create policy "agregar" on decks   for insert with check (true);
create policy "editar"  on decks   for update using (true);
create policy "leer"    on matches for select using (true);
create policy "agregar" on matches for insert with check (true);
create policy "editar"  on matches for update using (true);
create policy "leer"    on ideas   for select using (true);
-- El historial no es accesible desde la web; solo tú desde el panel de Supabase.

-- ================= Deck Library (biblioteca de mazos de cada jugador) =================
-- Agregado en v1.4. Si tu base ya existía, ejecuta solo este bloque (está también en biblioteca.sql).
-- libraries: el usuario de Moxfield y la última copia de sus listas (se puede volver a leer de Moxfield).
-- library_state: lo que cada uno arma a mano (mira, wishlists, tierlist, repisa/desarmados); con historial.
create table if not exists libraries (
  player text primary key references players(name) on update cascade,
  moxfield_user text,                  -- usuario en Moxfield o Archidekt (ver source)
  source text not null default 'moxfield', -- 'moxfield' | 'archidekt'
  decks jsonb not null default '[]',
  synced_at timestamptz,
  updated_at timestamptz default now()
);
alter table libraries add column if not exists source text not null default 'moxfield';
create table if not exists library_state (
  player text primary key references players(name) on update cascade,
  state jsonb not null default '{}',
  updated_at timestamptz default now()
);
create table if not exists library_state_history (id bigserial primary key, at timestamptz default now(), op text, row jsonb);
drop trigger if exists library_state_log on library_state;
create trigger library_state_log before update or delete on library_state for each row execute function log_change();

alter table libraries enable row level security;
alter table library_state enable row level security;
alter table library_state_history enable row level security;
drop policy if exists "leer" on libraries;    create policy "leer"    on libraries for select using (true);
drop policy if exists "agregar" on libraries; create policy "agregar" on libraries for insert with check (true);
drop policy if exists "editar" on libraries;  create policy "editar"  on libraries for update using (true);
drop policy if exists "leer" on library_state;    create policy "leer"    on library_state for select using (true);
drop policy if exists "agregar" on library_state; create policy "agregar" on library_state for insert with check (true);
drop policy if exists "editar" on library_state;  create policy "editar"  on library_state for update using (true);

-- Toto parte con su Moxfield conectado y sus mazos ya separados en repisa / desarmados
insert into libraries (player, moxfield_user) values ('Toto', 'Sliderz') on conflict (player) do nothing;
insert into library_state (player, state) values ('Toto', '{"st":{"M2AzLCf_VEqRTxsr4Lxbug":"shelf","Lef1O80dh0Kxk4gVec0Epg":"shelf","-eODJsDoNUeUOdRpRdlAmg":"shelf","wtczgwYVq0y-IowtD_yUAQ":"shelf","PWkabwDGAUaN9PDtxfYnSA":"shelf","KHBaaofUfUmgHgUziAB8iQ":"shelf","lGOIUVO1gEitPGN2es-nwA":"shelf","QvG1ctM26ESDPYlsKUIQfA":"shelf","lqgG5kpH_kmELyLWuzwFuw":"shelf","PPNzXyYvhE-2yEJTrzIeYA":"shelf","OE0bo7O81kGaWpPFuXl1nw":"shelf","jBYPmxDxgUm9Ye5zrJKigg":"shelf","Psbb0xCjZUS3v4XBy1vrqA":"shelf","N-JKSvOeCUyzGjPvtUZuvQ":"shelf","E4Ebpfsi8kumB4pnxhViXg":"shelf","VnPRAUDHA0mpcS2PV3jTtw":"shelf","3EiDBvFWKE-EWsVGevHz7A":"shelf","eq2HCw1VM0-yw8AK2qTLdw":"retired","4sdWlTJS3kOA23Vrk3x8SQ":"retired","bxyEm6m7cEuXbrcwmJxl9w":"retired","3qhj0VOjDkusi9Tn2RTyCg":"retired","6ga1_TV8pEyMJsIyFYqJyg":"retired","0OeVhIOgcUy5anFjkjDksg":"retired","RCM39HurnEmJQuBwWnNHRw":"retired","CV8a2ssUNk2Lkxw_fPX9Bw":"retired","2E38aXz5Tkaq83Nu9jV1FQ":"retired","pYorY-dFG0OOnNeSA5uJDA":"retired","XfmlZ49MD0iJdFB28jsl-g":"retired","NgUu05-a5UKpdXMGp6YaQw":"retired","4mIT8PYtx0akLwMTfNVP5Q":"retired","2MQEasApKka9OKfk9ZuuHg":"retired","rR4-xDHa_kyxYY6J1gpIOg":"retired","tCVBhmNb5kO7FwlarpRbvQ":"retired","cILgs2oEOU6NUw0qybe5aA":"retired","C-6o3QaUmkevPm0mdEGkBA":"retired","VtDj4_yOKUy-pfl74_Q8ww":"retired","o-aWR-lcVUC_mK-Xvp8VWg":"retired","o5cFfg8OTk-DwDLCk7b3fw":"retired"}}'::jsonb) on conflict (player) do nothing;

-- Paseos / GP: rangos de fechas para filtrar las stats
create table events (
  id bigserial primary key,
  name text not null,
  start_date date not null,
  end_date date not null,
  created_at timestamptz default now()
);
alter table events enable row level security;
create policy "leer"    on events for select using (true);
create policy "agregar" on events for insert with check (true);
create policy "editar"  on events for update using (true);

-- v2.3: comentario en partidas (si la tabla ya existe)
-- alter table matches add column if not exists note text;

-- v2.4: retos editables desde la web (borrar = borrado suave con deleted_at)
alter table ideas add column if not exists deleted_at timestamptz;
create policy "agregar" on ideas for insert with check (true);
create policy "editar"  on ideas for update using (true);

-- Latido diario (ver supabase/keepalive.sql)
create table if not exists keepalive (
  id int primary key default 1 check (id = 1),
  last_ping timestamptz not null default now(),
  pings bigint not null default 0
);
alter table keepalive enable row level security; -- sin políticas: solo la función escribe

create or replace function latido() returns timestamptz
language sql security definer set search_path = public as $$
  insert into keepalive (id, last_ping, pings) values (1, now(), 1)
  on conflict (id) do update set last_ping = now(), pings = keepalive.pings + 1
  returning last_ping;
$$;

revoke all on function latido() from public;
grant execute on function latido() to anon;

-- ================= Wishlist (está también en supabase/wishlist.sql) =================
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
