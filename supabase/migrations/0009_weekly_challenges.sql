-- Weekly Surface and Aviation challenges for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001, 0002, 0003, 0004, 0005, 0006, 0007, and 0008 first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app. The owner reviews and runs it.

alter table public.quiz_attempts add column if not exists quiz_kind text;
alter table public.quiz_attempts add column if not exists challenge_week date;
alter table public.quiz_attempts add column if not exists challenge_track text;

update public.quiz_attempts
set quiz_kind = 'practice-misses'
where coalesce(quiz_kind, 'regular') = 'regular'
  and filters ->> 'mode' = 'review';

update public.quiz_attempts
set quiz_kind = 'regular'
where quiz_kind is null;

alter table public.quiz_attempts alter column quiz_kind set default 'regular';
alter table public.quiz_attempts alter column quiz_kind set not null;

alter table public.quiz_attempts drop constraint if exists quiz_attempts_quiz_kind_allowed;
alter table public.quiz_attempts
  add constraint quiz_attempts_quiz_kind_allowed
  check (quiz_kind in ('regular', 'practice-misses', 'challenge', 'challenge-practice'));

alter table public.quiz_attempts drop constraint if exists quiz_attempts_challenge_track_allowed;
alter table public.quiz_attempts
  add constraint quiz_attempts_challenge_track_allowed
  check (challenge_track is null or challenge_track in ('surface', 'aviation'));

alter table public.quiz_attempts drop constraint if exists quiz_attempts_challenge_fields;
alter table public.quiz_attempts
  add constraint quiz_attempts_challenge_fields
  check (
    (
      quiz_kind in ('challenge', 'challenge-practice')
      and challenge_week is not null
      and challenge_track is not null
    )
    or (
      quiz_kind in ('regular', 'practice-misses')
      and challenge_week is null
      and challenge_track is null
    )
  );

create unique index if not exists quiz_attempts_one_challenge_per_week_track
  on public.quiz_attempts (user_id, challenge_week, challenge_track)
  where quiz_kind = 'challenge';

create index if not exists quiz_attempts_challenge_week_track_idx
  on public.quiz_attempts (challenge_week, challenge_track, quiz_kind);

create or replace view public.progress_attempts
with (security_invoker = true)
as
select
  id,
  user_id,
  email,
  started_at,
  completed_at,
  filters,
  question_count,
  correct_count,
  score_pct,
  answers,
  quiz_kind,
  challenge_week,
  challenge_track
from public.quiz_attempts;

revoke all on table public.progress_attempts from public, anon, authenticated;
grant select on table public.progress_attempts to authenticated;

create table if not exists public.challenge_weeks (
  week_start date not null,
  track text not null,
  question_ids text[] not null,
  created_at timestamptz not null default now(),
  primary key (week_start, track)
);

alter table public.challenge_weeks add column if not exists question_ids text[] not null default '{}';
alter table public.challenge_weeks add column if not exists created_at timestamptz not null default now();

alter table public.challenge_weeks drop constraint if exists challenge_weeks_track_allowed;
alter table public.challenge_weeks
  add constraint challenge_weeks_track_allowed
  check (track in ('surface', 'aviation'));

alter table public.challenge_weeks drop constraint if exists challenge_weeks_friday;
alter table public.challenge_weeks
  add constraint challenge_weeks_friday
  check (extract(dow from week_start) = 5);

alter table public.challenge_weeks drop constraint if exists challenge_weeks_question_count;
alter table public.challenge_weeks
  add constraint challenge_weeks_question_count
  check (cardinality(question_ids) = 20);

alter table public.challenge_weeks enable row level security;

drop policy if exists challenge_weeks_select_active_member on public.challenge_weeks;
create policy challenge_weeks_select_active_member
on public.challenge_weeks
for select
to authenticated
using (
  exists (
    select 1
    from public.members
    where email = lower(auth.jwt() ->> 'email')
      and active = true
  )
);

