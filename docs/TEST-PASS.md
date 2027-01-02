# TEST PASS — Step 25 Weekly Surface and Aviation challenges

Run this checklist in a browser before merging or publishing. Record **TEST PASS** only if every item is checked.

The sample questions are example content, not official USCGA material.

Complete `docs/SUPABASE-SETUP.md` first: run migrations `0001`, `0002`, `0003`, `0004`, and `0005`, and add your own allowlist row with `role = 'admin'`. While the Google OAuth app is in Testing mode, only listed Google test users can sign in.

After migration `0005`, the quiz loads **16** active sample questions from Supabase. Filter option lists are built from those questions. With the current bank, the setup screen should show:

- Qualifications: All, Aircrew, Coxswain, Crew
- Difficulties: basic, intermediate, advanced
- Topics: All topics, plus the topic names present in the bank
- References: All references, plus the titles used by the bank

Leave **# of Questions** on **10 questions** unless a step says otherwise. Leave **Topic** on **All topics** unless a step says otherwise. Leave **Reference** on **All references** unless a step says otherwise. Leave every difficulty checked unless a step says otherwise.

Use Google accounts that are listed as test users on the Google OAuth app. The Google app is in Testing mode.

## Local run on Windows (PowerShell)

Opening `index.html` by double-clicking it may block `fetch`, so the question bank will not load. Serve the repo folder over HTTP instead.

