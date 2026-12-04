-- EDH Tracker · Deck Library. Ejecutar una vez en Supabase → SQL Editor.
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
