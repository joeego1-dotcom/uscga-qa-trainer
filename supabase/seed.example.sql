-- Example allowlist row for the owner.
-- Replace the placeholder email with the Google account that should get in.
-- Do not invent real member data. Safe to re-run after the email is replaced.

insert into public.members (
  email,
  member_id,
  display_name,
  qualifications,
  role,
  active
)
values (
  'your.email@example.com',
  null,
  'Example Admin',
  array['Crew'],
  'admin',
  true
)
on conflict (email) do update
set
  display_name = excluded.display_name,
  qualifications = excluded.qualifications,
  role = excluded.role,
  active = excluded.active;
