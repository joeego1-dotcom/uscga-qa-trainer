# Question bank schema

This document describes the question shape used by the Q&A Trainer. After migration `0005`, the quiz loads active rows from `public.questions`. `questions/sample.json` remains a public example and backup of the same 16 sample questions.

The sample bank is **example content**. It uses generic boating-safety facts and placeholder references such as `"Example: Boat Crew Handbook"`. It is not official USCGA policy, exam material, or a manual citation.

The app does not feed this JSON to SurveyJS unchanged. `js/app.js` maps each question into a SurveyJS question, then grades the answers after the quiz is finished.

## Supabase questions table

`public.questions` stores one row per question. The app maps each row back to the JSON shape below.

| Column | Notes |
| --- | --- |
| `id` | Same stable id as the sample JSON. |
| `type` | `multiple-choice`, `true-false`, `fill-in`, or `matching`. |
| `choices` | Choice list, or matching rows. |
| `match_columns` | Matching columns. Empty for other types. |
| `correct_answer` | Same value as JSON `correctAnswer`. |
| `reference_id` | Same value as JSON `referenceId`. |
| `reference_detail` | Same value as JSON `referenceDetail`. |
| `image` | Same object shape as JSON `image`. |
| `active` | `false` retires the question. Retired questions stay out of the quiz. |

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
| `qualifications` | array of strings | no | Allowed values: `"Crew"`, `"Coxswain"`, `"Aircrew"`, `"Air Observer"`, `"Copilot"`, `"First Pilot"`, `"Aircraft Commander"`, `"Instructor Pilot"`, `"Flight Examiner"`. A blank value or empty array means an All Auxiliary (general) question for every member. |
| `topic` | string | yes | Short topic label. |
| `reference` | string | no | Legacy citation string. Still shown if `referenceId` is missing or unknown. |
| `referenceId` | string | no | Must match an `id` in `references/references.json`. |
| `referenceDetail` | string | no | Optional chapter, section, or page within that reference. |
| `image` | object | no | Optional diagram or photo shown with the question. See **Question images**. |
| `images` | array | no | Optional list of image objects. Use this only when one question needs more than one picture. |

Step 2 uses `difficulty`, `qualifications`, and `topic` to filter the quiz. Step 8 also stores those fields on each saved answer so progress views can show accuracy by topic, qualification, and difficulty. Step 10 adds a Reference filter and stores `referenceId` on new saved answers. The setup screen builds its option lists from the values actually present in the question bank. A question matches a qualification when that qualification appears in its `qualifications` array. **All** skips the qualification, topic, and reference filters, so untagged general questions stay visible. **All Auxiliary (general)** selects questions with an empty qualifications array.

## Reference library

Approved references live in `references/references.json`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `exampleContent` | boolean | no | `true` when the library is sample content. |
| `references` | array | yes | One object per approved reference. |

Each reference uses:

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Stable key. Questions point here with `referenceId`. |
| `title` | string | yes | Shown in the Reference dropdown and on the review screen. |
| `edition` | string | no | Edition or version label. |
| `url` | string | no | Optional link. The review screen links the title when this is present. |
| `notes` | string | no | Short owner note. Not shown in the quiz. |
| `group` | string | no | Reference dropdown group. Current groups are General / All Auxiliary, Auxiliary, Coast Guard, FAA, NMC, and Other. |

```json
{
  "exampleContent": true,
  "references": [
    {
      "id": "example-boat-crew",
      "title": "Example: Boat Crew Handbook",
      "edition": "Sample edition",
      "notes": "Placeholder handbook for the trainer prototype. Not an official USCGA manual."
    }
  ]
}
```

How to add a real manual later:

1. Add a new object to `references/references.json` with a stable `id` and the real title.
2. Add `edition`, `url`, and `notes` if you have them.
3. Set each matching question's `referenceId` to that `id`.
4. Add `referenceDetail` for the chapter, section, or page.
5. Keep the legacy `reference` string if you want a fallback display.
6. Reload the quiz. The Reference dropdown lists titles actually used by the bank.

The app warns in the browser console if a question has an unknown `referenceId`. Questions with no valid `referenceId` appear under **Unassigned** only when at least one such question exists.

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
  "referenceId": "example-boat-crew",
  "referenceDetail": "Chapter 1, life jackets",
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

