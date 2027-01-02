# Supabase setup — member allowlist, quiz attempts, and access requests

The owner runs the SQL and, if needed, updates Auth hooks in the dashboard. This repository does not use a secret key or `service_role` key, and it does not change Supabase settings by itself.

While the Google OAuth app is in **Testing** mode, only Google accounts listed as test users can sign in. Other Google accounts are refused by Google until the OAuth app is published. That limit is separate from the USCGA allowlist.

## Step 4 — member allowlist

After Step 7, the Before User Created hook no longer blocks new accounts. Quiz access is decided after sign-in: only an active `public.members` row can open quizzes or save attempts.

### 1. Run the allowlist migration

1. Open the Supabase test project.
2. Open **SQL Editor**.
3. Paste the contents of `supabase/migrations/0001_members_allowlist.sql`.
4. Click **Run**.
5. Confirm the result is success. The file is safe to run again.

This creates `public.members`, turns on Row Level Security, and creates `public.hook_uscga_allowlist_before_user_created`.

### 2. Add your own allowlist row

1. Open `supabase/seed.example.sql`.
2. Replace `your.email@example.com` with your own Google email. Use the same address Google returns at sign-in.
3. Paste the edited SQL into the **SQL Editor** and click **Run**.

The seed stores the email in lowercase. `role` can be `member`, `instructor`, or `admin`. The example uses `admin` for the owner.

### 3. Before User Created hook

If the hook is already enabled from Step 4, leave it in place until you run migration `0003`. After `0003`, the same function always allows sign-up, so the dashboard hook config does not break.

Joe may optionally disable the hook:

1. In the Supabase dashboard, open **Authentication**.
2. Open **Hooks**.
3. Find **Before User Created**.
4. Disable the hook, or leave it enabled after `0003`.

### 4. Add or deactivate members

Admins can approve access requests in the app after Step 7. Members can still be managed in the dashboard **Table Editor** or the SQL Editor.

Add a member:

```sql
insert into public.members (email, display_name, qualifications, role, active)
values ('member.email@example.com', 'Example Member', array['Crew'], 'member', true);
```

Deactivate a member without deleting the row:

```sql
update public.members
set active = false
where email = 'member.email@example.com';
```

Reactivate a member:

```sql
update public.members
set active = true
where email = 'member.email@example.com';
```

Use lowercase emails. The table also lowercases email on insert or update.

### What the app does after sign-in

1. The user signs in with Google.
2. The app reads that user's own `members` row. RLS allows a signed-in user to select the row whose email matches `lower(auth.jwt()->>'email')`. An admin can also select the full roster.
3. If there is no row, the app keeps the user signed in and shows the access-request screen. Quizzes and attempts stay hidden.
4. If a row exists and `active` is false, the app shows: **Your account isn't on the USCGA member allowlist. Contact your admin.** The request form is not shown.
5. If there is an active row, the app shows the display name or role and continues to the filters and quiz.

## Step 5 — saved quiz attempts

Run this after the Step 4 migration. The owner applies it in the SQL Editor.

### 5. Run the attempts migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0002_quiz_attempts.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This creates `public.quiz_attempts`, an index on `(user_id, completed_at desc)`, and Row Level Security.

Authenticated users can:

- insert a row only when `user_id = auth.uid()` and they have an active `public.members` row for their JWT email
- select only their own rows

Authenticated users cannot update or delete attempts. Anonymous users have no access.

### What the app saves

When a quiz finishes, the app inserts one attempt with:

- `filters`: qualification, difficulty, topic, and limit
- `question_count`, `correct_count`, `score_pct`
- `answers`: one object per question with `id`, `correct`, and `given`

Later question images can add optional keys to each answer object. The required `id` / `correct` / `given` fields stay the same.

If the save fails, the results screen still shows the score and review.

### Check that one user cannot see another user's attempts

In the SQL Editor, replace the two emails with real signed-in test users after each has saved at least one attempt:

```sql
-- Rows belonging to the first user
select id, email, score_pct, completed_at
from public.quiz_attempts
where email = 'first.user@example.com'
order by completed_at desc;

-- Rows belonging to the second user
select id, email, score_pct, completed_at
from public.quiz_attempts
where email = 'second.user@example.com'
order by completed_at desc;
```

Then sign in as the second user in the app. **My recent attempts** should list only that user's rows. The first user's attempts should not appear.

A dashboard or SQL Editor query as the project owner can see every row. That is expected. The app uses the signed-in user's session, so RLS still hides other users' rows.

## Step 7 — access requests

Run this after migrations `0001` and `0002`. The owner applies it in the SQL Editor.

### 6. Run the access-request migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0003_access_requests.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- replaces `public.hook_uscga_allowlist_before_user_created` so it always allows sign-up
- creates `public.access_requests`
- creates `public.is_admin()`
- lets a signed-in non-member insert and read only their own requests
- lets an admin read every request and the member roster
- adds `approve_access_request` and `deny_access_request` for admins

The request email is taken from the verified Google JWT (`auth.jwt()->>'email'`), not from a typed field.

### What the app does with requests

