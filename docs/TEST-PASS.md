# TEST PASS — Step 2 question filters

Run this checklist in a browser before merging or publishing. Record **TEST PASS** only if every item is checked.

The sample questions are example content, not official USCGA material.

The current sample bank has **14** questions. Filter option lists are built from the values in `questions/sample.json`. With the current bank, the setup screen should show:

- Qualifications: All, Aircrew, Coxswain, Crew
- Difficulties: basic, intermediate, advanced
- Topics: All topics, plus the topic names present in the bank

Leave **Number of questions** on **All matching questions** unless a step says otherwise. Leave **Topic** on **All topics** unless a step says otherwise. Leave every difficulty checked unless a step says otherwise.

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

### Setup screen

- [ ] The page title is **Q&A Trainer**.
- [ ] A yellow banner says the questions are example content, not official USCGA policy.
- [ ] The page loads `questions/sample.json` and shows **Choose quiz filters** instead of starting the quiz immediately.
- [ ] Qualification choices include **All**, **Aircrew**, **Coxswain**, and **Crew**.
- [ ] Difficulty choices include **basic**, **intermediate**, and **advanced**, and all three start checked.
- [ ] With the default filters, the page says **14 questions match these filters.**

### Exact filter counts

Use **Start quiz**, confirm the first page says **Question 1 of N**, then use the browser Back button or finish/abandon and return to filters as needed. After a finished quiz, **Back to filters** returns to the setup screen.

- [ ] All + all difficulties → **14** questions
- [ ] Crew + all difficulties → **8** questions
- [ ] Coxswain + all difficulties → **10** questions
- [ ] Aircrew + all difficulties → **7** questions
- [ ] All + basic only → **5** questions
- [ ] All + intermediate only → **5** questions
- [ ] All + advanced only → **4** questions
- [ ] Crew + basic only → **5** questions
- [ ] Aircrew + basic only → **2** questions
- [ ] Aircrew + advanced only → **2** questions
- [ ] Coxswain + advanced only → **4** questions
- [ ] All + all difficulties + topic **Personal flotation** → **1** question
- [ ] Coxswain + intermediate only + topic **Weather** → **1** question
- [ ] All + basic and intermediate (advanced unchecked) → **10** questions

### Empty matches

- [ ] Crew + advanced only → **0 questions match these filters.** A friendly message appears, and **Start quiz** stays disabled.
- [ ] Crew + all difficulties + topic **Communications** → **0** matches, with the same friendly message.
- [ ] Uncheck every difficulty → **0** matches, and the message asks you to select at least one difficulty level.

### Quiz, score, and review

- [ ] Start **Aircrew + basic only**. The quiz has 2 questions, and each review item is tagged Aircrew and basic.
- [ ] The two formats in that short quiz can be answered (lookout multiple choice and boat-direction matching).
- [ ] **Finish and see score** shows a score such as `Score: 2 out of 2 (100%)` when both answers are correct.
- [ ] The review lists only those 2 questions, each with the correct answer, the explanation, and `Example reference`.
- [ ] A wrong answer is marked Incorrect, and the review still shows the correct answer, explanation, and reference.
- [ ] Fill-in answers such as `Port` or `Mayday` count as correct, ignoring letter case.

### Question limit

- [ ] All + all difficulties + limit **5 questions** starts a quiz with **5** questions.
- [ ] Crew + all difficulties + limit **10 questions** starts a quiz with **8** questions, because only 8 Crew questions match.

### After the quiz

- [ ] **Back to filters** returns to the setup screen.

## After TEST PASS

Do not merge or enable GitHub Pages until this checklist passes. Pages stays off until the owner chooses to enable it. Production deploy steps are in the README.
