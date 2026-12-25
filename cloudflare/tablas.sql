-- EDH Tracker · tablas para Cloudflare D1 (SQLite). Equivale a schema.sql de Supabase.
-- No se ejecuta a mano: copiar.mjs lo junta con los datos y los disparadores en salida/carga.sql.
-- Fechas en texto ISO; ub/retired son 0/1; seats, decks y state son JSON en texto.
create table players (
  name text primary key not null,
  created_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table decks (
  id text primary key not null,
  commander text not null,
  owner text not null references players(name) on update cascade,
  colors text not null default '',
  ub integer not null default 0 check (ub in (0,1)),
  list_url text,
  retired integer not null default 0 check (retired in (0,1)),
  created_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  unique (owner, commander)
);
create table matches (
  id integer primary key autoincrement,
  played_on text not null,
  turns integer,
  duration_min integer,
  winner text references players(name) on update cascade,
  seats text not null check (json_valid(seats)),
  note text,
  deleted_at text,
  created_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table ideas (
  id integer primary key autoincrement,
  name text,
  rule text not null,
  kind text,
  deleted_at text
);
create table events (
  id integer primary key autoincrement,
  name text not null,
  start_date text not null,
  end_date text not null,
  created_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table libraries (
  player text primary key not null references players(name) on update cascade,
  moxfield_user text,
  source text not null default 'moxfield',
  decks text not null default '[]' check (json_valid(decks)),
  synced_at text,
  updated_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table library_state (
  player text primary key not null references players(name) on update cascade,
  state text not null default '{}' check (json_valid(state)),
  updated_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create table wishlist (
  id integer primary key autoincrement,
  player text not null references players(name) on update cascade,
  card text not null,
  deck_id text not null,
  deck_name text not null default '',
  replaces text,
  version text,
  priority text,
  bought_at text,
  deleted_at text,
  created_at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
create index wishlist_player on wishlist (player);
-- Historial: el Worker no lo expone; se mira desde el panel de Cloudflare.
create table matches_history (id integer primary key autoincrement, at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')), op text, "row" text);
create table decks_history (id integer primary key autoincrement, at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')), op text, "row" text);
create table library_state_history (id integer primary key autoincrement, at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')), op text, "row" text);
create table wishlist_history (id integer primary key autoincrement, at text default (strftime('%Y-%m-%dT%H:%M:%fZ','now')), op text, "row" text);
