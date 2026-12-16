-- COOKED OR GOATED? online rooms.
-- Players never touch these tables. Only the "room" function can, through the
-- functions below, so votes can't be read by anyone while a round is running.

create table public.rooms (
  code       text primary key check (code ~ '^[A-Z0-9]{4}$'),
  topic      uuid not null default gen_random_uuid(),  -- secret live-update channel, given to members only
  state      jsonb not null,
  seats      jsonb not null default '{}',              -- player id -> { k: hash of their key, s: last seen (ms) }
  rev        int  not null default 0,
  updated_at timestamptz not null default now()
);
create index rooms_updated_at on public.rooms (updated_at);

create table public.throttle (
  who    text not null,               -- keyed hash, never a raw IP address
  window_start timestamptz not null,
  hits   int not null default 1,
  primary key (who, window_start)
);

alter table public.rooms enable row level security;
alter table public.throttle enable row level security;
revoke all on public.rooms, public.throttle from anon, authenticated;

create function public.room_load(p_code text) returns jsonb
language sql stable set search_path = '' as $$
  select to_jsonb(r) from public.rooms r
  where r.code = p_code and r.updated_at > now() - interval '2 hours';
$$;

-- takes the code if it's free or its old room has expired
create function public.room_create(p_code text, p_state jsonb, p_seats jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare made public.rooms;
begin
  delete from public.rooms where code = p_code and updated_at <= now() - interval '2 hours';
  insert into public.rooms (code, state, seats) values (p_code, p_state, p_seats)
  on conflict (code) do nothing returning * into made;
  return case when made.code is null then null else to_jsonb(made) end;
end $$;

-- saves only if nobody else saved first; the caller reloads and tries again
create function public.room_save(p_code text, p_rev int, p_state jsonb, p_seats jsonb) returns boolean
language sql set search_path = '' as $$
  with saved as (
    update public.rooms set state = p_state, seats = p_seats, rev = p_rev + 1, updated_at = now()
    where code = p_code and rev = p_rev returning 1
  ) select exists (select 1 from saved);
$$;

create function public.room_seen(p_code text, p_id text, p_at bigint) returns void
language sql set search_path = '' as $$
  update public.rooms set seats = jsonb_set(seats, array[p_id, 's'], to_jsonb(p_at)), updated_at = now()
  where code = p_code and seats ? p_id;
$$;

create function public.room_delete(p_code text) returns void
language sql set search_path = '' as $$ delete from public.rooms where code = p_code; $$;

create function public.room_count() returns int
language sql stable set search_path = '' as $$
  select count(*)::int from public.rooms where updated_at > now() - interval '3 minutes';
$$;

-- true while `p_who` is under `p_max` hits in the current window
create function public.throttle_hit(p_who text, p_max int, p_secs int) returns boolean
language sql set search_path = '' as $$
  insert into public.throttle as t (who, window_start)
  values (p_who, to_timestamp(floor(extract(epoch from now()) / p_secs) * p_secs))
  on conflict (who, window_start) do update set hits = t.hits + 1
  returning hits <= p_max;
$$;

revoke execute on function
  public.room_load(text), public.room_create(text, jsonb, jsonb), public.room_save(text, int, jsonb, jsonb),
  public.room_seen(text, text, bigint), public.room_delete(text), public.room_count(), public.throttle_hit(text, int, int)
from public, anon, authenticated;
grant execute on function
  public.room_load(text), public.room_create(text, jsonb, jsonb), public.room_save(text, int, jsonb, jsonb),
  public.room_seen(text, text, bigint), public.room_delete(text), public.room_count(), public.throttle_hit(text, int, int)
to service_role;

-- Live updates: anyone may listen on a room channel if they know its secret
-- topic. There is no insert policy, so only the server can send.
create policy "listen to a room" on realtime.messages
for select to anon, authenticated
using (extension = 'broadcast' and (select realtime.topic()) like 'room:%');

-- Names and chat don't outlive the game.
create extension if not exists pg_cron;
select cron.schedule('sweep-rooms', '*/20 * * * *', $$
  delete from public.rooms where updated_at < now() - interval '2 hours';
  delete from public.throttle where window_start < now() - interval '1 hour';
$$);
