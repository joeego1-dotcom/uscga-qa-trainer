# USCGA Q&A Trainer

A free, browser-based question-and-answer training aid for the U.S. Coast Guard Auxiliary.

This repository is a static site. After sign-in, it loads quiz questions from Supabase and runs a quiz with the SurveyJS Form Library (`survey-core` and `survey-js-ui`, MIT license, loaded from a CDN). There is no build step.

`questions/sample.json` remains in the repository as a local backup. The live quiz loads active questions from Supabase after sign-in.

## What the current site includes

- `index.html`, `css/app.css`, `js/config.js`, and `js/app.js` render sign-in, the setup screen, and the quiz. `js/back-to-top.js` adds the floating **Back to top** button on every page.
- Google sign-in uses Supabase Auth. After sign-in, the page shows the display name or role and a **Sign out** button.
- After sign-in, the app reads the user's own `members` row. An active member can open quizzes. A signed-in non-member stays on an access-request screen. An inactive member sees a refusal and is told to contact an admin.
- Access requests use the verified Google email from the signed-in session. An admin can approve or deny pending requests on the setup screen. Qualification choices are Crew, Coxswain, Aircrew, Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, and Flight Examiner.
- After migration `0003`, the Before User Created hook always allows sign-up so the existing dashboard hook config does not break. Dashboard steps are in [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).
- After migration `0005`, quiz questions live in `public.questions`. Active members can read active questions. Admins can add, edit, retire, and restore questions. `questions/sample.json` stays in the repo as a public example and backup.
- Before the quiz starts, you can filter by qualification, difficulty, topic, reference, and section. The option lists come from the loaded questions and `references/references.json`. **All** includes untagged general questions. **All Auxiliary (general)** selects only those untagged questions.
- After sign-in, the quiz filters are the main view. The button row is **Weekly Challenges**, **My progress**, **SAR Trainer ↗**, and, for admins, **Admin**.
- `questions/sample.json` holds 16 sample questions: multiple choice, true/false, fill-in, and matching. Migration `0005` seeds those same questions into Supabase.
- `references/references.json` holds the approved reference library, grouped as General / All Auxiliary, Auxiliary, Coast Guard, FAA, NMC, and Other. A question whose reference id is no longer listed still shows that id.
- `templates/questions-template.csv` is the starter sheet for Admin CSV upload. Lists use `|`.
- Some sample questions include an original diagram from the `images/` folder. The image is shown in the quiz and again on the review screen.
- Only matching questions are presented. After the last question, the page shows the score, the save status, and **Review missed**, **Review all**, and **Return to filters**. The per-question review stays hidden until **Review missed** or **Review all** is used.
- If no questions match, the page shows a friendly message instead of an empty quiz.
- **# of Questions** is **5**, **10**, **20**, **30**, or **All matching**. The default is **10**. **All matching** shuffles and uses every matching question. If fewer questions match than a numbered limit, the quiz uses every matching question.
- When a quiz finishes, the app saves one attempt and lists the last 3 attempts, with **Show more** for up to 10.
- Active members see **My progress**. Admins also see **Member progress**.
- Signed-in active members can open **SAR Trainer ↗** from the button row. The trainer records those opens for the member and for admins.
- `docs/question-schema.md` documents the JSON schema.
- `docs/SUPABASE-SETUP.md` documents the allowlist, attempts, and access-request migrations.
- `docs/TEST-PASS.md` is the manual browser checklist.
- After migration `0011`, each week has an All Auxiliary Challenge, a Surface Challenge, and an Aviation Challenge. Each uses 20 questions and is the same for every member. All Auxiliary draws from active questions with no qualification tags.

## Run locally

The page uses `fetch` for `references/references.json` and loads questions from Supabase after the membership check. Opening `index.html` directly from disk may block local requests, so use a local web server.

