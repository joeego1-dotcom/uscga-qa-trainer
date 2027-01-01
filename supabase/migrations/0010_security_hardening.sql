-- 0010_security_hardening.sql
-- Pre-release security review, 2027-01-01. Low-severity hardening.

-- 1) Force user_id/email on quiz attempts and link clicks from the signed-in user.
create or replace function public.quiz_attempts_prepare_insert()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.user_id := auth.uid();
  new.email := lower(auth.jwt() ->> 'email');
  return new;
end;
$$;
revoke all on function public.quiz_attempts_prepare_insert() from public, anon, authenticated;

drop trigger if exists quiz_attempts_prepare_insert on public.quiz_attempts;
create trigger quiz_attempts_prepare_insert
before insert on public.quiz_attempts
for each row execute function public.quiz_attempts_prepare_insert();

create or replace function public.link_clicks_prepare_insert()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.user_id := auth.uid();
  new.email := lower(auth.jwt() ->> 'email');
  return new;
end;
$$;
revoke all on function public.link_clicks_prepare_insert() from public, anon, authenticated;

drop trigger if exists link_clicks_prepare_insert on public.link_clicks;
create trigger link_clicks_prepare_insert
before insert on public.link_clicks
for each row execute function public.link_clicks_prepare_insert();

-- 2) Remove anon/authenticated rights on the link_clicks identity sequence.
revoke all on sequence public.link_clicks_id_seq from anon, authenticated, public;

-- 3) New objects created by postgres in public are not auto-granted to anon/authenticated.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, public;

-- 4) Put pg_temp last in every function's pinned search_path.
alter function public.access_requests_prepare_insert() set search_path = public, pg_temp;
alter function public.approve_access_request(uuid, text[], text) set search_path = public, pg_temp;
alter function public.deny_access_request(uuid, text) set search_path = public, pg_temp;
alter function public.get_weekly_challenge(text, date) set search_path = public, pg_temp;
alter function public.is_active_member() set search_path = public, pg_temp;
alter function public.is_admin() set search_path = public, pg_temp;
alter function public.challenge_track_qualifications(text) set search_path = public, pg_temp;
alter function public.challenge_week_start(timestamptz) set search_path = public, pg_temp;
alter function public.hook_uscga_allowlist_before_user_created(jsonb) set search_path = public, pg_temp;
alter function public.members_normalize_email() set search_path = public, pg_temp;
alter function public.question_disputes_prepare_insert() set search_path = public, pg_temp;
alter function public.set_questions_updated_at() set search_path = public, pg_temp;
