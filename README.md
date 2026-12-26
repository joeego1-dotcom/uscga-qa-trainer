# USCGA Q&A Trainer

A free, browser-based question-and-answer training aid for the U.S. Coast Guard Auxiliary.

This repository is a static site. Step 1 loads a sample question bank and runs a quiz with the SurveyJS Form Library (`survey-core` and `survey-js-ui`, MIT license, loaded from a CDN). There is no build step.

**The questions in `questions/sample.json` are example content.** They use generic boating-safety facts and placeholder references. They are not official USCGA policy, exam items, or manual citations.

## What Step 1 includes

- `index.html`, `css/app.css`, and `js/app.js` render the quiz.
- `questions/sample.json` holds 5 sample questions: multiple choice, true/false, fill-in, and matching.
- After the last question, the page shows the score and a review with the correct answer, explanation, and reference.
- `docs/question-schema.md` documents the JSON schema.
- `docs/TEST-PASS.md` is the manual browser checklist.

## Run locally

The page uses `fetch` to load `questions/sample.json`. Opening `index.html` directly from disk may block that request, so use a local web server.

### Windows (PowerShell)

```powershell
cd $HOME\uscga-qa-trainer
python -m http.server 8000
```

If `python` is not recognized, use `py -m http.server 8000`. Then open [http://localhost:8000](http://localhost:8000). Leave the PowerShell window open while you test. Press `Ctrl+C` to stop the server.

Use the folder that actually contains `index.html` if the clone is not in `$HOME\uscga-qa-trainer`. Full checklist: [docs/TEST-PASS.md](docs/TEST-PASS.md).

### macOS or Linux

```bash
cd /path/to/uscga-qa-trainer
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## GitHub Pages (GitHub Free, public repo)

Do not turn Pages on until Step 1 has a recorded **TEST PASS**. These settings are manual; this repository does not change them.

Recommended approach: publish the `main` branch root. The site is static files, so GitHub Pages can serve it as-is.

1. Merge to `main` only after TEST PASS.
2. On GitHub, open the repository **Settings**.
3. Open **Pages** (under **Code and automation**).
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Set **Branch** to `main` and the folder to `/ (root)`.
6. Click **Save**.
7. Wait for GitHub to publish, then open the URL shown on the Pages settings screen. For this repository it will look like `https://joeego1-dotcom.github.io/uscga-qa-trainer/`.

The `.nojekyll` file tells GitHub Pages to serve the files as a plain static site.

An optional later approach is a GitHub Actions workflow that deploys Pages. It is not required for Step 1.

## Roadmap

1. **Step 1 (this change):** static SurveyJS quiz, sample bank, score, and review.
2. Filters by difficulty and qualification.
3. Supabase Google sign-in plus a member allowlist.
4. Saved attempts.
5. Progress and instructor views.
6. Question import.

The budget for this project is $0: GitHub Pages, public JSON/Markdown in this repo, and later Supabase Free. No paid services.

## License notes

SurveyJS Form Library is MIT-licensed. Sample question text in this repo is original example content for this trainer.
