-- Saved quiz attempts for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001_members_allowlist.sql first.
-- The owner pastes this file; the app never uses a secret or service_role key.

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text,
  started_at timestamptz,
  completed_at timestamptz default now(),
  filters jsonb,
  question_count int,
  correct_count int,
  score_pct numeric,
  answers jsonb
);

alter table public.quiz_attempts add column if not exists email text;
alter table public.quiz_attempts add column if not exists started_at timestamptz;
alter table public.quiz_attempts add column if not exists completed_at timestamptz default now();
alter table public.quiz_attempts add column if not exists filters jsonb;
alter table public.quiz_attempts add column if not exists question_count int;
alter table public.quiz_attempts add column if not exists correct_count int;
alter table public.quiz_attempts add column if not exists score_pct numeric;
alter table public.quiz_attempts add column if not exists answers jsonb;

create index if not exists quiz_attempts_user_completed_idx
  on public.quiz_attempts (user_id, completed_at desc);

alter table public.quiz_attempts enable row level security;

drop policy if exists quiz_attempts_select_own on public.quiz_attempts;
create policy quiz_attempts_select_own
on public.quiz_attempts
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists quiz_attempts_insert_own_active_member on public.quiz_attempts;
create policy quiz_attempts_insert_own_active_member
on public.quiz_attempts
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.members
    where email = lower(auth.jwt() ->> 'email')
      and active = true
  )
);

revoke all on table public.quiz_attempts from public, anon, authenticated;
grant select, insert on table public.quiz_attempts to authenticated;