### Windows (PowerShell)

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Then open [http://localhost:8000](http://localhost:8000). Leave the PowerShell window open while you test. Press `Ctrl+C` to stop the server.

Full checklist: [docs/TEST-PASS.md](docs/TEST-PASS.md).

### macOS or Linux

```bash
cd /path/to/uscga-qa-trainer
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## Supabase and Google sign-in (test project)

Step 3 uses the owner's Supabase **test** project. The browser loads `@supabase/supabase-js` v2 from a pinned CDN. Public settings live in `js/config.js`. That file picks the project by hostname:

- `localhost` and `127.0.0.1` use **TEST**: `https://rzjshxlaggbxyajlvqjr.supabase.co`
- `joeego1-dotcom.github.io` and any other host use **PROD**: `https://vhslsoivucidldjlkfyz.supabase.co`

The page shows a small **TEST** badge on localhost so the two environments are not confused. Both keys in `js/config.js` are public publishable keys.

Never put a secret key or `service_role` key in this repository.

The owner already configured the test project as follows. Repeat the same pattern later for a production project, with production URLs:

1. Create a Supabase project and copy the project URL and publishable key into `js/config.js`.
2. In Google Auth Platform, create an OAuth **Web** client.
3. Add the authorized JavaScript origin `http://localhost:8000`.
4. Add the Supabase callback URL as the Google redirect URI. For this test project that callback is `https://rzjshxlaggbxyajlvqjr.supabase.co/auth/v1/callback`.
5. In Supabase, enable the Google provider and paste the Google client ID and client secret into the Supabase dashboard. Do not commit the Google client secret.
6. Set the Supabase Site URL to `http://localhost:8000`.
7. Add `http://localhost:8000/**` to the Supabase redirect URLs.
8. Keep the Google app in Testing mode and list the Google accounts that may sign in.

The **Sign in with Google** button calls `signInWithOAuth` with provider `google` and redirects back to the current page URL without the hash (`window.location.origin + window.location.pathname`). That keeps local testing on `http://localhost:8000` and also works on the GitHub Pages project URL.

While the Google app is in Testing mode, only listed test users can sign in. Other Google accounts are refused by Google.

A localhost-only test stub exists for developers: open `http://localhost:8000/?authStub=1`. Add `&allowlist=deny` to stub a signed-in non-member, `&member=inactive` for a deactivated member, `&request=pending` or `&request=denied` for those request states, and `&role=admin` for the admin pending-requests panel. The stub stays off unless `authStub=1` is present on localhost or `127.0.0.1`. The owner's TEST PASS uses real Google sign-in, not the stub.

## Member allowlist

Step 4 adds `public.members` and a Before User Created hook. Run the SQL and enable the hook yourself in the Supabase dashboard. Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).

The app still checks the allowlist after every sign-in. An active member can continue. Anyone else stays signed in without quizzes.

## Saved attempts

Step 5 adds `public.quiz_attempts`. Run `supabase/migrations/0002_quiz_attempts.sql` in the SQL Editor after the allowlist migration. Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).

A finished quiz inserts one row for the signed-in user. The setup screen lists that user's last 10 attempts. If the save fails, the score and review still appear.

## Access requests

Step 7 adds `public.access_requests`. Run `supabase/migrations/0003_access_requests.sql` in the SQL Editor after the earlier migrations. Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).

A signed-in non-member can request access. The request email comes from the verified Google session. An admin reviews pending requests on the setup screen.

## Access request qualifications label and None

Step 28 changes the access-request label to **Select previous and current qualifications**. **None** is the first checkbox. Checking **None** clears the qualification boxes, and checking a qualification clears **None**. A request with **None** checked, or with nothing checked, stores an empty qualification array. The string **None** is not stored. Pending requests, the approve confirmation, and the member's own request status show **None** for an empty array. Approving a **None** request starts with the qualification boxes unchecked. No database change is required.

## Access needed heading

Step 29 changes the signed-in non-member view. The heading is **Request access below**. The old **Access needed** heading and the sentence **You are signed in, but this Google account is not an active USCGA member. Request access below.** are removed. Pending, denied, inactive, and allowlist-error messages still appear under the new heading. No database change is required.

## Progress views

Step 8 adds **My progress** for active members and **Member progress** for admins. Run `supabase/migrations/0004_progress_views.sql` in the SQL Editor after the earlier migrations. Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).

New attempts store topic, difficulty, and qualifications on each answer. Older attempts without that detail still count in totals.

## Questions in Supabase

