-- USCGA member allowlist for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- The owner pastes this file; the app never uses a secret or service_role key.

create table if not exists public.members (
  email text primary key,
  member_id text,
  display_name text,
  qualifications text[] not null default '{}',
  role text not null default 'member',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.members add column if not exists member_id text;
alter table public.members add column if not exists display_name text;
alter table public.members add column if not exists qualifications text[] not null default '{}';
alter table public.members add column if not exists role text not null default 'member';
alter table public.members add column if not exists active boolean not null default true;
alter table public.members add column if not exists created_at timestamptz not null default now();

alter table public.members drop constraint if exists members_email_lowercase;
alter table public.members
  add constraint members_email_lowercase check (email = lower(email));

alter table public.members drop constraint if exists members_role_allowed;
alter table public.members
  add constraint members_role_allowed check (role in ('member', 'instructor', 'admin'));

create or replace function public.members_normalize_email()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

drop trigger if exists members_normalize_email on public.members;
create trigger members_normalize_email
before insert or update of email on public.members
for each row
execute function public.members_normalize_email();

alter table public.members enable row level security;

drop policy if exists members_select_own on public.members;
create policy members_select_own
on public.members
for select
to authenticated
using (email = lower(auth.jwt() ->> 'email'));

drop policy if exists members_auth_admin_read on public.members;
create policy members_auth_admin_read
on public.members
for select
to supabase_auth_admin
using (true);

revoke all on table public.members from public, anon, authenticated;
grant select on table public.members to authenticated;
grant select on table public.members to supabase_auth_admin;

grant usage on schema public to supabase_auth_admin;

-- Before User Created hook. Return {} to allow sign-up.
-- Return an error object to reject sign-up.
create or replace function public.hook_uscga_allowlist_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  signup_email text;
  allowed boolean;
begin
  signup_email := lower(trim(coalesce(event -> 'user' ->> 'email', '')));

  if signup_email = '' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Your account isn''t on the USCGA member allowlist. Contact your admin.'
      )
    );
  end if;

  select exists (
    select 1
    from public.members
    where email = signup_email
      and active = true
  ) into allowed;

  if allowed then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Your account isn''t on the USCGA member allowlist. Contact your admin.'
    )
  );
end;
$$;

revoke all on function public.hook_uscga_allowlist_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_uscga_allowlist_before_user_created(jsonb) to supabase_auth_admin;

revoke all on function public.members_normalize_email() from public, anon, authenticated;
