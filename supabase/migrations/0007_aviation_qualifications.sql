-- Aviation qualifications for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0003_access_requests.sql first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app.
--
-- members.qualifications and questions.qualifications have no qualification
-- check constraint, so this migration only updates access_requests and
-- approve_access_request.

alter table public.access_requests drop constraint if exists access_requests_qualifications_allowed;
alter table public.access_requests
  add constraint access_requests_qualifications_allowed check (
    requested_qualifications <@ array[
      'Crew',
      'Coxswain',
      'Aircrew',
      'Air Observer',
      'Copilot',
      'First Pilot',
      'Aircraft Commander',
      'Instructor Pilot',
      'Flight Examiner'
    ]::text[]
  );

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
  if not (clean_qualifications <@ array[
    'Crew',
    'Coxswain',
    'Aircrew',
    'Air Observer',
    'Copilot',
    'First Pilot',
    'Aircraft Commander',
    'Instructor Pilot',
    'Flight Examiner'
  ]::text[]) then
    raise exception 'Qualifications must be Crew, Coxswain, Aircrew, Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, or Flight Examiner.';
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

revoke all on function public.approve_access_request(uuid, text[], text) from public, anon;
grant execute on function public.approve_access_request(uuid, text[], text) to authenticated;