Step 11 stores quiz questions in `public.questions`. Run `supabase/migrations/0005_questions.sql` in the SQL Editor after migrations `0001` through `0004`. The owner reviews and applies that file. The app does not apply it.

Active members can read active questions. Admins use **Admin → Questions** to search, add, edit, preview, retire, and restore questions. There is no hard delete. If the questions query fails, the Quiz tab shows an error and does not fall back to `questions/sample.json`.

## Missed-question hold

Step 20 keeps a recently missed question out of regular quizzes until the member has finished at least 2 later regular quizzes that together contain at least 20 answered questions. The hold uses the latest incorrect answer for that question. A new miss restarts the hold. Only regular quizzes count toward the 2 quizzes and 20 answers. A shortened regular quiz counts as one quiz with the questions that were answered. **Practice past misses** quizzes do not count toward release. **Practice past misses** still includes held questions, and its two-correct-in-a-row rule is unchanged. If the hold makes the quiz shorter than the requested length, the Quiz tab and the quiz screen say how many questions are on hold. **My progress** shows **Recently missed questions on hold: N**. Admin Insights are unchanged. No new migration is required, because the hold is computed from the per-question results already stored on saved attempts.

## Shuffle answers and question order

Step 22 shuffles question order for every quiz, including **All matching** and **Practice past misses**. Multiple-choice answers are shuffled for each quiz, and matching questions shuffle both columns. True/false stays **True**, **False**. Choices such as **All of the above**, **None of the above**, **Both ...**, **Neither ...**, and answers that name other options by letter stay at the end in their original order. Grading uses choice values, not screen positions. The results review uses the same shuffled question the user saw. No database change is required.

## Footer text and Back to top button

Step 23 replaces the prototype footer with **USCG Auxiliary Q&A Training Aid by Joe Ego. Quiz questions load from the database after sign-in. Privacy**. The **Privacy** link still opens `privacy.html`. `privacy.html` also has **Back to the Q&A Training Aid** near the top, linking to `index.html`. Every page also has a floating **Back to top** button. The button appears only after the page can scroll and the reader has scrolled down. It smooth-scrolls to the top, stays usable by keyboard and on phones, and hides while the image viewer is open. Extra space at the bottom of the page keeps the button from covering the footer, quiz buttons, results buttons, or **Show 50 more matching questions**. No database change is required.

## Import/Export button layout

Step 24 puts every **Admin → Import/Export** action at the top of that tab: **Instructions**, **Download CSV template**, **Upload CSV**, **Show preview**, **Import N questions**, **Export JSON**, and **Export CSV**. The preview table and the **How to fill this in** card stay hidden until those buttons are used. After a file is chosen, the summary, the update checkbox, and any error note stay visible even while the table is hidden. **Import** stays disabled until the file has importable rows and no errors. No database change is required.

## Weekly Surface and Aviation challenges

Step 25 adds two weekly challenges. A challenge week starts Friday at 12:00 AM America/New_York. Surface uses active questions tagged Crew or Coxswain. Aviation uses active questions tagged Aircrew, Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, or Flight Examiner. A question tagged for both can appear in either challenge. Any allowlisted member can take both, regardless of that member's own qualifications. Step 30 adds the All Auxiliary challenge; see below.

The first request in a week creates the 20-question set on the server. Every member gets that same set. The set avoids questions used in earlier weeks of the same track until the eligible pool runs out, then reuse is allowed. Question order and answer order still shuffle for each member. There is no time limit.

Each member gets one scored attempt per challenge per week, and that score stands. Scoring happens when the challenge is submitted. If a member leaves before submitting, the attempt is not saved and the challenge can be started again. Past weeks can be taken as practice. Practice attempts are saved as `challenge-practice` and do not count in stats, the missed-question pool, the hold, or Insights.

A counted challenge works like a regular quiz for misses and the hold. Misses enter **Practice past misses**. The challenge counts toward releasing a held question. Held questions can still appear in the challenge, because the set is fixed for everyone. **My progress** keeps challenge scores in a separate Challenge section. Regular-quiz stats exclude challenges. Admins see a Challenge view and a Challenge section on Insights.

Run `supabase/migrations/0009_weekly_challenges.sql` in the SQL Editor after migrations `0001` through `0008`. The owner reviews and applies that file. The app does not apply it.

