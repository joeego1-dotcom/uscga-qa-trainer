# Question bank schema

This document describes the JSON files that the Q&A Trainer loads. Step 1 uses `questions/sample.json`.

The sample bank is **example content**. It uses generic boating-safety facts and placeholder references such as `"Example reference"`. It is not official USCGA policy, exam material, or a manual citation.

The app does not feed this JSON to SurveyJS unchanged. `js/app.js` maps each question into a SurveyJS question, then grades the answers after the quiz is finished.

## Bank file

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `title` | string | yes | Shown as the quiz title. |
| `description` | string | no | Shown under the title. Use this to mark example content. |
| `exampleContent` | boolean | no | `true` for sample or placeholder banks. |
| `questions` | array | yes | One object per question, in quiz order. |

## Question fields

Every question uses these fields:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Unique, stable key. Used as the SurveyJS question name. |
| `type` | string | yes | One of: `multiple-choice`, `true-false`, `fill-in`, `matching`. |
| `prompt` | string | yes | The question text. |
| `choices` | array or object | when relevant | See the type notes below. Omit for `true-false` and `fill-in`. |
| `correctAnswer` | varies | yes | See the type notes below. |
| `explanation` | string | yes | Shown on the review screen after the quiz. |
| `difficulty` | string | yes | `basic`, `intermediate`, or `advanced`. |
| `qualifications` | array of strings | yes | Example values: `"Crew"`, `"Coxswain"`, `"Aircrew"`. |
| `topic` | string | yes | Short topic label. |
| `reference` | string | yes | Short citation or URL. Sample items use `"Example reference"`. |

`difficulty`, `qualifications`, `topic`, and `reference` are stored now so later steps can filter and review questions. Step 1 shows them on the review screen and does not filter by them yet.

## Types

### `multiple-choice`

SurveyJS mapping: `radiogroup`.

- `choices`: array of `{ "value": "...", "text": "..." }`
- `correctAnswer`: the `value` of the correct choice

```json
{
  "id": "sample-mc-pfd",
  "type": "multiple-choice",
  "prompt": "On a typical recreational boat, what should every person wear while the boat is underway?",
  "choices": [
    { "value": "pfd", "text": "A properly fitted personal flotation device (life jacket)" },
    { "value": "hat", "text": "A baseball cap only" }
  ],
  "correctAnswer": "pfd",
  "explanation": "A properly fitted life jacket helps keep a person afloat if they fall overboard.",
  "difficulty": "basic",
  "qualifications": ["Crew"],
  "topic": "Personal flotation",
  "reference": "Example reference"
}
```

### `true-false`

SurveyJS mapping: `boolean` with True / False labels.

- `choices`: omit
- `correctAnswer`: `true` or `false`

### `fill-in`

SurveyJS mapping: `text`.

- `choices`: omit
- `correctAnswer`: a string, or an array of accepted strings

Grading trims extra spaces, ignores letter case, and accepts any listed answer.

```json
{
  "id": "sample-fill-port",
  "type": "fill-in",
  "prompt": "When you face the bow (front) of a boat, the left side is called the ____.",
  "correctAnswer": ["port", "the port side", "port side"],
  "explanation": "Facing forward, the left side is port and the right side is starboard.",
  "difficulty": "intermediate",
  "qualifications": ["Crew", "Coxswain"],
  "topic": "Boat terminology",
  "reference": "Example reference"
}
```

### `matching`

SurveyJS mapping: `matrix` (one choice per row).

- `choices.rows`: items to match, each `{ "value": "...", "text": "..." }`
- `choices.columns`: possible matches, each `{ "value": "...", "text": "..." }`
- `correctAnswer`: object whose keys are row `value`s and whose values are column `value`s

A matching question is correct only when every row is matched correctly.

```json
{
  "id": "sample-match-lights",
  "type": "matching",
  "prompt": "Match each navigation light to its usual color on a typical power-driven recreational boat.",
  "choices": {
    "rows": [
      { "value": "port", "text": "Port sidelight" },
      { "value": "starboard", "text": "Starboard sidelight" }
    ],
    "columns": [
      { "value": "red", "text": "Red" },
      { "value": "green", "text": "Green" }
    ]
  },
  "correctAnswer": {
    "port": "red",
    "starboard": "green"
  },
  "explanation": "A common arrangement is red on port and green on starboard.",
  "difficulty": "intermediate",
  "qualifications": ["Crew", "Coxswain", "Aircrew"],
  "topic": "Navigation lights",
  "reference": "Example reference"
}
```

## Scoring in Step 1

- Each question is worth 1 point.
- The review lists the given answer, the correct answer, the explanation, and the reference.
- Answers are graded in the browser. Nothing is saved yet.
