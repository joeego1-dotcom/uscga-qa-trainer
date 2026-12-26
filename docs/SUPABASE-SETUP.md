# Supabase setup — member allowlist

Step 4 adds a USCGA member allowlist on the Supabase **test** project. The owner runs the SQL and turns on the Auth hook in the dashboard. This repository does not use a secret key or `service_role` key, and it does not change Supabase settings by itself.

The Before User Created hook blocks **new** account creation. An existing Google user, including the owner's current test account, can still sign in until the app checks `public.members`. After this step, the app also refuses a signed-in user who has no active allowlist row.

## 1. Run the migration

1. Open the Supabase test project.
2. Open **SQL Editor**.
3. Paste the contents of `supabase/migrations/0001_members_allowlist.sql`.
4. Click **Run**.
5. Confirm the result is success. The file is safe to run again.

This creates `public.members`, turns on Row Level Security, and creates `public.hook_uscga_allowlist_before_user_created`.

## 2. Add your own allowlist row

1. Open `supabase/seed.example.sql`.
2. Replace `your.email@example.com` with your own Google email. Use the same address Google returns at sign-in.
3. Paste the edited SQL into the **SQL Editor** and click **Run**.

The seed stores the email in lowercase. `role` can be `member`, `instructor`, or `admin`. The example uses `admin` for the owner.

## 3. Enable the Before User Created hook

1. In the Supabase dashboard, open **Authentication**.
2. Open **Hooks**.
3. Find **Before User Created**.
4. Enable the hook.
5. Choose the Postgres function `public.hook_uscga_allowlist_before_user_created`.
6. Save.

Until this hook is on, a new Google user can still create an Auth account. The app will still refuse that user after sign-in if there is no active `members` row.

## 4. Add or deactivate members

Admins manage rows in the dashboard **Table Editor** or the SQL Editor. The app cannot insert, update, or delete members.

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

## What the app does after sign-in

1. The user signs in with Google.
2. The app reads that user's own `members` row. RLS allows a signed-in user to select only the row whose email matches `lower(auth.jwt()->>'email')`.
3. If there is no row, or `active` is false, the app shows: **Your account isn't on the USCGA member allowlist. Contact your admin.** Then it signs the user out.
4. If there is an active row, the app shows the display name or role and continues to the filters and quiz.

## Production later

Repeat the same steps on a production Supabase project: run the migration, add real member rows, and enable the same hook. Keep using the publishable key in `js/config.js`. Never put a secret or `service_role` key in this repository.