## Weekly Challenges button, quiz home view, Reset filters, footer dates

Step 26 makes the regular quiz the signed-in home view. The heading is **Select questions for your quiz**. The button row is **Weekly Challenges**, **My progress**, **SAR Trainer ↗**, and, for admins, **Admin**. **Weekly Challenges** opens the Surface and Aviation cards and **Past challenges**. **My progress** and **Admin** replace the quiz view the same way. Clicking the open button again, or **Close**, returns to the quiz. After a challenge, **Return to Weekly Challenges** opens **Weekly Challenges**. After a regular quiz or **Practice past misses**, **Return to filters** returns to the quiz view.

**SAR Trainer ↗** opens `https://nationaluscgsar.netlify.app/` in a new tab and still records the click. Hover or keyboard focus shows the SAR Pattern Training Simulator note.

**Reset filters** sits beside **Practice past misses** and restores qualification, difficulty, topic, reference, section, and **# of Questions** to **10**, then updates the match count. The quiz filters have no type or search control. **# of Questions** offers **5**, **10**, **20**, **30**, and **All matching**. **All matching** stays a valid saved limit.

The footer on `index.html` and `privacy.html` has four lines, including **App last updated** and **Question database last updated**. The app date is the latest commit on `main`, shown in America/New_York. The page caches that date in `sessionStorage`. On localhost, or if the GitHub lookup fails, the footer uses `USCGA_APP_LAST_UPDATED` in `js/app-version.js`. Update that constant with each step. The question date is the newest `updated_at` or `created_at` on the questions already loaded after sign-in. Before sign-in, the footer says **Question database last updated after sign-in.** No database change is required.

## Release cleanup

Step 27 removes the example-content banner and other prototype wording from the live pages. The signed-out sign-in card reads **Sign in with Google. Anyone may sign in, but only active USCGA members will be approved to open quizzes.** The TEST badge still appears only on localhost. The three Example references are removed from `references/references.json`. If a question still points at a removed reference id, the quiz shows that id. Run `supabase/migrations/0010_security_hardening.sql` after migrations `0001` through `0009`. The owner reviews and applies that file. The app does not apply it. Update `USCGA_APP_LAST_UPDATED` in `js/app-version.js` with each step.

## All Auxiliary weekly challenge

Step 30 adds a third weekly challenge track, `general`, shown as **All Auxiliary**. The Weekly Challenges view lists **All Auxiliary**, **Surface**, then **Aviation**. All Auxiliary draws 20 questions from active questions with an empty or null qualifications array. Those untagged questions are general questions for every Auxiliarist. Any active member can take the challenge. The other challenge rules stay the same: one shared set each week, Friday 12:00 AM Eastern, one scored attempt, counted toward the missed-question hold, past weeks as practice that does not count, members see their own results, admins see everyone's, and there is no leaderboard. If fewer than 20 general questions are available, the card shows **Not enough active questions are available for this challenge.**

Regular quizzes already showed untagged questions when Qualification was **All**. A specific qualification such as Crew hid them, because the match required that tag. The Qualification filter now also offers **All Auxiliary (general)**, which selects untagged questions. Admins can save a question with no qualification checked. A blank CSV `qualifications` value imports as an empty array. The reference library includes a **General / All Auxiliary** group for those questions.

Run `supabase/migrations/0011_general_challenge.sql` in the SQL Editor after migrations `0001` through `0010`. The owner reviews and applies that file. The app does not apply it.

## Scale to 2,500 questions

Step 19 loads the full question bank and other large tables in pages of 1,000 rows, because a single Supabase select stops at 1,000. **Admin → Questions** stays empty until the admin narrows the list with at least two non-space search characters, not counting quotes, or a filter other than All. The heading reads **N questions in the database** until the list is narrowed, then **X of N questions in the database match your filters**. Search is case-insensitive. Every word must appear, in any order, and text in double quotes is an exact phrase. An unclosed quote treats the rest of the input as a phrase. Search covers the question id, prompt, choice text and values, matching column items, correct answer text, explanation, topic, reference id and detail, image file name, alt text, and caption. The search field spans the filter area, and the **How search works** button explains the rules. The list then shows 50 matches at a time. CSV upload, JSON export, CSV export, the template download, and the import help now live on **Admin → Import/Export**, after **Questions**. No new migration is required.