1. Install Python 3 from [https://www.python.org/downloads/](https://www.python.org/downloads/) if `python` is not already available. During setup, enable **Add python.exe to PATH**.
2. Open PowerShell.
3. Change into the repo folder:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
```

4. Confirm you are in the right place:

```powershell
dir index.html, questions\sample.json, references\references.json, js\app.js, js\config.js, images, supabase\migrations\0001_members_allowlist.sql, supabase\migrations\0002_quiz_attempts.sql, supabase\migrations\0003_access_requests.sql, supabase\migrations\0004_progress_views.sql, supabase\migrations\0005_questions.sql, supabase\migrations\0006_external_link_clicks.sql, supabase\migrations\0007_aviation_qualifications.sql, supabase\migrations\0008_question_disputes.sql
```

5. Start a local web server:

```powershell
python -m http.server 8000
```

If PowerShell says `python` is not recognized, try:

```powershell
py -m http.server 8000
```

6. Leave that PowerShell window open. In a browser, go to:

[http://localhost:8000](http://localhost:8000)

7. When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Local run on macOS or Linux

```bash
cd /path/to/uscga-qa-trainer
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Browser checklist

### Sign-in gate

- [ ] The page title is **Q&A Trainer**.
- [ ] A yellow banner says the questions are example content, not official USCGA policy.
- [ ] Before sign-in, the page shows **Sign in with Google**.
- [ ] Before sign-in, the filter screen and quiz are hidden.
- [ ] The sign-in screen says anyone may sign in, but only active USCGA members can open quizzes.

### Allowlisted account

- [ ] **Sign in with Google** opens the Google account chooser or consent screen.
- [ ] Your allowlisted Google account can finish sign-in and returns to `http://localhost:8000`.
- [ ] After sign-in, the page shows the display name or role and a **Sign out** button.
- [ ] After sign-in, **Choose quiz filters** appears.
- [ ] Reloading the page keeps the allowlisted user signed in and still shows the filters.

### Deactivated account

Use the SQL Editor to set your own row to `active = false`, then test sign-in or reload.

- [ ] After deactivation, the next sign-in or reload shows **Your account isn't on the USCGA member allowlist. Contact your admin.**
- [ ] The deactivated account stays signed in, with a **Sign out** button.
- [ ] The request form, filters, and quiz stay hidden.
- [ ] Set the row back to `active = true` before continuing the rest of this checklist.

### New non-allowlisted Google test user

Use a second Google account that is a Google OAuth test user, but is **not** in `public.members`.

- [ ] That account can finish Google sign-in after migration `0003`.
- [ ] The quiz does not open for that account.
- [ ] The page stays signed in and shows **Request access**.
- [ ] The verified Google email is shown and cannot be edited.
- [ ] Submit a request with a full name and at least one qualification.
- [ ] The page then shows **Request pending since** and a date in ET.
- [ ] Reloading keeps the pending message. The filters and quiz stay hidden.

### Admin approval

Stay signed in as the admin owner in another browser or after signing out of the requester account.

- [ ] Open the **Admin** tab. The admin setup screen shows **Pending requests (N)** with the requester's details.
- [ ] Qualification checkboxes are prefilled from the request.
- [ ] Approve asks for confirmation, then refreshes the pending list.
- [ ] The requester reloads and can open **Choose quiz filters**.

### Admin denial

Use another non-member Google test user, or deny a later request.

- [ ] Deny asks for confirmation and can store an optional note.
- [ ] The requester sees the denial and the review note, and can submit a new request.
- [ ] The quiz stays hidden until a later approval.

### Request security checks

These checks use the requester's signed-in browser session, not the SQL Editor owner role. In the browser console, the app's Supabase client is not exposed as a global, so use the SQL checks below after simulating the requester JWT, or inspect **Network** while signed in as the requester.

SQL Editor owner queries can see every row. That is expected. To check RLS as a signed-in user, run the following in the SQL Editor only after setting request claims, or confirm in the app:

- [ ] The requester cannot see another user's access request in the app.
- [ ] The requester cannot approve their own request. Calling `approve_access_request` as that user fails.
- [ ] A non-admin cannot list the full `members` roster.

```sql
-- Owner view of requests, for comparison only
select id, email, status, created_at
from public.access_requests
order by created_at desc;
```

### Testing-mode refusal

- [ ] A Google account that is **not** listed as a Google OAuth test user is refused by Google while the app is in Testing mode.

### Sign-in errors

- [ ] If Google or Supabase returns an error, the page stays on the sign-in screen and shows a readable error message instead of a blank page.
- [ ] **Sign out** returns to the sign-in screen and hides the filters and quiz.
- [ ] After sign-out, reloading the page stays signed out.

### Setup screen after allowlisted sign-in

- [ ] The page loads `questions/sample.json` and shows **Choose quiz filters**.
- [ ] Qualification choices include **All**, **Aircrew**, **Coxswain**, and **Crew**.
- [ ] Difficulty choices include **basic**, **intermediate**, and **advanced**, and all three start checked.
- [ ] With the default filters, the page says **16 questions match these filters.**

### Exact filter counts

Use **Start quiz**, confirm the first page says **Question 1 of N**, then use the browser Back button or finish/abandon and return to filters as needed. After a finished quiz, **Return to filters** returns to the setup screen.

- [ ] All + all difficulties → **16** questions
- [ ] Crew + all difficulties → **9** questions
- [ ] Coxswain + all difficulties → **12** questions
- [ ] Aircrew + all difficulties → **8** questions
- [ ] All + basic only → **5** questions
- [ ] All + intermediate only → **6** questions
- [ ] All + advanced only → **5** questions
- [ ] Crew + basic only → **5** questions
- [ ] Aircrew + basic only → **2** questions
- [ ] Aircrew + advanced only → **3** questions
- [ ] Coxswain + advanced only → **5** questions
- [ ] All + all difficulties + topic **Personal flotation** → **1** question
- [ ] Coxswain + intermediate only + topic **Weather** → **1** question
- [ ] All + basic and intermediate (advanced unchecked) → **11** questions
- [ ] All + all difficulties + topic **Aids to navigation** → **4** questions

### Empty matches

- [ ] Crew + advanced only → **0 questions match these filters.** A friendly message appears, and **Start quiz** stays disabled.
- [ ] Crew + all difficulties + topic **Communications** → **0** matches, with the same friendly message.
- [ ] Uncheck every difficulty → **0** matches, and the message asks you to select at least one difficulty level.

### Quiz, score, and review

- [ ] Start **Aircrew + basic only**. The quiz has 2 questions, and each review item is tagged Aircrew and basic.
- [ ] The two formats in that short quiz can be answered (lookout multiple choice and boat-direction matching).
- [ ] **Finish and see score** shows a score such as `Score: 2 out of 2 (100%)` when both answers are correct.
- [ ] The results screen shows the score, then the save status, then **Review missed**, **Review all**, and **Return to filters**. No per-question review is shown yet.
- [ ] If both answers are correct, **Review missed** is disabled and reads **No missed questions**.
- [ ] **Review all** lists only those 2 questions, each with the user's answer, the correct answer, the explanation, and `Example reference`.
- [ ] A wrong answer is marked Incorrect, and **Review missed** shows only that question with the user's answer, the correct answer, explanation, and reference.
- [ ] Fill-in answers such as `Port` or `Mayday` count as correct, ignoring letter case.

### Question limit

- [ ] All + all difficulties + limit **5 questions** starts a quiz with **5** questions.
- [ ] Crew + all difficulties + limit **10 questions** starts a quiz with **9** questions, because only 9 Crew questions match.

### After the quiz

- [ ] **Return to filters** returns to the setup screen.
- [ ] **Sign out** from the setup screen returns to **Sign in with Google**.

### Saved attempts

- [ ] Finish a short quiz, such as **Aircrew + basic only**.
- [ ] The results screen still shows the score, then **Attempt saved.**, then the results buttons. The per-question review stays hidden until **Review missed** or **Review all**.
- [ ] The results screen shows **Attempt saved.**
- [ ] In the Supabase **Table Editor**, `public.quiz_attempts` has a new row for your user with the score, filters, and answers.
- [ ] **Return to filters** shows that attempt in **My recent attempts**, with the date in ET, the filters, and the score.
- [ ] Take a second quiz. **My recent attempts** lists the newest attempt first and keeps at most 10 rows.

### Second user cannot see the first user's attempts

Use two allowlisted Google test users. Each user finishes at least one quiz.

- [ ] Signed in as the second user, **My recent attempts** lists only that user's attempts.
- [ ] The first user's attempts do not appear for the second user.

SQL check, using the project owner's SQL Editor after both users have saved attempts. Replace the emails with the two test accounts:

```sql
select id, email, score_pct, completed_at
from public.quiz_attempts
where email = 'first.user@example.com'
order by completed_at desc;

select id, email, score_pct, completed_at
from public.quiz_attempts
where email = 'second.user@example.com'
order by completed_at desc;
```

The SQL Editor can see both users' rows because it runs as the project owner. The app uses each signed-in session, so the second user still cannot see the first user's rows.

### Question images

- [ ] Start **All + all difficulties + topic Aids to navigation**. The quiz has **4** questions.
- [ ] At least one question shows a buoy diagram above the choices.
- [ ] The image fits the quiz width on a desktop window and on a narrow phone-width window.
- [ ] Click or tap the image, or focus it and press Enter. An in-page lightbox opens. The page does not navigate away and no new tab opens.
- [ ] The lightbox shows a large image scaled to fit the viewport, plus the caption or alt text.
- [ ] A clearly visible Close (X) button is present. Clicking Close, pressing Esc, or clicking the dark backdrop closes the lightbox.
- [ ] After the lightbox closes, focus returns to the image that opened it, and any quiz answers already chosen are still selected.
- [ ] Finish the quiz, open **Review all**, and confirm the same lightbox open/close checks work from the results review image.
- [ ] On a narrow phone-width window, the lightbox and Close button remain usable.
- [ ] After **Review all**, the review shows the same image with the question.
- [ ] Temporarily rename `images/red-nun-buoy.svg`, reload, and open the red-nun image question. The quiz still works and shows the alt text plus a missing-image note.
- [ ] Restore the file name `images/red-nun-buoy.svg` after that check.
- [ ] Saved attempts still save, and **My recent attempts** still lists the finished quiz.

### Existing checks still pass

- [ ] The deactivated-account refusal still works, and a non-member still cannot open quizzes.
- [ ] The filter counts, empty-match messages, quiz review, question limits, saved attempts, and image lightbox checks above still pass.

## Step 8 — progress views

Stay on this branch for the Step 8 checks. GitHub Pages stays off.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/progress-views-8ee1
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Apply `supabase/migrations/0004_progress_views.sql` in the Supabase SQL Editor before these checks. The file is safe to run again.

### Member sees own progress

Sign in with your admin Google account.

- [ ] After sign-in, the setup screen shows **My progress**.
- [ ] Finish a short quiz, such as **Aircrew + basic only**, then use **Return to filters**.
- [ ] **My progress** shows attempt count, last attempt date in ET, best score, and latest score.
- [ ] **My progress** shows accuracy by topic, by qualification, and by difficulty.
- [ ] The weakest topic is highlighted.
- [ ] Older attempts saved before Step 8 still count in the attempt totals. If an older attempt has no per-question topic detail, the page says those attempts count toward totals only.

### Admin sees all members

Stay signed in as the admin.

- [ ] The setup screen shows **Member progress**.
- [ ] The list includes each member's display name or email, qualifications, attempt count, average %, and last attempt.
- [ ] **Show topic breakdown** expands one member and shows that member's by-topic accuracy.
- [ ] A non-admin member does not see **Member progress**.

### Second account cannot see others' data

Use `auxair.d07@gmail.com`. That account must already be an active member.

- [ ] Sign out, then sign in as `auxair.d07@gmail.com`.
- [ ] **My progress** shows only that account's attempts.
- [ ] **Member progress** is hidden.
- [ ] The other member's attempts and topic breakdown do not appear.

Optional SQL check as the project owner, for comparison only:

```sql
select email, count(*) as attempts, round(avg(score_pct), 1) as average_pct, max(completed_at) as last_attempt
from public.quiz_attempts
group by email
order by email;
```

The SQL Editor can see every row because it runs as the project owner. The app uses each signed-in session, so `auxair.d07@gmail.com` still cannot read another member's attempts.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 9 — compact layout (tabs)

Stay on this branch for the Step 9 checks. GitHub Pages stays off. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/compact-layout-tabs-8ee1
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Tabs appear

Sign in with your admin Google account.

- [ ] The signed-in setup screen shows tabs **Quiz**, **My progress**, and **Admin**.
- [ ] The default tab is **Quiz**.
- [ ] **Quiz** shows the compact filter row and **Start quiz**.
- [ ] **My progress** shows **My progress** and **My recent attempts**.
- [ ] **Admin** shows **Pending requests** and **Member progress**.
- [ ] If there is at least one pending request, the Admin tab reads **Admin (N)**.
- [ ] Arrow keys move between the tabs.

### Admin tab only for admin

Use `auxair.d07@gmail.com`. That account must already be an active non-admin member.

- [ ] Sign out, then sign in as `auxair.d07@gmail.com`.
- [ ] The setup screen shows **Quiz** and **My progress**.
- [ ] The **Admin** tab is hidden.
- [ ] The request-access and inactive-member screens still have no tabs.

### Tab remembered after reload

- [ ] Open **My progress**, then reload with **Ctrl+F5**.
- [ ] The page returns to **My progress**.
- [ ] Finish a short quiz and use **Return to filters**. The page lands on the **Quiz** tab, and **My progress** is refreshed.

### Compact filter row

- [ ] Qualification, topic, difficulty, and **# of Questions** sit on one compact row with **Start quiz**.
- [ ] On a typical laptop screen, the Quiz tab fits without scrolling.
- [ ] On a narrow phone-width window, the filter row wraps and remains usable.
- [ ] Changing a filter still updates the match count.
- [ ] An empty match still shows the friendly message and keeps **Start quiz** disabled.
- [ ] The Difficulty trigger matches the other filter fields: same border, radius, height, padding, font, background, chevron, and focus ring.
- [ ] The question-count filter label is **# of Questions**.
- [ ] Open the Difficulty panel, then click Qualification, Topic, # of Questions, **Start quiz**, or a blank area. The Difficulty panel closes. Toggling a checkbox inside the panel leaves it open. Esc closes the panel and returns focus to the Difficulty control.

### Show more

- [ ] Finish enough quizzes to save more than 3 attempts.
- [ ] **My recent attempts** shows the last 3 attempts.
- [ ] **Show more** reveals up to 10 attempts.

### Earlier checks still pass

- [ ] Quiz start, score, and review still work.
- [ ] Question images and the in-page lightbox still work.
- [ ] Finished quizzes still save, and progress still updates.
- [ ] Access-request, pending, approval, and denial checks from Step 7 still pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 10 — reference filter

Stay on this branch for the Step 10 checks. GitHub Pages stays off. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/reference-filter-8ee1
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Count the sample questions by reference:

```powershell
(Get-Content .\questions\sample.json -Raw | ConvertFrom-Json).questions | Group-Object referenceId | Select Name,Count
```

The current sample bank should show:

- `example-boat-crew`: **8**
- `example-nav-rules`: **6**
- `example-aircrew`: **2**

### Reference dropdown

Sign in with an allowlisted Google account.

- [ ] The compact filter row includes a **Reference** dropdown that matches the other filter fields.
- [ ] Qualification, Topic, Reference, Difficulty, **# of Questions**, and **Start quiz** have even gaps. No field overlaps another, and no chevron is clipped.
- [ ] The Difficulty trigger and its open checkbox options use the same font as the Topic select.
- [ ] The question-count filter label is **# of Questions**.
- [ ] The default choice is **All references**.
- [ ] The dropdown lists **Example: Aircrew Guide**, **Example: Boat Crew Handbook**, and **Example: Navigation Rules**.
- [ ] With **All references**, the page still says **16 questions match these filters.**
- [ ] **Example: Boat Crew Handbook** shows **8 questions match these filters.**
- [ ] **Example: Navigation Rules** shows **6 questions match these filters.**
- [ ] **Example: Aircrew Guide** shows **2 questions match these filters.**
- [ ] **Example: Aircrew Guide** plus qualification **Crew** shows **0 questions match these filters.** The friendly empty-match message appears, and **Start quiz** stays disabled.
- [ ] On a typical laptop screen, the Quiz tab still fits without scrolling.
- [ ] On a narrow phone-width window, the filter row wraps and remains usable.

### Review screen

- [ ] Start a quiz with **Example: Navigation Rules**.
- [ ] Finish the quiz and open **Review all**. Each review item shows **Example: Navigation Rules** and the question's `referenceDetail`.
- [ ] The Navigation Rules title is a link.

### Earlier checks still pass

- [ ] Quiz start, score, review, images, lightbox, saved attempts, progress, tabs, access requests, and the Difficulty panel close behavior still pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 11 — questions in Supabase

Stay on this branch for the Step 11 checks. GitHub Pages stays off. Apply migration `0005` yourself before this test. The app does not apply it.

In the Supabase SQL Editor, paste `supabase/migrations/0005_questions.sql` and click **Run**.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch
git checkout cursor/question-import-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Quiz bank

Sign in with an allowlisted Google account.

- [ ] With **All references**, the page says **16 questions match these filters.**
- [ ] Qualification, Topic, Reference, Difficulty, and **# of Questions** still filter the bank.
- [ ] Start a short quiz, finish it, and confirm the attempt still saves.
- [ ] Open **Review all**. The review still shows the explanation, reference, and any question image.

### Admin Questions

Sign in with an admin account.

- [ ] **Admin** shows **Questions**. A non-admin member does not see the Admin tab.
- [ ] The Questions list can be searched and filtered by topic, type, difficulty, and active or retired.
- [ ] Add one question of each type: multiple choice, true/false, fill-in, and matching. Preview each one before saving.
- [ ] Saving a blank required field, a duplicate id, or a correct answer that is not in the choices shows an error and does not save.
- [ ] Edit a question, reload the page, and confirm the quiz uses the change.
- [ ] Retire a question. After reload, it is gone from the quiz and the match count drops by 1.
- [ ] Restore that question. After reload, it is back in the quiz.

### Earlier checks still pass

- [ ] Reference filter, compact tabs, quiz start, score, review, images, lightbox, saved attempts, progress, access requests, and the Difficulty panel close behavior still pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 12 — CSV upload and JSON export

Stay on this branch for the Step 12 checks. GitHub Pages stays off. No new migration is required. Apply migration `0005` first if it is not already applied.

The test CSV comes from the **Download CSV template** button on **Admin → Questions**. You do not need a separate sample file.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/csv-upload-export-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Admin CSV tools

Sign in with an admin account. Open **Admin**, then **Questions**.

- [ ] **Download CSV template**, **Upload CSV**, **Export JSON**, and **Export CSV** are visible.
- [ ] **How to fill this in** explains Google Sheets **File > Import** or Excel, one row per question, and **File > Download > CSV**.
- [ ] **Download CSV template** saves `questions-template.csv`. The file has the header row and example rows for multiple choice, true/false, fill-in, matching, and an image question.
- [ ] Upload that template CSV. The preview marks the example rows **New**. **Import 5 questions** is enabled.
- [ ] Click **Import 5 questions**. The Questions list shows the new example ids, and the Quiz tab match count rises.
- [ ] Upload the same template again with **Update existing questions with the same id** left off. The preview marks those ids **Skip**, and **Import 0 questions** stays disabled.
- [ ] Turn **Update existing questions with the same id** on. The same ids show **Update**, and import succeeds.
- [ ] Make a copy of the template, break a few rows, and upload it: leave a required field blank, use an unknown type, set a multiple-choice correct answer that is not in the choices, use a bad difficulty, use an unknown `referenceId`, and repeat an id. Each problem shows **Error** with the spreadsheet row number and a plain-English reason. Import stays blocked.
- [ ] **Export JSON** downloads `uscga-questions-YYYY-MM-DD.json`. The file includes retired questions and an `active` flag on each question.
- [ ] **Export CSV** downloads a CSV in the template format. Upload that CSV with update turned on. The preview shows **Update** rows and no errors, and import succeeds.
- [ ] A signed-in non-admin member does not see the Admin tab or the CSV tools.

### Quiz still works

- [ ] After the CSV import, start a short quiz, finish it, and confirm the score, review, and saved attempt still work.

### Earlier checks still pass

- [ ] Questions editor, retire/restore, reference filter, compact tabs, images, lightbox, progress, and access requests still pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 13 — production config

Stay on this branch for the Step 13 checks. Do not turn GitHub Pages on from this checklist. The owner enables Pages himself after TEST PASS. No new migration is required for the config change. The production Supabase project still needs migrations `0001` through `0005` before a live Pages sign-in can load questions.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/prod-config-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Local TEST project

- [ ] The header shows a small **TEST** badge.
- [ ] The footer **Privacy** link opens `privacy.html`.
- [ ] Sign in with an allowlisted Google account still works on localhost.
- [ ] After sign-in, the quiz still loads questions.

### Production host and Pages subpath

These checks can wait until the owner enables Pages. After Pages is on:

- [ ] `https://joeego1-dotcom.github.io/uscga-qa-trainer/` loads CSS, JavaScript, and the sign-in screen. The **TEST** badge is not shown.
- [ ] Sign in with Google returns to `https://joeego1-dotcom.github.io/uscga-qa-trainer/`.
- [ ] After sign-in, the quiz loads questions from the production project.

### Earlier checks still pass

- [ ] CSV upload, questions editor, quiz, progress, and access requests still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 14 — SAR Trainer link and click tracking

Stay on this branch for the Step 14 checks. Do not merge until TEST PASS. Apply migration `0006` yourself before the live sign-in checks. The app does not apply it.

In the Supabase SQL Editor, paste `supabase/migrations/0006_external_link_clicks.sql` and click **Run**.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/sar-trainer-link-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### SAR Trainer button

Sign in with an allowlisted Google account.

- [ ] The Quiz tab shows a compact **SAR Trainer ↗** button near the filter row.
- [ ] The button opens `https://nationaluscgsar.netlify.app/` in a new tab.
- [ ] A signed-in non-member does not see the Quiz tab or the SAR Trainer button.
- [ ] Before sign-in, the SAR Trainer button is not shown.

### My progress and admin

- [ ] After opening SAR Trainer, **My progress** shows **SAR Trainer opened: N times, last on** a date.
- [ ] Opening the link again raises the count by 1.
- [ ] An admin sees **External trainer use** on **Admin → Member progress**, with member name or email, open count, and last opened for SAR Trainer.
- [ ] A non-admin member does not see the Admin tab or that table.

### Earlier checks still pass

- [ ] Quiz start, score, review, progress, CSV upload, privacy link, and the TEST badge still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 15 — practice past misses

Stay on this branch for the Step 15 checks. Do not merge until TEST PASS. No new migration is required. Past misses are computed from the per-question results already stored on saved attempts.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/review-missed-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an allowlisted Google account.

- [ ] With no past misses, the Quiz tab shows a disabled **No past misses** button next to **Start quiz**.
- [ ] Directly under the filter row, a muted line says **Questions you've missed in any quiz. Each one drops off after you answer it right twice in a row.**
- [ ] Signed out, or signed in as a non-member, that helper line is hidden.
- [ ] Finish a quiz and miss at least one question.
- [ ] Back on the Quiz tab, the button reads **Practice past misses (N)** with N matching the past misses.
- [ ] **My progress** shows **Past misses to practice: N**.
- [ ] **Practice past misses (N)** starts a quiz of only those active past misses. Current quiz filters are not applied.
- [ ] After a normal quiz or a practice quiz, the results screen shows the score, then the save status, then **Review missed**, **Review all**, and **Return to filters**. No per-question review is shown yet.
- [ ] **Review missed** shows only the questions answered wrong in this attempt, each with the user's answer, the correct answer, explanation, reference, and image when the question has one.
- [ ] **Review all** shows every question from this attempt the same way. The active review button is marked, and clicking it again hides the list.
- [ ] If this attempt had no misses, **Review missed** is disabled and reads **No missed questions**.
- [ ] On a narrow window, the results button row wraps and stays inside the card.
- [ ] **Return to filters** is in that button row. There is no second return button at the bottom of the page.
- [ ] The practice attempt is saved. A question leaves the past-misses pool after it is answered right twice in a row since the last miss.
- [ ] A retired question does not appear in the practice quiz.
- [ ] The Quiz tab **Practice past misses (N)** button beside **Start quiz** still starts a practice quiz of the past-misses pool.

### Earlier checks still pass

- [ ] SAR Trainer, quiz filters, progress, CSV upload, privacy link, and the TEST badge still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 16 — admin insights

Stay on the Step 16 branch so you can test Step 15 and Step 16 together. Do not merge until TEST PASS. No new migration is required. Insights are built from saved attempts, questions, members, and SAR Trainer opens that admins can already read.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/admin-insights-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an admin account. Open **Admin**, then **Insights**.

- [ ] **Insights** shows **Most-missed questions** and **Inactive members**.
- [ ] Most-missed lists prompt, topic, difficulty, times answered, and % wrong. Only questions with at least 3 answers appear. The default order is highest % wrong.
- [ ] Under the most-missed table, the note says **Counts regular quizzes only; practice-past-misses quizzes are excluded.**
- [ ] A practice-past-misses quiz does not change most-missed times answered or % wrong.
- [ ] Clicking a column heading sorts that column.
- [ ] Topic and Qualification filters narrow the table.
- [ ] **Edit** opens the existing question editor.
- [ ] Inactive members lists active members with no quiz in the last 30 days, with name, email, last quiz date, and last SAR Trainer open.
- [ ] A practice-past-misses quiz still updates that member's last quiz date.
- [ ] Changing the days threshold updates the inactive list.
- [ ] A non-admin member does not see Admin or Insights.

### Step 15 checks still pass

- [ ] **Practice past misses (N)** and **My progress** **Past misses to practice: N** still work on this branch.
- [ ] After a quiz, the results screen shows the score, save status, then **Review missed**, **Review all**, and **Return to filters**, with no per-question review until one of the review buttons is used.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 17 — aviation qualifications

Stay on this branch for the Step 17 checks. Do not merge until TEST PASS. Apply migration `0007` yourself before the live access-request checks. The app does not apply it.

In the Supabase SQL Editor, paste `supabase/migrations/0007_aviation_qualifications.sql` and click **Run**.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/aviation-qualifications-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

The qualification names, in order, are **Crew**, **Coxswain**, **Aircrew**, **Air Observer**, **Copilot**, **First Pilot**, **Aircraft Commander**, **Instructor Pilot**, and **Flight Examiner**.

### Access request and approval

Use a signed-in non-member Google test user.

- [ ] **Request access** shows those nine qualification checkboxes, in that order.
- [ ] The checkbox group wraps and stays inside the card on a narrow phone-width window and on a desktop window.
- [ ] A request can include **Instructor Pilot** and **Flight Examiner**.
- [ ] An admin pending request shows the same nine checkboxes, in that order, under **Qualifications to grant**.
- [ ] Approving that request stores the aviation qualifications on the new member row.

### Admin questions, CSV, and Insights

Sign in with an admin account.

- [ ] **Admin → Questions** editor shows the same nine qualification checkboxes, in that order.
- [ ] A CSV row with `Instructor Pilot|Flight Examiner` imports without an unknown-qualification error.
- [ ] A CSV row with an unknown qualification is still blocked.
- [ ] **Admin → Insights** Qualification filter lists **All** plus those nine names, in that order.

### Quiz filter

- [ ] The Quiz tab Qualification filter still lists **All** plus the qualifications present in the loaded question bank. The current sample bank still shows **All**, **Aircrew**, **Coxswain**, and **Crew**.
- [ ] Existing Crew, Coxswain, and Aircrew quiz counts still match the Step 2 checklist.

### Earlier checks still pass

- [ ] Access requests, questions editor, CSV upload, Insights, quiz filters, and the TEST badge still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 18 — answer disputes

Stay on this branch for the Step 18 checks. Do not merge until TEST PASS. Apply migration `0008` yourself before the live dispute checks. The app does not apply it.

In the Supabase SQL Editor, paste `supabase/migrations/0008_question_disputes.sql` and click **Run**.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/answer-disputes-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Member dispute

Sign in with an allowlisted Google account.

- [ ] Finish a quiz, then open **Review missed** or **Review all**. Each question card shows **Dispute answer**.
- [ ] The same button appears on the review list after a **Practice past misses** quiz.
- [ ] **Dispute answer** opens an inline form with an optional comment, **Submit**, and **Cancel**.
- [ ] **Cancel** closes the form and leaves **Dispute answer** available.
- [ ] **Submit** saves the dispute. The button becomes **Disputed ✓** and is disabled.
- [ ] Opening the review again still shows **Disputed ✓** for that question.
- [ ] A second open dispute on the same question is not created.
- [ ] The dispute form stays inside the card on a narrow phone-width window and on a desktop window.

### Admin disputes

Sign in with an admin account. Open **Admin**, then **Disputes**.

- [ ] **Disputes** is after **Insights**. The tab label includes the open-dispute count when any are open.
- [ ] Open disputes are grouped by question, with the prompt, current correct answer, dispute count, member email, their answer, comment, and date.
- [ ] **Edit question** opens the existing question editor. After save or cancel, the page returns to **Disputes**.
- [ ] **Resolve** accepts **Question corrected** or **Answer stands** and an optional note, then marks every open dispute on that question resolved.
- [ ] **Show resolved disputes** lists resolved disputes too.
- [ ] A dispute whose question was later deleted still shows the saved prompt and says the question is no longer in the bank.
- [ ] A non-admin member does not see Admin or Disputes.

### Earlier checks still pass

- [ ] Aviation qualifications, Insights, practice past misses, results review, quiz filters, and the TEST badge still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 19 — scale to 2,500 questions

Stay on this branch for the Step 19 checks. Do not merge until TEST PASS. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/scale-questions-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

### Questions list

Sign in with an admin account. Open **Admin**, then **Questions**.

- [ ] With search empty and every filter on **All**, the heading is **N questions in the database**, where N is the total number of loaded questions, with a thousands comma when N is 1,000 or more. One question reads **1 question in the database**.
- [ ] With search empty and every filter on **All**, the list is empty and the page says **Showing 0 of N questions. Use filters to narrow results.** N uses a thousands comma when N is 1,000 or more.
- [ ] The Search field is on its own row above the dropdowns and spans the filter area. The placeholder is **Words, "exact phrase", question id, or image name**.
- [ ] The **How search works** button sits next to the Search label. Hover or focus shows the help text. Click or tap toggles it. Escape or a click outside closes it. The help text is: **Type one or more words. A question matches only if it contains every word, in any order. Put an exact phrase in double quotes, e.g. towing "alongside tow". Searches the question id, question text, answer choices, correct answer, explanation, topic, reference, and image file name, alt text, and caption. Capital letters are ignored. Type at least 2 characters.**
- [ ] A Qualification filter lists **All** plus the nine qualification names.
- [ ] Typing one non-space search character, not counting quotes, does not show the list. Typing two or more such characters, or changing any filter away from **All**, shows the first 50 matches.
- [ ] After the list is narrowed, the heading is **X of N questions in the database match your filters**, with thousands commas. One match uses **matches**. A bank of one question uses **question**.
- [ ] Search ignores capital letters. Every word must appear, in any order. A phrase in double quotes must appear as that exact phrase. An unclosed quote treats the rest of the input as a phrase.
- [ ] Search can find a question by id, prompt, choice text or value, matching column item, correct answer text, explanation, topic, reference id or detail, image file name, alt text, or caption.
- [ ] The count reads **Showing 50 of X matching questions.** when more than 50 match.
- [ ] **Show 50 more matching questions** adds the next 50 and updates the count.
- [ ] When every match is shown, the count reads **Showing X of X matching questions.** and the button is hidden.
- [ ] Changing a filter starts again at the first 50 matches.
- [ ] **Add question** and the question editor stay on **Questions**.
- [ ] **Edit** from **Insights** or **Disputes** still opens that question in the editor even when the Questions list is empty.

### Import/Export

- [ ] **Import/Export** is after **Questions**.
- [ ] CSV upload, JSON export, CSV export, the template download, help text, and import results are on **Import/Export**, not on **Questions**.
- [ ] After an import finishes, **Questions** shows the new total.

### Earlier checks still pass

- [ ] Answer disputes, aviation qualifications, Insights, quiz filters, and the TEST badge still pass on localhost.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 20 — missed-question hold

Stay on this branch for the Step 20 checks. Do not merge until TEST PASS. No new migration is required. The hold is computed from the per-question results already stored on saved attempts.

The TEST bank has only 16 questions. Use short quizzes. After you miss a question, that question stays out of regular quizzes until you finish at least 2 later regular quizzes whose answered questions add up to at least 20. Two regular quizzes of 10 do that. Two regular quizzes of 5 do not. **Practice past misses** quizzes do not count toward that release.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/miss-hold-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an allowlisted Google account. Leave the filters on **All** unless a step says otherwise.

- [ ] With no recent misses, **My progress** shows **Recently missed questions on hold: 0** and the help line **A missed question returns to regular quizzes after you finish 2 more regular quizzes totaling at least 20 questions. Practice past misses quizzes don't count.**
- [ ] Set **# of Questions** to **5 questions**. Start a quiz and miss one question. Note that question.
- [ ] Finish 2 more quizzes of 5 questions each. Those 2 quizzes contain 10 answers, so the missed question is still on hold.
- [ ] **My progress** shows **Recently missed questions on hold: N** with N at least 1.
- [ ] Set **# of Questions** to **All matching**. The quiz view says the recently missed questions are on hold and gives the shorter quiz length. **Start quiz** builds that shorter quiz, and the same note appears on the quiz screen.
- [ ] **Practice past misses (N)** still includes the held question.
- [ ] Finish one more quiz of 10 questions. The later quizzes now total at least 2 quizzes and 20 answers, so the question returns to regular quizzes unless it was missed again.
- [ ] Miss that question again. It goes back on hold, even if earlier quizzes had already released it.
- [ ] A **Practice past misses** quiz does not count toward the 2 later quizzes or the 20 answers. Two practice quizzes of 10 leave the missed question on hold. Two later regular quizzes totaling 20 answers then release it.
- [ ] If every matching question is on hold, the Quiz tab shows the usual empty message and the hold note, and **Start quiz** stays disabled.
- [ ] Admin Insights is unchanged.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 21 — quiz by reference and section

Stay on this branch for the Step 21 checks. Do not merge until TEST PASS. No new migration is required. The TEST bank still has 16 sample questions, and those questions use the three **Example** references. After the real seed bank is imported, the Reference list will show the real documents and their question counts.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/reference-section-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an allowlisted Google account. Leave the other filters on **All** unless a step says otherwise.

- [ ] The Quiz tab **Reference** control is a checkbox dropdown like **Difficulty**, and it opens in the same direction.
- [ ] With no reference checked, the summary reads **All references** and the page says **16 questions match these filters.**
- [ ] Opening **Reference** shows an **Example** heading on its own line, with **Example: Aircrew Guide (2)**, **Example: Boat Crew Handbook (8)**, and **Example: Navigation Rules (6)** under it. Those references are not listed under **Other**.
- [ ] Checking one reference shows that title in the summary and updates the match count. Checking a second reference changes the summary to **2 references** and includes questions from either reference.
- [ ] **Section** sits after **Reference**. The placeholder is **e.g., Chapter 3, 4.B**. The longer guidance stays in the info popover.
- [ ] At about 1024px wide, the Quiz filter labels share one baseline, and the selects, Reference control, and Section box share the same height and top edge. The Section info button does not make that label taller than the others.
- [ ] The Section info button shows: **Narrows the quiz to questions whose citation contains every word you type, in any order. Use quotes for an exact phrase, e.g. "Chapter 3". Works best with one reference selected.**
- [ ] Typing in **Section** updates the match count immediately. **Chapter 1** matches citations that contain both words, in any order. **"Chapter 1"** matches that exact phrase. Capital letters are ignored.
- [ ] An empty **Section** box does not change the match count.
- [ ] A finished quiz saves the selected references and section text. Older attempts that stored one reference still show in recent attempts.
- [ ] **Admin → Questions → Add question** lists the new references grouped as Auxiliary, Coast Guard, FAA, NMC, Other, and Example.
- [ ] **Admin → Questions** has the same grouped **Reference** multi-select and **Section** box. The counts include retired questions.
- [ ] Checking an Admin reference, or typing 2 or more characters in Admin **Section**, narrows the list and changes the heading to **X of N questions in the database match your filters**.
- [ ] The filter row wraps and stays usable from 360px to 1400px.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 22 — shuffle answers and question order

Stay on this branch for the Step 22 checks. Do not merge until TEST PASS. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/shuffle-answers-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an allowlisted Google account.

- [ ] The Quiz tab hint reads **Questions are picked at random from those that match your filters.**
- [ ] Start an **All matching** quiz twice. The question order is not always the bank order.
- [ ] On a multiple-choice question, the answer order can change between quizzes. Choosing the correct answer text still scores that question correct.
- [ ] A true/false question still shows **True** and **False** in that order.
- [ ] On a matching question, the right-hand choices can change order between quizzes. Matching by meaning still scores the question correct.
- [ ] **Practice past misses** also shuffles question order and answer order.
- [ ] **Review all** shows the same answer text the quiz accepted, not a letter position.
- [ ] `node tests/choice-order.test.js` passes. It checks that **All of the above**, **Both A and C**, and **A, B, and C** stay at the end.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 23 — footer text and Back to top button

Stay on this branch for the Step 23 checks. Do not merge until TEST PASS. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/footer-back-to-top-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

- [ ] The `index.html` footer reads **USCG Auxiliary Q&A Training Aid by Joe Ego. Quiz questions load from the database after sign-in. Privacy**. **Privacy** still opens `privacy.html`.
- [ ] `privacy.html` uses that same footer text. **Back to the Q&A Training Aid** near the top of the page returns to `index.html`.
- [ ] On a short page that does not scroll, **Back to top** stays hidden.
- [ ] Sign in with an allowlisted Google account. Start an **All matching** quiz, scroll down past about 300px, and confirm **Back to top** appears at the bottom right.
- [ ] Click **Back to top**. The page smooth-scrolls to the top and the button hides again.
- [ ] Tab to **Back to top** and press Enter or Space. The page returns to the top. The button has the accessible name **Back to top**.
- [ ] Scroll a long quiz to the bottom. **Next**, **Finish and see score**, and the footer stay fully visible above the button.
- [ ] Finish a quiz, open **Review all**, and scroll to the bottom. **Review missed**, **Review all**, **Return to filters**, and the footer stay fully visible above the button.
- [ ] Open a question image. **Back to top** hides while the image viewer is open, and it does not cover the viewer.
- [ ] As an admin, open **Admin → Questions**, narrow the list so more than 50 questions match, and scroll to the bottom. **Show 50 more matching questions** and the footer stay fully visible above the button.
- [ ] Repeat the long-page checks at a phone width of about 390px. **Back to top** stays on screen, remains tappable, and still does not cover the bottom controls.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 24 — Import/Export button layout

Stay on this branch for the Step 24 checks. Do not merge until TEST PASS. No new migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/import-export-layout-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an admin account. Open **Admin**, then **Import/Export**.

- [ ] The top buttons read **Instructions**, **Download CSV template**, **Upload CSV**, **Show preview**, **Import 0 questions**, **Export JSON**, and **Export CSV**.
- [ ] The preview table is hidden. The **How to fill this in** card is hidden. **Show preview** and **Import 0 questions** are disabled.
- [ ] **Instructions** shows the **How to fill this in** card and changes to **Hide instructions**. Clicking it again hides the card.
- [ ] Upload a CSV with a long file name, such as `Aux Q&A Trainer - Seed Question Bank - Questions 2026-12-30.csv`. Most of that file name stays visible.
- [ ] After the file is chosen, the summary note appears near the top, **Import N questions** is enabled if the rows are valid, and the preview table stays hidden.
- [ ] **Show preview** shows the table and changes to **Hide preview**. **Hide preview** hides the table and keeps the chosen file, the summary, and the Import button.
- [ ] Click **Import N questions**. The success message appears, the file and preview clear, and the new questions appear in **Admin → Questions**.
- [ ] Upload a file with an error row. **Import** stays disabled. The note says how many rows have errors and to click **Show preview** to see them.
- [ ] Repeat the layout checks at a phone width of about 390px. The buttons wrap, and the long file name is still mostly visible.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 25 — weekly Surface and Aviation challenges

Stay on this branch for the Step 25 checks. Do not merge until TEST PASS. Run `supabase/migrations/0009_weekly_challenges.sql` in the SQL Editor before these checks. The app does not apply it.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/weekly-challenges-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with an allowlisted member account.

- [ ] The Quiz tab shows **Surface Challenge** and **Aviation Challenge** above the regular filters.
- [ ] Each card shows **This week:** with the Friday-through-Thursday range, **Next challenge opens** with the next Friday and **12:00 AM ET**, and **20 questions**.
- [ ] **Take** starts a 20-question challenge. The quiz heading names the weekly challenge and says there is no time limit.
- [ ] Question order and answer order can shuffle. The results screen still has **Review missed**, **Review all**, **Dispute answer**, and **Return to filters**.
- [ ] After submit, that card shows **Completed** with the score, and **Take** is disabled. A second scored attempt is not saved.
- [ ] Leaving a challenge before **Finish and see score** does not save a score, and **Take** still works.
- [ ] If a held question is in this week's set, the card says so.
- [ ] A counted challenge miss appears in **Practice past misses**. A counted challenge also counts toward releasing a held question.
- [ ] **Past challenges** lists earlier weeks. A practice attempt does not change the scored result, **My progress** regular stats, the missed pool, or the hold.
- [ ] **My progress** has a separate **Challenge** section with history, score, average, and count. Regular-quiz stats do not include challenges.
- [ ] A member does not see another member's challenge scores.

Sign in with an admin account.

- [ ] **Admin → Challenge** has a week selector, a track, each active member's score, and **Not taken** for members who have not submitted.
- [ ] **Admin → Insights** has a Challenge section with participants, average score, and most-missed challenge questions.
- [ ] The overall most-missed table includes counted challenge answers and still excludes practice past misses and challenge practice.
- [ ] `node tests/challenge-week.test.js` and `node tests/miss-hold.test.js` pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 26 — Weekly Challenges button, quiz home view, Reset filters, footer dates

Stay on this branch for the Step 26 checks. Do not merge until TEST PASS. No new migration is required. Step 26 depends on Step 25.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/weekly-challenges-home-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**. Update `js/app-version.js` when the step date changes. On localhost the footer uses that file for **App last updated**.

Sign in with an allowlisted member account.

- [ ] After sign-in, the main view is the quiz. The heading is **Select questions for your quiz**. There is no **Quiz** tab.
- [ ] The button row is **Weekly Challenges**, **My progress**, **SAR Trainer ↗**, and, for an admin, **Admin** with the pending count when requests are waiting.
- [ ] **Weekly Challenges** opens the Surface and Aviation cards and **Past challenges**. The open button looks selected. Clicking it again, or **Close**, returns to the quiz.
- [ ] **My progress** and **Admin** replace the quiz view the same way, and **Close** returns to the quiz.
- [ ] The buttons, **Close**, and the quiz work from the keyboard and at a phone width of about 390px.
- [ ] **Take** still starts the challenge quiz. After the results screen, **Return to Weekly Challenges** opens **Weekly Challenges**. After a regular quiz or **Practice past misses**, **Return to filters** returns to the quiz view.
- [ ] **# of Questions** offers **5 questions**, **10 questions**, **20 questions**, **30 questions**, and **All matching**, in that order. **3 questions** is gone. The default is **10 questions**, and **Reset filters** returns it to **10 questions**. **All matching** shuffles and uses every matching question. If fewer questions match than a numbered limit, the quiz uses every matching question.
- [ ] **SAR Trainer ↗** is in the button row after **My progress**. Hover and keyboard focus show: **SAR Pattern Training Simulator by John Maynard (opens in a new tab). Generates randomized search and rescue scenarios for your district or sector, uses voice synthesis to replicate receiving diversion instructions over a marine radio, and plots your search pattern on live charts.**
- [ ] Clicking **SAR Trainer ↗** opens `https://nationaluscgsar.netlify.app/` in a new tab, and **My progress** counts the open.
- [ ] **Reset filters** is directly to the right of **Practice past misses**. It restores qualification, difficulty, topic, Reference, Section, and **# of Questions**, then updates the match count.
- [ ] The footer on the trainer and on **Privacy** has four lines: the 2027 title, the Auxiliary-use notice, **App last updated** and **Question database last updated**, and the sign-in note with the **Privacy** link.
- [ ] Before sign-in, the question sentence is **Question database last updated after sign-in.** After sign-in, it shows a date from the loaded questions.
- [ ] **Back to top** still appears after scrolling and returns to the top.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 27 — release cleanup

Stay on this branch for the Step 27 checks. Do not merge until TEST PASS. The owner applies `supabase/migrations/0010_security_hardening.sql` on TEST. The app does not apply it.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/release-cleanup-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

- [ ] The yellow example-content banner is gone. The TEST badge still shows on localhost.
- [ ] The signed-out sign-in card reads **Sign in with Google. Anyone may sign in, but only active USCGA members will be approved to open quizzes.** The Google button and access-request flow are unchanged.
- [ ] Signed-in empty states say **question** or **questions**, not **sample question**.
- [ ] The Reference filter does not list **Example: Boat Crew Handbook**, **Example: Navigation Rules**, or **Example: Aircrew Guide**.
- [ ] A question whose reference id is no longer listed still opens, and the review shows that id.
- [ ] `privacy.html` has no prototype, sample, or example wording.
- [ ] The footer still shows the four release lines, and **Back to top** still works.
- [ ] On localhost, save a regular quiz. The score saves, and the attempt shows in **My progress**.
- [ ] On localhost, open **SAR Trainer**. The open is counted, and **My progress** shows the SAR Trainer open.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 28 — access request qualifications label and None

Stay on this branch for the Step 28 checks. Do not merge until TEST PASS. No migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/access-request-none-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with a Google account that is not an active member.

- [ ] The access-request label is **Select previous and current qualifications**.
- [ ] **None** is the first checkbox, before **Crew**.
- [ ] Checking **None** unchecks every qualification. Checking any qualification unchecks **None**.
- [ ] Submitting with **None** checked, or with nothing checked, succeeds. The saved request has an empty qualification list, not the word **None**.
- [ ] After submit, the pending status shows **Qualifications: None**.

Sign in with an admin account.

- [ ] The pending-request list shows **Requested: None** for that request.
- [ ] The approve confirmation includes **Requested: None**.
- [ ] **Qualifications to grant** starts with **None** checked, and the qualification boxes start unchecked.
- [ ] On **Qualifications to grant**, checking **None** unchecks every qualification, and checking any qualification unchecks **None**. Approving with **None** checked grants an empty qualification list.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 29 — access needed heading

Stay on this branch for the Step 29 checks. Do not merge until TEST PASS. No migration is required.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/access-needed-heading-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**.

Sign in with a Google account that is not an active member.

- [ ] The page heading is **Request access below**. **Access needed** is gone.
- [ ] The sentence **You are signed in, but this Google account is not an active USCGA member. Request access below.** is gone.
- [ ] Reloading the page keeps the heading **Request access below** and does not bring the old sentence back.
- [ ] A pending request still shows **Request pending since** under that heading.
- [ ] A denied request still shows the denial message under that heading.
- [ ] An inactive member still sees the inactive message under that heading.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## Step 30 — All Auxiliary weekly challenge

Stay on this branch for the Step 30 checks. Do not merge until TEST PASS. The owner applies `supabase/migrations/0011_general_challenge.sql` on TEST. The app does not apply it. Step 30 depends on Step 25 and Step 29.

In PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
git fetch origin
git checkout cursor/all-auxiliary-challenge-8ee1
git pull
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Leave that window open. In the browser, open [http://localhost:8000](http://localhost:8000) and press **Ctrl+F5**. Update `js/app-version.js` when the step date changes. On localhost the footer uses that file for **App last updated**.

Sign in with an allowlisted member account.

- [ ] **Weekly Challenges** shows three cards, in this order: **All Auxiliary Challenge**, **Surface Challenge**, **Aviation Challenge**.
- [ ] Each card still shows **This week:** with the Friday-through-Thursday range, **Next challenge opens** with the next Friday and **12:00 AM ET**, and **20 questions**.
- [ ] **All Auxiliary** **Take** starts a 20-question challenge drawn from active questions with no qualification tags. The quiz heading names **All Auxiliary Challenge** and says there is no time limit.
- [ ] After submit, that card shows **Completed** with the score, and **Take** is disabled. A second scored attempt is not saved.
- [ ] A counted All Auxiliary challenge counts toward releasing a held question, the same as a regular quiz. Practice of a past All Auxiliary week does not count.
- [ ] **Past challenges** labels All Auxiliary weeks as **All Auxiliary**.
- [ ] **My progress → Challenge** labels All Auxiliary attempts as **All Auxiliary**.
- [ ] If fewer than 20 active untagged questions exist, the All Auxiliary card shows **Not enough active questions are available for this challenge.**
- [ ] Qualification **All** still includes untagged general questions. Choosing **Crew** or another named qualification still hides untagged questions.
- [ ] The Qualification filter lists **All Auxiliary (general)** after **All**. That option selects only untagged questions.
- [ ] **Reset filters** returns Qualification to **All**.
- [ ] After a question uses one of the new reference ids, the quiz Reference filter lists a **General / All Auxiliary** group.

Sign in with an admin account.

- [ ] **Admin → Challenge** track list is **All Auxiliary**, **Surface**, **Aviation**. Results for All Auxiliary show each active member's score or **Not taken**.
- [ ] **Admin → Insights** Challenge section labels All Auxiliary weeks as **All Auxiliary**.
- [ ] **Admin → Questions** Qualification filter includes **All Auxiliary** and lists untagged questions. The list shows **All Auxiliary** for those rows.
- [ ] **Admin → Insights** Qualification filter includes **All Auxiliary** and can narrow most-missed questions to untagged questions.
- [ ] An admin can save a question with every qualification unchecked. The hint next to the checkboxes is **Leave all unchecked for All Auxiliary (general).** The saved row is an All Auxiliary (general) question.
- [ ] **Instructions** says a blank `qualifications` value is an All Auxiliary (general) question.
- [ ] A CSV row with a blank `qualifications` cell imports as an empty array. Export CSV writes a blank `qualifications` cell for that question. A duplicate id is still skipped or updated the same way as other rows.
- [ ] **Admin → Questions → Add question** Reference list starts with the **General / All Auxiliary** group: Auxiliary Manual, 14 U.S.C. Chapter 39, 33 CFR Part 5, the listed policy letters, AUXCT, the Flotilla Procedures Guide, history, eligibility, FAQ, About, and New Member Course.
- [ ] A dispute on an untagged question still opens, and **Admin → Disputes** still lists it.
- [ ] `node tests/challenge-week.test.js` and `node tests/miss-hold.test.js` pass.

When you are done, click the PowerShell window and press `Ctrl+C` to stop the server.

## After TEST PASS

Do not merge or enable GitHub Pages until this checklist passes. Production deploy steps are in the README.