1. A signed-in user with no `members` row sees **Request access**.
2. After submit, the same user sees **Request pending since** and the date in ET.
3. An admin sees **Pending requests (N)** on the setup screen and can approve or deny.
4. Approval upserts an active `members` row. After reload, the requester can open quizzes.
5. Denial stores an optional review note. The requester can submit a new request.
6. An inactive member still sees the refusal message and is told to contact an admin.

## Step 8 — progress views

Run this after migrations `0001`, `0002`, and `0003`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 7. Run the progress migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0004_progress_views.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- adds an admin SELECT policy on `public.quiz_attempts` using `public.is_admin()`
- keeps the existing own-row SELECT and INSERT policies
- creates `public.progress_attempts`, a security-invoker view over `quiz_attempts`

A signed-in member can still read only their own attempts. An admin can read every attempt. New quiz saves also store `topic`, `difficulty`, and `qualifications` on each answer object. Older attempts without those keys still count in attempt totals.

## Step 11 — questions table

Run this after migrations `0001`, `0002`, `0003`, and `0004`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 8. Run the questions migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0005_questions.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- creates `public.questions`
- lets active members read active questions
- lets admins read every question and insert or update questions
- does not allow deletes; retire a question by setting `active` to false
- seeds the 16 sample questions and leaves an existing id unchanged

Until this migration is applied, the signed-in quiz shows an error instead of loading questions.

## Step 12 — CSV upload and export

No new migration is required. Admins already have insert and update rights on `public.questions`. CSV import uses those existing policies.

## Step 14 — external link clicks

Run this after migrations `0001` through `0005`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 9. Run the link-clicks migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0006_external_link_clicks.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- creates `public.link_clicks`
- lets an active member insert and read only their own click rows
- lets an admin read every click row
- does not allow updates or deletes

Until this migration is applied, the SAR Trainer link still opens, but click counts cannot be saved or shown from Supabase.

## Step 17 — aviation qualifications

Run this after migration `0003`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 10. Run the aviation qualifications migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0007_aviation_qualifications.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- replaces the `access_requests_qualifications_allowed` check so requested qualifications may be Crew, Coxswain, Aircrew, Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, or Flight Examiner
- replaces `approve_access_request` with the same signature, security settings, and grants, using those nine names
- does not change `public.members` or `public.questions`, which have no qualification check constraint

Until this migration is applied, access requests and approvals still accept only Crew, Coxswain, and Aircrew.

## Step 18 — answer disputes

Run this after migrations `0001` through `0007`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 11. Run the question disputes migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0008_question_disputes.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- creates `public.question_disputes`
- lets an active member insert and read only their own disputes
- lets an admin read every dispute, update disputes, and delete disputes
- allows only one open dispute per member per question

Until this migration is applied, **Dispute answer** cannot save a dispute.

## Step 25 — weekly challenges

Run this after migrations `0001` through `0008`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 12. Run the weekly challenges migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0009_weekly_challenges.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- adds `quiz_kind`, `challenge_week`, and `challenge_track` to `public.quiz_attempts`
- marks existing practice-past-misses rows as `practice-misses` and leaves other existing rows as `regular`
- creates `public.challenge_weeks`
- adds `public.get_weekly_challenge`, which creates or returns the shared 20-question set for a track and week

Until this migration is applied, the challenge cards cannot load a weekly set.

## Step 30 — All Auxiliary weekly challenge

Run this after migrations `0001` through `0010`. The owner applies it in the SQL Editor. Do not apply it from the app.

### 13. Run the All Auxiliary challenge migration

1. Open **SQL Editor**.
2. Paste the contents of `supabase/migrations/0011_general_challenge.sql`.
3. Click **Run**.
4. Confirm the result is success. The file is safe to run again.

This migration:

- widens the challenge track checks on `public.quiz_attempts` and `public.challenge_weeks` to `surface`, `aviation`, and `general`
- updates `public.challenge_track_qualifications` so `general` returns an empty array
- updates `public.get_weekly_challenge` so the All Auxiliary pool is active questions with no qualification tags

Until this migration is applied, the All Auxiliary card cannot load a weekly set.

## Production

The production Supabase URL is `https://vhslsoivucidldjlkfyz.supabase.co`. The GitHub Pages URL is `https://joeego1-dotcom.github.io/uscga-qa-trainer/`. `js/config.js` uses this production project on every host except localhost and `127.0.0.1`.

On the production project, run migrations `0001` through `0011`, then add real member rows. Never put a secret or `service_role` key in this repository.

Owner dashboard settings:

1. **Authentication → URL Configuration**: Site URL `https://joeego1-dotcom.github.io/uscga-qa-trainer/`.
2. Redirect URLs: `https://joeego1-dotcom.github.io/uscga-qa-trainer/**` and `http://localhost:8000/**`.
3. Enable the Google provider with the same Google OAuth client.
4. In Google Cloud, add authorized JavaScript origin `https://joeego1-dotcom.github.io` and redirect URI `https://vhslsoivucidldjlkfyz.supabase.co/auth/v1/callback`, then publish the app when ready.

The Before User Created hook is not needed in production. Since migration `0003`, that hook always allows sign-up.