revoke all on table public.challenge_weeks from public, anon, authenticated;
grant select on table public.challenge_weeks to authenticated;

create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.members
    where email = lower(auth.jwt() ->> 'email')
      and active = true
  );
$$;

revoke all on function public.is_active_member() from public, anon;
grant execute on function public.is_active_member() to authenticated;

create or replace function public.challenge_week_start(at_time timestamptz default now())
returns date
language sql
stable
set search_path = public
as $$
  select (
    (at_time at time zone 'America/New_York')::date
    - ((extract(dow from (at_time at time zone 'America/New_York'))::integer + 2) % 7)
  );
$$;

revoke all on function public.challenge_week_start(timestamptz) from public, anon;
grant execute on function public.challenge_week_start(timestamptz) to authenticated;

create or replace function public.challenge_track_qualifications(p_track text)
returns text[]
language sql
immutable
set search_path = public
as $$
  select case p_track
    when 'surface' then array['Crew', 'Coxswain']
    when 'aviation' then array[
      'Aircrew',
      'Air Observer',
      'Copilot',
      'First Pilot',
      'Aircraft Commander',
      'Instructor Pilot',
      'Flight Examiner'
    ]
    else null
  end;
$$;

revoke all on function public.challenge_track_qualifications(text) from public, anon;
grant execute on function public.challenge_track_qualifications(text) to authenticated;

create or replace function public.get_weekly_challenge(p_track text, p_week_start date default null)
returns table (
  week_start date,
  track text,
  question_ids text[],
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  target_week date;
  current_week date;
  quals text[];
  picked text[];
  needed integer;
begin
  if not public.is_active_member() then
    raise exception 'Only an allowlisted member can open a weekly challenge.';
  end if;

  quals := public.challenge_track_qualifications(p_track);
  if quals is null then
    raise exception 'Challenge track must be surface or aviation.';
  end if;

  current_week := public.challenge_week_start(now());
  target_week := coalesce(p_week_start, current_week);

  if extract(dow from target_week) <> 5 then
    raise exception 'Challenge week must start on a Friday.';
  end if;

  if target_week > current_week then
    raise exception 'That challenge week has not opened yet.';
  end if;

  return query
  select cw.week_start, cw.track, cw.question_ids, cw.created_at
  from public.challenge_weeks cw
  where cw.week_start = target_week
    and cw.track = p_track;

  if found then
    return;
  end if;

  with eligible as (
    select q.id
    from public.questions q
    where q.active = true
      and q.qualifications && quals
  ),
  used as (
    select distinct unnest(cw.question_ids) as id
    from public.challenge_weeks cw
    where cw.track = p_track
      and cw.week_start < target_week
  ),
  fresh as (
    select e.id
    from eligible e
    where not exists (select 1 from used u where u.id = e.id)
    order by random()
    limit 20
  )
  select coalesce(array_agg(fresh.id), '{}')
  into picked
  from fresh;

  needed := 20 - coalesce(cardinality(picked), 0);
  if needed > 0 then
    select picked || coalesce(array_agg(extra.id), '{}')
    into picked
    from (
      select e.id
      from public.questions e
      where e.active = true
        and e.qualifications && quals
        and not (e.id = any (picked))
      order by random()
      limit needed
    ) extra;
  end if;

  if coalesce(cardinality(picked), 0) <> 20 then
    raise exception 'Not enough active questions are available for this challenge.';
  end if;

  insert into public.challenge_weeks (week_start, track, question_ids)
  values (target_week, p_track, picked)
  on conflict on constraint challenge_weeks_pkey do nothing;

  return query
  select cw.week_start, cw.track, cw.question_ids, cw.created_at
  from public.challenge_weeks cw
  where cw.week_start = target_week
    and cw.track = p_track;
end;
$$;

revoke all on function public.get_weekly_challenge(text, date) from public, anon;
grant execute on function public.get_weekly_challenge(text, date) to authenticated;