## Answer disputes

Step 18 lets an active member dispute a question from the results review list. Each review card has **Dispute answer**. The member can add an optional comment. One open dispute is allowed per member per question. Admins see **Admin → Disputes**, grouped by question, and can edit the question or resolve every open dispute on it as **Question corrected** or **Answer stands**. Run `supabase/migrations/0008_question_disputes.sql` in the SQL Editor after migrations `0001` through `0007`. The owner reviews and applies that file. The app does not apply it.

## Aviation qualifications

Step 17 adds six aviation qualifications to the existing hard-coded lists: Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, and Flight Examiner. The full order is Crew, Coxswain, Aircrew, Air Observer, Copilot, First Pilot, Aircraft Commander, Instructor Pilot, Flight Examiner. Run `supabase/migrations/0007_aviation_qualifications.sql` in the SQL Editor after `0003`. The owner reviews and applies that file. The app does not apply it. `public.members` and `public.questions` have no qualification check constraint.

## Admin insights

Step 16 adds **Admin → Insights**. Admins see most-missed questions, with at least 3 answers, sorted by % wrong, and can open the existing editor from that table. The most-missed counts use regular quizzes only; practice-past-misses quizzes are excluded. Inactive members are active members with no quiz in an adjustable number of days, default 30, and the list also shows the last SAR Trainer open. Inactive last-quiz dates still count any attempt, including practice-past-misses quizzes. The tables are built in the browser from data admins can already read. No new migration is required.

## Practice past misses

Step 15 adds **Practice past misses (N)** next to **Start quiz**. A question enters the missed pool when it is answered wrong in any quiz. It leaves after two correct answers in a row since that miss. The practice quiz uses only those active questions, ignores the current filters, and saves as a normal attempt marked `review` in the saved filters. When N is 0, the button is disabled and reads **No past misses**. A muted helper line under the filter row explains the pool. **My progress** shows **Past misses to practice: N**. The results-screen **Review missed** and **Review all** buttons still show only the quiz that just finished. No new migration is required, because saved attempts already store each question id and whether it was correct.

## SAR Trainer link

Step 14 adds a **SAR Trainer ↗** button on the Quiz tab for signed-in active members. It opens `https://nationaluscgsar.netlify.app/` in a new tab. Each open is saved in `public.link_clicks` after migration `0006`. **My progress** shows how many times you opened it. Admins see **External trainer use** on **Admin → Member progress**. The owner reviews and applies `0006`. The app does not apply it.

## CSV upload and export

Step 12 adds Admin CSV bulk upload and JSON/CSV export. No new migration is required. Admins already have insert and update rights on `public.questions`.

In **Admin → Questions**, an admin can:

1. Download `templates/questions-template.csv`.
2. Fill one row per question in Google Sheets or Excel, then download CSV.
3. Upload the CSV. The summary stays at the top. Click **Show preview** to review New / Update / Skip / Error rows, then import only when every row is valid.
4. Export all questions, including retired ones, as JSON or as CSV in the template format.

The JSON export uses the sample-bank question shape plus an `active` flag. CSV updates keep the current active or retired status, because the template has no `active` column.

## Quiz by reference and section

Step 21 replaces the reference library with the grouped document list and turns the Quiz tab **Reference** filter into a multi-select like **Difficulty**. The list shows only references used by loaded active questions, grouped, with each question count. **Section** narrows the quiz to questions whose `referenceDetail` contains every typed word, in any order, or an exact phrase in double quotes. Saved attempts store the selected reference list and section text, and older attempts that stored one reference id still display. The Admin question editor lists the new references in the same groups. No database change is required.

## Reference filter

Step 10 adds a Reference dropdown. Questions point at `references/references.json` with `referenceId`. The review screen shows the reference title and optional detail. No database change is required.

## Compact layout

Step 9 puts the signed-in setup screen on tabs and a compact filter row so the main page needs less scrolling. No database change is required.

## Production

Step 13 prepares the site for GitHub Pages and the production Supabase project. This repository does not change GitHub or Supabase settings. The owner turns Pages on and sets the dashboard values.