## Question images

A question may include one `image` object, or an `images` array of the same objects.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `src` | string | yes | Relative path under `images/`, such as `images/red-nun-buoy.svg`. |
| `alt` | string | yes | Short text description for people who cannot see the image. |
| `caption` | string | no | Optional caption under the image. |
| `credit` | string | no | Optional credit or source line. `source` is accepted as the same field. |

```json
{
  "id": "sample-mc-red-nun-image",
  "type": "multiple-choice",
  "prompt": "Look at the diagram. When returning from sea in the U.S. IALA-B system, where should this red nun buoy usually be kept?",
  "image": {
    "src": "images/red-nun-buoy.svg",
    "alt": "Diagram of a red cone-shaped nun buoy floating on the water",
    "caption": "Example diagram of a red nun buoy.",
    "credit": "Original sample diagram"
  },
  "choices": [
    { "value": "starboard", "text": "To starboard" },
    { "value": "port", "text": "To port" }
  ],
  "correctAnswer": "starboard",
  "explanation": "When returning from sea in the U.S. IALA-B system, red buoys are usually kept to starboard.",
  "difficulty": "advanced",
  "qualifications": ["Coxswain", "Aircrew"],
  "topic": "Aids to navigation",
  "reference": "Example reference"
}
```

How to add an image:

1. Create an original file, or a file you have the right to publish.
2. Put it in the repo `images/` folder.
3. Add an `image` object to the question with `src` and `alt`.
4. Keep the file small. Aim for under 500 KB. PNG, JPG, SVG, and WebP are fine.
5. Write alt text that describes what the picture shows, not just "image" or "diagram".
6. Reload the quiz. Click or tap the image, or focus it and press Enter, to open an in-page lightbox. Close it with the X button, Esc, or the dark backdrop.

If the file is missing, the quiz still works and shows the alt text plus a short note.

This repository is public. Question images are public in the same way as the question JSON. Do not add private photos, member information, or copyrighted pictures you cannot republish.

The app warns in the browser console if an image is missing `alt`.

## CSV template

Admins can download `templates/questions-template.csv`. The header row is:

`id,type,prompt,choices,matchColumns,correctAnswer,explanation,difficulty,qualifications,topic,referenceId,referenceDetail,imageSrc,imageAlt,imageCaption,imageCredit`

Conventions:

- One question per row. Keep the header.
- Lists use `|`, for example `Crew|Coxswain`, `Instructor Pilot|Flight Examiner`, or `port|the port side`.
- Leave `qualifications` blank for an All Auxiliary (general) question. A blank value imports as an empty array.
- Multiple-choice `choices` use `value=Choice text|value=Choice text`. `correctAnswer` is the choice `value`.
- True/false `correctAnswer` is `true` or `false`. Leave `choices` and `matchColumns` empty.
- Fill-in `correctAnswer` is one accepted answer, or several separated by `|`.
- Matching `choices` holds the left items, `matchColumns` holds the right items, and `correctAnswer` uses `left=right|left=right`.
- `referenceId` must match an `id` in `references/references.json`, or stay empty.
- Image questions fill `imageSrc` and `imageAlt`. Caption and credit are optional.

JSON export uses the question fields above plus `active`. CSV export uses this template format. A CSV round trip can update question text, but retired questions stay retired because the CSV has no `active` column.

## Filtering and scoring in Step 2

- The quiz includes only questions that match the selected qualification, difficulty levels, and topic.
- An optional question limit shuffles the matching questions first, then keeps that many items.
- Each presented question is worth 1 point.
- The score and review cover only the questions that were presented.
- The review lists the given answer, the correct answer, the explanation, and the reference.
- Answers are graded in the browser. Nothing is saved yet.
- Step 3 adds a Google sign-in screen before the filters.
- Step 4 checks the signed-in user's `members` allowlist row before the filters. The question JSON files remain public by design for the pilot.
- Step 5 stores each finished quiz as a `quiz_attempts` row. Each saved answer keeps `id`, `correct`, and `given`. Later image questions can add optional keys without changing that shape.
- Step 6 shows an optional question image in the quiz and again on the review screen. Saved attempts still store only the answer fields.
