-- All Auxiliary weekly challenge for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001 through 0010 first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app. The owner reviews and runs it.

alter table public.quiz_attempts drop constraint if exists quiz_attempts_challenge_track_allowed;
alter table public.quiz_attempts
  add constraint quiz_attempts_challenge_track_allowed
  check (challenge_track is null or challenge_track in ('surface', 'aviation', 'general'));

alter table public.challenge_weeks drop constraint if exists challenge_weeks_track_allowed;
alter table public.challenge_weeks
  add constraint challenge_weeks_track_allowed
  check (track in ('surface', 'aviation', 'general'));

create or replace function public.challenge_track_qualifications(p_track text)
returns text[]
language sql
immutable
set search_path = public, pg_temp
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
    when 'general' then array[]::text[]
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
set search_path = public, pg_temp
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

  if p_track is null or p_track not in ('surface', 'aviation', 'general') then
    raise exception 'Challenge track must be surface, aviation, or general.';
  end if;

  quals := public.challenge_track_qualifications(p_track);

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
      and (
        (
          p_track = 'general'
          and coalesce(cardinality(q.qualifications), 0) = 0
        )
        or (
          p_track <> 'general'
          and q.qualifications && quals
        )
      )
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
        and (
          (
            p_track = 'general'
            and coalesce(cardinality(e.qualifications), 0) = 0
          )
          or (
            p_track <> 'general'
            and e.qualifications && quals
          )
        )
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
