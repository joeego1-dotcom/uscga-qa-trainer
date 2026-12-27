# USCGA Q&A Trainer

A free, browser-based question-and-answer training aid for the U.S. Coast Guard Auxiliary.

This repository is a static site. It loads a sample question bank and runs a quiz with the SurveyJS Form Library (`survey-core` and `survey-js-ui`, MIT license, loaded from a CDN). There is no build step.

**The questions in `questions/sample.json` are example content.** They use generic boating-safety facts and placeholder references. They are not official USCGA policy, exam items, or manual citations.

## What the current site includes

- `index.html`, `css/app.css`, `js/config.js`, and `js/app.js` render sign-in, the setup screen, and the quiz.
- Google sign-in uses Supabase Auth. After sign-in, the page shows the display name or role and a **Sign out** button.
- After sign-in, the app reads the user's own `members` row. An active member can open quizzes. A signed-in non-member stays on an access-request screen. An inactive member sees a refusal and is told to contact an admin.
- Access requests use the verified Google email from the signed-in session. An admin can approve or deny pending requests on the setup screen.
- After migration `0003`, the Before User Created hook always allows sign-up so the existing dashboard hook config does not break. Dashboard steps are in [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).
- The question files remain public by design for the pilot.
- Before the quiz starts, you can filter by qualification, difficulty, topic, and reference. The option lists come from the values in the question bank and `references/references.json`.
- The signed-in setup screen uses **Quiz**, **My progress**, and, for admins, **Admin** tabs.
- `questions/sample.json` holds 16 sample questions: multiple choice, true/false, fill-in, and matching.
- `questions/index.json` lists the question files the quiz loads. The quiz merges those files and skips a missing file or a duplicate question id.
- `references/references.json` holds the approved reference library. Sample titles are prefixed **Example:**.
- `tools/csv_to_questions.py` converts a Google Sheets CSV export into a question JSON file. `templates/questions-template.csv` is the starter sheet.
- Some sample questions include an original diagram from the `images/` folder. The image is shown in the quiz and again on the review screen.
- Only matching questions are presented. After the last question, the page shows the score and a review with the correct answer, explanation, and reference.
- If no questions match, the page shows a friendly message instead of an empty quiz.
- You can optionally limit the number of questions. The matching questions are shuffled first.
- When a quiz finishes, the app saves one attempt and lists the last 3 attempts, with **Show more** for up to 10.
- Active members see **My progress**. Admins also see **Member progress**.
- `docs/question-schema.md` documents the JSON schema.
- `docs/SUPABASE-SETUP.md` documents the allowlist, attempts, and access-request migrations.
- `docs/TEST-PASS.md` is the manual browser checklist.

## Run locally

The page uses `fetch` to load `questions/index.json` and the question files it lists. Opening `index.html` directly from disk may block that request, so use a local web server.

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

Step 3 uses the owner's Supabase **test** project. The browser loads `@supabase/supabase-js` v2 from a pinned CDN. Public settings live in `js/config.js`:

- Project URL: `https://rzjshxlaggbxyajlvqjr.supabase.co`
- Publishable key: the public `sb_publishable_…` key in `js/config.js`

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

The **Sign in with Google** button calls `signInWithOAuth` with provider `google` and redirects back to the current origin and path. That keeps local testing on `http://localhost:8000` and will also work later on a GitHub Pages URL, after that Pages URL is added to the Google origin list and the Supabase Site URL / redirect URLs.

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

## Progress views

Step 8 adds **My progress** for active members and **Member progress** for admins. Run `supabase/migrations/0004_progress_views.sql` in the SQL Editor after the earlier migrations. Follow [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md).

New attempts store topic, difficulty, and qualifications on each answer. Older attempts without that detail still count in totals.

## Question import

Step 11 can add questions in two ways: convert a CSV export, or list another JSON file in `questions/index.json`. No database change is required.

### Convert a Google Sheet or CSV

Copy `templates/questions-template.csv`, or in Google Sheets use **File > Import** and choose that template. Keep the header row. Then download the sheet with **File > Download > CSV**.

Column rules:

- Required columns: `id`, `type`, `prompt`, `correctAnswer`, `explanation`, `difficulty`, `qualifications`, `topic`.
- `type` is `multiple-choice`, `true-false`, `fill-in`, or `matching`.
- Separate list values with `|`, for example `Crew|Coxswain`.
- Multiple-choice `choices` use `value=text|value=text`. `correctAnswer` is the correct choice value.
- True/false `correctAnswer` is `true` or `false`.
- Fill-in `correctAnswer` is one answer, or several accepted answers separated by `|`.
- Matching `choices` are the left items as `value=text|...`. `matchColumns` are the right items. `correctAnswer` uses `left=right|...`.
- `imageSrc` must be a file under `images/`. `imageAlt` is required when an image is set.

Windows PowerShell:

```powershell
cd C:\Users\jmego\src\uscga-qa-trainer
python tools\csv_to_questions.py templates\questions-template.csv -o questions\example-import.json --add-to-index
python -m http.server 8000
```

If `python` is not recognized, use `py` in place of `python`. The converter prints row-numbered errors and does not write a JSON file when a row is invalid. `--add-to-index` adds the output file to `questions/index.json` if it is not already listed.

Then open [http://localhost:8000](http://localhost:8000).

### Load more than one JSON file

Add the new file name to the `files` list in `questions/index.json`. Keep `sample.json` in that list unless you mean to stop loading it. The quiz merges every listed file. If one file is missing or invalid, the others still load and the Quiz tab shows a short notice. A repeated question id is skipped.

## Reference filter

Step 10 adds a Reference dropdown. Questions point at `references/references.json` with `referenceId`. The review screen shows the reference title and optional detail. No database change is required.

## Compact layout

Step 9 puts the signed-in setup screen on tabs and a compact filter row so the main page needs less scrolling. No database change is required.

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
11. **Step 11 (this change):** question import.

The budget for this project is $0: GitHub Pages, public JSON/Markdown in this repo, and later Supabase Free. No paid services.

## License notes

SurveyJS Form Library is MIT-licensed. Sample question text in this repo is original example content for this trainer.
