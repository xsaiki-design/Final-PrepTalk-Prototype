-- PrepTalk usability testing: sessions, events and the team allowlist.
-- Participant devices use the public anon key and can only INSERT.
-- Signed-in teammates on test_admins can read, edit notes and delete.

-- Sessions: one row per participant run
create table public.test_sessions (
  id                uuid primary key,             -- generated on the client
  session_name      text not null check (char_length(session_name) between 1 and 120),
  participant_id    text not null check (participant_id ~ '^P[0-9]{1,4}$'),
  facilitator_notes text not null default '' check (char_length(facilitator_notes) <= 5000),
  started_at        timestamptz not null,
  device_info       text check (char_length(device_info) <= 300),
  app_version       text check (char_length(app_version) <= 60),
  created_at        timestamptz not null default now()
);

-- Events: append-only interaction log
create table public.test_events (
  id                  uuid primary key,           -- generated on the client, for safe retries
  session_id          uuid not null references public.test_sessions(id) on delete cascade,
  ts                  timestamptz not null,
  ms_since_task_start integer,
  participant_id      text not null,
  task_id             text check (char_length(task_id) <= 20),
  screen              text check (char_length(screen) <= 80),
  event_type          text not null check (event_type in (
                        'session_start','session_end',
                        'task_start','task_complete','task_abandon',
                        'tap','misclick','nav','back',
                        'record_start','record_pause','record_resume','record_finish','record_cancel',
                        'points_notification_shown','points_notification_dismissed')),
  element_id          text check (char_length(element_id) <= 80),
  element_label       text check (char_length(element_label) <= 60),
  detail              text check (char_length(detail) <= 300)
);

create index test_events_session_ts_idx on public.test_events (session_id, ts);

-- Team allowlist for the admin dashboard
create table public.test_admins (
  email text primary key
);

-- Is the signed-in user on the allowlist? SECURITY DEFINER so it can read test_admins
-- without a policy loop; it only ever answers about the caller's own email.
create or replace function public.is_test_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.test_admins
    where lower(email) = lower(auth.jwt() ->> 'email')
  );
$$;

revoke all on function public.is_test_admin() from public;
grant execute on function public.is_test_admin() to anon, authenticated;

alter table public.test_sessions enable row level security;
alter table public.test_events   enable row level security;
alter table public.test_admins   enable row level security;

-- Table privileges for the Data API. Some projects don't expose new tables to
-- anon/authenticated automatically; RLS below still decides which rows each role sees.
grant insert on public.test_sessions, public.test_events to anon, authenticated;
grant select, update, delete on public.test_sessions to authenticated;
grant select, delete on public.test_events to authenticated;
grant select on public.test_admins to authenticated;

-- Participant devices (anon) can only INSERT. No reading, updating or deleting.
create policy "insert sessions" on public.test_sessions
  for insert to anon, authenticated with check (true);
create policy "insert events" on public.test_events
  for insert to anon, authenticated with check (true);

-- Team members (signed in AND on the allowlist) can read, edit notes and delete.
create policy "admins read sessions"   on public.test_sessions for select to authenticated using (public.is_test_admin());
create policy "admins update sessions" on public.test_sessions for update to authenticated using (public.is_test_admin()) with check (public.is_test_admin());
create policy "admins delete sessions" on public.test_sessions for delete to authenticated using (public.is_test_admin());
create policy "admins read events"     on public.test_events   for select to authenticated using (public.is_test_admin());
create policy "admins delete events"   on public.test_events   for delete to authenticated using (public.is_test_admin());
create policy "admins read allowlist"  on public.test_admins   for select to authenticated using (public.is_test_admin());

-- Live updates in the dashboard (it falls back to polling every 15 s without this).
alter publication supabase_realtime add table public.test_sessions;

-- Seed the team (replace with real addresses, then run this line)
-- insert into public.test_admins (email) values ('teammate1@mail.utoronto.ca'), ('teammate2@mail.utoronto.ca');
