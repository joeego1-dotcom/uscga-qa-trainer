# TEST PASS — Step 1 sample quiz

Run this checklist in a browser before merging or publishing. Record **TEST PASS** only if every item is checked.

The sample questions are example content, not official USCGA material.

## Local run on Windows (PowerShell)

Opening `index.html` by double-clicking it may block `fetch`, so the question bank will not load. Serve the repo folder over HTTP instead.

1. Install Python 3 from [https://www.python.org/downloads/](https://www.python.org/downloads/) if `python` is not already available. During setup, enable **Add python.exe to PATH**.
2. Open PowerShell.
3. Change into the repo folder. Replace the path below with the folder that contains `index.html`:

```powershell
cd $HOME\uscga-qa-trainer
```

If the clone lives somewhere else, `cd` to that folder instead, for example:

```powershell
cd C:\Users\YourName\Documents\uscga-qa-trainer
```

4. Confirm you are in the right place:

```powershell
dir index.html, questions\sample.json, js\app.js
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

- [ ] The page title is **Q&A Trainer**.
- [ ] A yellow banner says the questions are example content, not official USCGA policy.
- [ ] The quiz loads from `questions/sample.json` (no error about `fetch` or a missing file).
- [ ] There are 5 questions, one per page, with a progress bar.
- [ ] Question 1 is multiple choice (life jacket / PFD).
- [ ] Question 2 is true/false (alcohol impairment).
- [ ] Question 3 is fill-in (port side). Answers such as `Port` or `port side` should count as correct.
- [ ] Question 4 is matching (port = red, starboard = green, stern = white).
- [ ] Question 5 is multiple choice (red, right, returning).
- [ ] **Finish and see score** shows a score such as `Score: 5 out of 5 (100%)` when every answer is correct.
- [ ] The review lists each question with the correct answer, the explanation, and `Example reference`.
- [ ] A wrong answer is marked Incorrect, and the review still shows the correct answer, explanation, and reference.
- [ ] **Take the sample quiz again** starts a fresh quiz.

## After TEST PASS

Do not merge or enable GitHub Pages until this checklist passes. Production deploy steps are in the README and should be done only after TEST PASS.