- Production Supabase URL: `https://vhslsoivucidldjlkfyz.supabase.co`
- GitHub Pages URL: `https://joeego1-dotcom.github.io/uscga-qa-trainer/`
- Privacy policy URL: `https://joeego1-dotcom.github.io/uscga-qa-trainer/privacy.html`

Owner dashboard settings:

1. In the production Supabase project, open **Authentication → URL Configuration**.
2. Set **Site URL** to `https://joeego1-dotcom.github.io/uscga-qa-trainer/`.
3. Add these **Redirect URLs**:
   - `https://joeego1-dotcom.github.io/uscga-qa-trainer/**`
   - `http://localhost:8000/**`
4. Enable the Google provider with the same Google OAuth client used for the test project.
5. In Google Cloud, add authorized JavaScript origin `https://joeego1-dotcom.github.io`.
6. Add Google redirect URI `https://vhslsoivucidldjlkfyz.supabase.co/auth/v1/callback`.
7. Publish the Google app when ready for members beyond the test-user list.
8. Run migrations `0001` through `0010` on the production project and add real member rows.

The Before User Created hook is not needed in production. Since migration `0003`, that hook always allows sign-up. Quiz access is decided after sign-in by the `members` allowlist.

On GitHub Pages the site is served under `/uscga-qa-trainer/`. CSS, JavaScript, images, references, and the CSV template use relative paths so they load from that subpath. The empty `.nojekyll` file tells Pages to serve the files as-is.

## GitHub Pages (GitHub Free, public repo)

Do not turn Pages on until the current step has a recorded **TEST PASS**. These settings are manual; this repository does not change them.

Recommended approach: publish the `main` branch root. The site is static files, so GitHub Pages can serve it as-is.

1. Merge to `main` only after TEST PASS.
2. On GitHub, open the repository **Settings**.
3. Open **Pages** (under **Code and automation**).
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Set **Branch** to `main` and the folder to `/ (root)`.
6. Click **Save**.
7. Wait for GitHub to publish, then open the URL shown on the Pages settings screen. For this repository it will look like `https://joeego1-dotcom.github.io/uscga-qa-trainer/`.

The `.nojekyll` file tells GitHub Pages to serve the files as a plain static site.

An optional later approach is a GitHub Actions workflow that deploys Pages. It is not required.

## Roadmap

1. **Step 1:** static SurveyJS quiz, sample bank, score, and review.
2. **Step 2:** filters by difficulty and qualification.
3. **Step 3:** Supabase Google sign-in.
4. **Step 4:** USCGA member allowlist.
5. **Step 5:** saved quiz attempts.
6. **Step 6:** question images.
7. **Step 7:** access requests.
8. **Step 8:** progress views.
9. **Step 9:** compact layout with tabs.
10. **Step 10:** reference filter.
11. **Step 11:** questions in Supabase and an Admin Questions editor.
12. **Step 12:** Admin CSV bulk upload and JSON/CSV export.
13. **Step 13:** production config for GitHub Pages.
14. **Step 14:** SAR Trainer link and click tracking.
15. **Step 15:** review my missed questions.
16. **Step 16:** admin insights.
17. **Step 17:** aviation qualifications.
18. **Step 18:** answer disputes.
19. **Step 19:** scale to 2,500 questions.
20. **Step 20:** missed-question hold.
21. **Step 21:** quiz by reference and section.
22. **Step 22:** shuffle answers and question order.
23. **Step 23:** footer text and Back to top button.
24. **Step 24:** Import/Export button layout.
25. **Step 25:** weekly Surface and Aviation challenges.
26. **Step 26:** Weekly Challenges button, quiz home view, Reset filters, and footer dates.
27. **Step 27:** release cleanup.
28. **Step 28:** access request qualifications label and None.
29. **Step 29:** access needed heading.
30. **Step 30 (this change):** All Auxiliary weekly challenge.

The budget for this project is $0: GitHub Pages, public JSON/Markdown in this repo, and later Supabase Free. No paid services.

## License notes

SurveyJS Form Library is MIT-licensed. Sample question text in this repo is original example content for this trainer.
