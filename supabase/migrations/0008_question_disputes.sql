-- Question answer disputes for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001, 0002, 0003, 0004, 0005, 0006, and 0007 first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app. The owner reviews and runs it.

create table if not exists public.question_disputes (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text not null,
  attempt_id uuid,
  given_answer text,
  correct_answer_snapshot text not null,
  prompt_snapshot text not null,
  comment text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid,
  resolution text,
  resolution_note text
);

alter table public.question_disputes add column if not exists question_id text;
alter table public.question_disputes add column if not exists user_id uuid default auth.uid();
alter table public.question_disputes add column if not exists email text;
alter table public.question_disputes add column if not exists attempt_id uuid;
alter table public.question_disputes add column if not exists given_answer text;
alter table public.question_disputes add column if not exists correct_answer_snapshot text;
alter table public.question_disputes add column if not exists prompt_snapshot text;
alter table public.question_disputes add column if not exists comment text;
alter table public.question_disputes add column if not exists status text not null default 'open';
alter table public.question_disputes add column if not exists created_at timestamptz not null default now();
alter table public.question_disputes add column if not exists resolved_at timestamptz;
alter table public.question_disputes add column if not exists resolved_by uuid;
alter table public.question_disputes add column if not exists resolution text;
alter table public.question_disputes add column if not exists resolution_note text;

alter table public.question_disputes drop constraint if exists question_disputes_question_id_len;
alter table public.question_disputes
  add constraint question_disputes_question_id_len check (char_length(question_id) between 1 and 100);

alter table public.question_disputes drop constraint if exists question_disputes_email_len;
alter table public.question_disputes
  add constraint question_disputes_email_len check (char_length(email) between 3 and 320);

alter table public.question_disputes drop constraint if exists question_disputes_given_answer_len;
alter table public.question_disputes
  add constraint question_disputes_given_answer_len check (given_answer is null or char_length(given_answer) <= 4000);

alter table public.question_disputes drop constraint if exists question_disputes_correct_snapshot_len;
alter table public.question_disputes
  add constraint question_disputes_correct_snapshot_len check (char_length(correct_answer_snapshot) between 1 and 4000);

alter table public.question_disputes drop constraint if exists question_disputes_prompt_snapshot_len;
alter table public.question_disputes
  add constraint question_disputes_prompt_snapshot_len check (char_length(prompt_snapshot) between 1 and 4000);

alter table public.question_disputes drop constraint if exists question_disputes_comment_len;
alter table public.question_disputes
  add constraint question_disputes_comment_len check (comment is null or char_length(comment) <= 1000);

alter table public.question_disputes drop constraint if exists question_disputes_status_allowed;
alter table public.question_disputes
  add constraint question_disputes_status_allowed check (status in ('open', 'resolved'));

alter table public.question_disputes drop constraint if exists question_disputes_resolution_allowed;
alter table public.question_disputes
  add constraint question_disputes_resolution_allowed check (
    resolution is null or resolution in ('Question corrected', 'Answer stands')
  );

alter table public.question_disputes drop constraint if exists question_disputes_resolution_note_len;
alter table public.question_disputes
  add constraint question_disputes_resolution_note_len check (
    resolution_note is null or char_length(resolution_note) <= 1000
  );

create unique index if not exists question_disputes_one_open_per_user_question
  on public.question_disputes (user_id, question_id)
  where status = 'open';

create index if not exists question_disputes_status_created_idx
  on public.question_disputes (status, created_at desc);

create index if not exists question_disputes_question_status_idx
  on public.question_disputes (question_id, status);

create or replace function public.question_disputes_prepare_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  new.email := lower(auth.jwt() ->> 'email');
  new.status := 'open';
  new.created_at := now();
  new.resolved_at := null;
  new.resolved_by := null;
  new.resolution := null;
  new.resolution_note := null;
  new.comment := nullif(trim(new.comment), '');
  if new.email is null or new.email = '' then
    raise exception 'A verified Google email is required.';
  end if;
  return new;
end;
$$;

drop trigger if exists question_disputes_prepare_insert on public.question_disputes;
create trigger question_disputes_prepare_insert
before insert on public.question_disputes
for each row
execute function public.question_disputes_prepare_insert();

alter table public.question_disputes enable row level security;

drop policy if exists question_disputes_select_own on public.question_disputes;
create policy question_disputes_select_own
on public.question_disputes
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists question_disputes_select_admin on public.question_disputes;
create policy question_disputes_select_admin
on public.question_disputes
for select
to authenticated
using (public.is_admin());

drop policy if exists question_disputes_insert_own_active_member on public.question_disputes;
create policy question_disputes_insert_own_active_member
on public.question_disputes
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

drop policy if exists question_disputes_update_admin on public.question_disputes;
create policy question_disputes_update_admin
on public.question_disputes
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists question_disputes_delete_admin on public.question_disputes;
create policy question_disputes_delete_admin
on public.question_disputes
for delete
to authenticated
using (public.is_admin());

revoke all on table public.question_disputes from public, anon, authenticated;
grant select, insert, update, delete on table public.question_disputes to authenticated;

revoke all on function public.question_disputes_prepare_insert() from public, anon, authenticated;
