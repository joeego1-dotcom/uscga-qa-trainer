-- Progress views for the Q&A Trainer.
-- Safe to re-run in the Supabase SQL Editor.
-- Requires 0001, 0002, and 0003 first.
-- The owner pastes this file; the app never uses a secret or service_role key.
-- Do not apply this from the app. The owner reviews and runs it.

-- Admins can read every quiz attempt so the Member progress panel can
-- list other members. Existing own-row select and insert policies stay.
drop policy if exists quiz_attempts_select_admin on public.quiz_attempts;
create policy quiz_attempts_select_admin
on public.quiz_attempts
for select
to authenticated
using (public.is_admin());

-- security_invoker keeps the caller's RLS in force. A non-admin still
-- sees only their own attempts through this view.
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
  answers
from public.quiz_attempts;

revoke all on table public.progress_attempts from public, anon, authenticated;
grant select on table public.progress_attempts to authenticated;
