-- Latido para que Supabase no pause el proyecto por poco uso.
-- Pegar una vez en Supabase → SQL Editor → Run.
-- La tarea de GitHub "Mantener Supabase activo" llama a latido() todos los días.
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
