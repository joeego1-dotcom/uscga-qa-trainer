-- Access requests for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001_members_allowlist.sql first.
-- The owner pastes this file; the app never uses a secret or service_role key.

-- Step 7 uses a verified model: anyone may create a Google account, but only
-- an active allowlisted member can see quizzes or save attempts. The existing
-- Before User Created hook stays in place so the dashboard hook config does
-- not break. It now always allows sign-up. Joe may optionally disable the hook
-- in Authentication > Hooks.
create or replace function public.hook_uscga_allowlist_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
begin
  return '{}'::jsonb;
end;
$$;

revoke all on function public.hook_uscga_allowlist_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_uscga_allowlist_before_user_created(jsonb) to supabase_auth_admin;

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  member_id text,
  flotilla text,
  requested_qualifications text[] not null default '{}',
  note text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  review_note text
);

alter table public.access_requests add column if not exists email text;
alter table public.access_requests add column if not exists full_name text;
alter table public.access_requests add column if not exists member_id text;
alter table public.access_requests add column if not exists flotilla text;
alter table public.access_requests add column if not exists requested_qualifications text[] not null default '{}';
alter table public.access_requests add column if not exists note text;
alter table public.access_requests add column if not exists status text not null default 'pending';
alter table public.access_requests add column if not exists created_at timestamptz not null default now();
alter table public.access_requests add column if not exists reviewed_at timestamptz;
alter table public.access_requests add column if not exists reviewed_by uuid;
alter table public.access_requests add column if not exists review_note text;

alter table public.access_requests drop constraint if exists access_requests_full_name_len;
alter table public.access_requests
  add constraint access_requests_full_name_len check (char_length(full_name) between 1 and 100);

alter table public.access_requests drop constraint if exists access_requests_member_id_len;
alter table public.access_requests
  add constraint access_requests_member_id_len check (member_id is null or char_length(member_id) <= 20);

alter table public.access_requests drop constraint if exists access_requests_flotilla_len;
alter table public.access_requests
  add constraint access_requests_flotilla_len check (flotilla is null or char_length(flotilla) <= 50);

alter table public.access_requests drop constraint if exists access_requests_note_len;
alter table public.access_requests
  add constraint access_requests_note_len check (note is null or char_length(note) <= 500);

alter table public.access_requests drop constraint if exists access_requests_status_allowed;
alter table public.access_requests
  add constraint access_requests_status_allowed check (status in ('pending', 'approved', 'denied'));

alter table public.access_requests drop constraint if exists access_requests_qualifications_allowed;
alter table public.access_requests
  add constraint access_requests_qualifications_allowed check (
    requested_qualifications <@ array['Crew', 'Coxswain', 'Aircrew']::text[]
  );

create unique index if not exists access_requests_one_pending_per_user
  on public.access_requests (user_id)
  where status = 'pending';

create or replace function public.access_requests_prepare_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.user_id := auth.uid();
  new.email := lower(auth.jwt() ->> 'email');
  new.status := 'pending';
  new.reviewed_at := null;
  new.reviewed_by := null;
  new.review_note := null;
  if new.email is null or new.email = '' then
    raise exception 'A verified Google email is required.';
  end if;
  return new;
end;
$$;

drop trigger if exists access_requests_prepare_insert on public.access_requests;
create trigger access_requests_prepare_insert
before insert on public.access_requests
for each row
execute function public.access_requests_prepare_insert();

alter table public.access_requests enable row level security;

drop policy if exists access_requests_select_own on public.access_requests;
create policy access_requests_select_own
on public.access_requests
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists access_requests_select_admin on public.access_requests;
create policy access_requests_select_admin
on public.access_requests
for select
to authenticated
using (public.is_admin());

drop policy if exists access_requests_insert_own on public.access_requests;
create policy access_requests_insert_own
on public.access_requests
for insert
to authenticated
with check (
  user_id = auth.uid()
  and status = 'pending'
  and not exists (
    select 1
    from public.members
    where email = lower(auth.jwt() ->> 'email')
      and active = true
  )
);

revoke all on table public.access_requests from public, anon, authenticated;
grant select, insert on table public.access_requests to authenticated;

drop policy if exists members_select_admin on public.members;
create policy members_select_admin
on public.members
for select
to authenticated
using (public.is_admin());

create or replace function public.approve_access_request(
  request_id uuid,
  qualifications text[],
  role text default 'member'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.access_requests%rowtype;
  clean_role text;
  clean_qualifications text[];
begin
  if not public.is_admin() then
    raise exception 'Only an admin can approve access requests.';
  end if;

  select * into req
  from public.access_requests
  where id = request_id;

  if not found then
    raise exception 'Access request not found.';
  end if;

  if req.status <> 'pending' then
    raise exception 'Only a pending request can be approved.';
  end if;

  clean_role := coalesce(nullif(trim(role), ''), 'member');
  if clean_role not in ('member', 'instructor', 'admin') then
    raise exception 'Role must be member, instructor, or admin.';
  end if;

  clean_qualifications := coalesce(qualifications, req.requested_qualifications, '{}');
  if not (clean_qualifications <@ array['Crew', 'Coxswain', 'Aircrew']::text[]) then
    raise exception 'Qualifications must be Crew, Coxswain, or Aircrew.';
  end if;

  insert into public.members (email, member_id, display_name, qualifications, role, active)
  values (req.email, req.member_id, req.full_name, clean_qualifications, clean_role, true)
  on conflict (email) do update
  set
    member_id = excluded.member_id,
    display_name = excluded.display_name,
    qualifications = excluded.qualifications,
    role = excluded.role,
    active = true;

  update public.access_requests
  set
    status = 'approved',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    review_note = null
  where id = request_id;
end;
$$;

create or replace function public.deny_access_request(
  request_id uuid,
  review_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.access_requests%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can deny access requests.';
  end if;

  select * into req
  from public.access_requests
  where id = request_id;

  if not found then
    raise exception 'Access request not found.';
  end if;

  if req.status <> 'pending' then
    raise exception 'Only a pending request can be denied.';
  end if;

  update public.access_requests
  set
    status = 'denied',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    review_note = nullif(trim(deny_access_request.review_note), '')
  where id = request_id;
end;
$$;

revoke all on function public.approve_access_request(uuid, text[], text) from public, anon;
revoke all on function public.deny_access_request(uuid, text) from public, anon;
grant execute on function public.approve_access_request(uuid, text[], text) to authenticated;
grant execute on function public.deny_access_request(uuid, text) to authenticated;

revoke all on function public.access_requests_prepare_insert() from public, anon, authenticated;
