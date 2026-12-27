#!/usr/bin/env python3
"""Convert a Google Sheets CSV export into a quiz question JSON file.

Uses only the Python 3 standard library. See README.md for Windows commands.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

ALLOWED_TYPES = ("multiple-choice", "true-false", "fill-in", "matching")
ALLOWED_DIFFICULTIES = ("basic", "intermediate", "advanced")
REQUIRED_COLUMNS = (
    "id",
    "type",
    "prompt",
    "correctAnswer",
    "explanation",
    "difficulty",
    "qualifications",
    "topic",
)
OPTIONAL_COLUMNS = (
    "choices",
    "matchColumns",
    "reference",
    "referenceId",
    "referenceDetail",
    "imageSrc",
    "imageAlt",
    "imageCaption",
    "imageCredit",
)


def repo_root_from_script() -> Path:
    return Path(__file__).resolve().parent.parent


def split_pipe(value: str) -> list[str]:
    if value is None:
        return []
    text = str(value).strip()
    if not text:
        return []
    return [part.strip() for part in text.split("|") if part.strip()]


def parse_pairs(value: str, row_number: int, field_name: str, errors: list[str]) -> list[dict]:
    items = []
    seen = set()
    for part in split_pipe(value):
        if "=" not in part:
            errors.append(
                f"Row {row_number}: {field_name} entry {part!r} must look like value=text."
            )
            continue
        key, text = part.split("=", 1)
        key = key.strip()
        text = text.strip()
        if not key or not text:
            errors.append(
                f"Row {row_number}: {field_name} entry {part!r} needs both a value and text."
            )
            continue
        if key in seen:
            errors.append(
                f"Row {row_number}: {field_name} repeats value {key!r}."
            )
            continue
        seen.add(key)
        items.append({"value": key, "text": text})
    return items


def parse_answer_map(value: str, row_number: int, errors: list[str]) -> dict:
    mapping = {}
    for part in split_pipe(value):
        if "=" not in part:
            errors.append(
                f"Row {row_number}: matching correctAnswer entry {part!r} must look like row=column."
            )
            continue
        key, match = part.split("=", 1)
        key = key.strip()
        match = match.strip()
        if not key or not match:
            errors.append(
                f"Row {row_number}: matching correctAnswer entry {part!r} needs both sides."
            )
            continue
        if key in mapping:
            errors.append(
                f"Row {row_number}: matching correctAnswer repeats row {key!r}."
            )
            continue
        mapping[key] = match
    return mapping


def parse_true_false(value: str, row_number: int, errors: list[str]):
    text = str(value or "").strip().lower()
    if text in ("true", "t", "yes"):
        return True
    if text in ("false", "f", "no"):
        return False
    errors.append(
        f"Row {row_number}: true-false correctAnswer must be true or false."
    )
    return None


def cell(row: dict, name: str) -> str:
    value = row.get(name, "")
    if value is None:
        return ""
    return str(value).strip()


def load_reference_ids(repo_root: Path) -> set[str]:
    path = repo_root / "references" / "references.json"
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    ids = set()
    for item in data.get("references") or []:
        ref_id = str(item.get("id") or "").strip()
        if ref_id:
            ids.add(ref_id)
    return ids


def listed_question_files(repo_root: Path) -> list[Path]:
    questions_dir = repo_root / "questions"
    index_path = questions_dir / "index.json"
    files = []
    if index_path.is_file():
        try:
            index = json.loads(index_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            index = {}
        for name in index.get("files") or []:
            rel = str(name).strip()
            if not rel:
                continue
            path = Path(rel)
            if not path.is_absolute():
                path = questions_dir / path.name if path.parent == Path(".") else repo_root / path
            files.append(path)
    if questions_dir.is_dir():
        for path in sorted(questions_dir.glob("*.json")):
            if path.name == "index.json":
                continue
            if path not in files:
                files.append(path)
    return files


def existing_question_ids(repo_root: Path, output_path: Path) -> dict[str, str]:
    found = {}
    output_resolved = output_path.resolve()
    for path in listed_question_files(repo_root):
        if not path.is_file():
            continue
        if path.resolve() == output_resolved:
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        for question in data.get("questions") or []:
            question_id = str(question.get("id") or "").strip()
            if question_id and question_id not in found:
                found[question_id] = path.name
    return found


def read_csv_rows(csv_path: Path) -> tuple[list[str], list[dict]]:
    with csv_path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        if not reader.fieldnames:
            raise ValueError("The CSV file has no header row.")
        headers = [name.strip() if name else "" for name in reader.fieldnames]
        rows = []
        for raw in reader:
            cleaned = {}
            for key, value in raw.items():
                if key is None:
                    continue
                cleaned[key.strip()] = value
            rows.append(cleaned)
        return headers, rows


def convert_row(
    row: dict,
    row_number: int,
    reference_ids: set[str],
    seen_ids: dict[str, int],
    existing_ids: dict[str, str],
    repo_root: Path,
    errors: list[str],
) -> dict | None:
    start_errors = len(errors)
    question_id = cell(row, "id")
    question_type = cell(row, "type")
    prompt = cell(row, "prompt")
    explanation = cell(row, "explanation")
    difficulty = cell(row, "difficulty")
    topic = cell(row, "topic")
    qualifications = split_pipe(cell(row, "qualifications"))

    if not question_id:
        errors.append(f"Row {row_number}: id is required.")
    elif question_id in seen_ids:
        errors.append(
            f"Row {row_number}: id {question_id!r} is already used on row {seen_ids[question_id]}."
        )
    elif question_id in existing_ids:
        errors.append(
            f"Row {row_number}: id {question_id!r} is already used in {existing_ids[question_id]}."
        )
    else:
        seen_ids[question_id] = row_number

    if not prompt:
        errors.append(f"Row {row_number}: prompt is required.")
    if not explanation:
        errors.append(f"Row {row_number}: explanation is required.")
    if not topic:
        errors.append(f"Row {row_number}: topic is required.")
    if not qualifications:
        errors.append(f"Row {row_number}: qualifications is required. Separate values with |.")
    if difficulty not in ALLOWED_DIFFICULTIES:
        errors.append(
            f"Row {row_number}: difficulty must be basic, intermediate, or advanced."
        )
    if question_type not in ALLOWED_TYPES:
        errors.append(
            f"Row {row_number}: type must be multiple-choice, true-false, fill-in, or matching."
        )

    question = {
        "id": question_id,
        "type": question_type,
        "prompt": prompt,
        "explanation": explanation,
        "difficulty": difficulty,
        "qualifications": qualifications,
        "topic": topic,
    }

    if question_type == "multiple-choice":
        choices = parse_pairs(cell(row, "choices"), row_number, "choices", errors)
        correct = cell(row, "correctAnswer")
        if len(choices) < 2:
            errors.append(f"Row {row_number}: multiple-choice needs at least two choices.")
        choice_values = {item["value"] for item in choices}
        if not correct:
            errors.append(f"Row {row_number}: correctAnswer is required.")
        elif correct not in choice_values:
            errors.append(
                f"Row {row_number}: correctAnswer {correct!r} is not one of the choice values."
            )
        question["choices"] = choices
        question["correctAnswer"] = correct
    elif question_type == "true-false":
        parsed = parse_true_false(cell(row, "correctAnswer"), row_number, errors)
        if parsed is not None:
            question["correctAnswer"] = parsed
    elif question_type == "fill-in":
        answers = split_pipe(cell(row, "correctAnswer"))
        if not answers:
            errors.append(f"Row {row_number}: fill-in correctAnswer is required.")
        elif len(answers) == 1:
            question["correctAnswer"] = answers[0]
        else:
            question["correctAnswer"] = answers
    elif question_type == "matching":
        rows = parse_pairs(cell(row, "choices"), row_number, "choices", errors)
        columns = parse_pairs(cell(row, "matchColumns"), row_number, "matchColumns", errors)
        answers = parse_answer_map(cell(row, "correctAnswer"), row_number, errors)
        row_values = {item["value"] for item in rows}
        column_values = {item["value"] for item in columns}
        if len(rows) < 2:
            errors.append(f"Row {row_number}: matching needs at least two choice rows.")
        if len(columns) < 2:
            errors.append(f"Row {row_number}: matching needs at least two matchColumns.")
        if not answers:
            errors.append(f"Row {row_number}: matching correctAnswer is required.")
        for row_value in row_values:
            if row_value not in answers:
                errors.append(
                    f"Row {row_number}: matching correctAnswer is missing row {row_value!r}."
                )
        for row_value, column_value in answers.items():
            if row_value not in row_values:
                errors.append(
                    f"Row {row_number}: matching correctAnswer row {row_value!r} is not in choices."
                )
            if column_value not in column_values:
                errors.append(
                    f"Row {row_number}: matching correctAnswer column {column_value!r} is not in matchColumns."
                )
        question["choices"] = {"rows": rows, "columns": columns}
        question["correctAnswer"] = answers

    reference_id = cell(row, "referenceId")
    if reference_id:
        if reference_id not in reference_ids:
            errors.append(
                f"Row {row_number}: referenceId {reference_id!r} is not in references/references.json."
            )
        question["referenceId"] = reference_id
    reference_detail = cell(row, "referenceDetail")
    if reference_detail:
        question["referenceDetail"] = reference_detail
    legacy_reference = cell(row, "reference")
    if legacy_reference:
        question["reference"] = legacy_reference

    image_src = cell(row, "imageSrc")
    if image_src:
        image_alt = cell(row, "imageAlt")
        if not image_alt:
            errors.append(f"Row {row_number}: imageAlt is required when imageSrc is set.")
        normalized = image_src.replace("\\", "/")
        if not normalized.startswith("images/"):
            errors.append(
                f"Row {row_number}: imageSrc must be a path under images/, such as images/red-nun-buoy.svg."
            )
        else:
            image_path = (repo_root / normalized).resolve()
            images_root = (repo_root / "images").resolve()
            if images_root not in image_path.parents and image_path != images_root:
                errors.append(f"Row {row_number}: imageSrc must stay inside images/.")
            elif not image_path.is_file():
                errors.append(
                    f"Row {row_number}: image file {normalized} was not found in images/."
                )
        image = {"src": normalized, "alt": image_alt}
        caption = cell(row, "imageCaption")
        credit = cell(row, "imageCredit")
        if caption:
            image["caption"] = caption
        if credit:
            image["credit"] = credit
        question["image"] = image

    if len(errors) > start_errors:
        return None
    return question


def add_to_index(repo_root: Path, output_path: Path) -> None:
    questions_dir = repo_root / "questions"
    index_path = questions_dir / "index.json"
    try:
        relative = output_path.resolve().relative_to(questions_dir.resolve())
    except ValueError as error:
        raise ValueError("--add-to-index requires the output file to be inside questions/.") from error
    if relative.suffix.lower() != ".json" or relative.name == "index.json":
        raise ValueError("--add-to-index needs a questions JSON file other than index.json.")

    if index_path.is_file():
        index = json.loads(index_path.read_text(encoding="utf-8"))
    else:
        index = {"files": []}
    files = [str(name) for name in (index.get("files") or [])]
    entry = relative.as_posix()
    if entry not in files:
        files.append(entry)
    index["files"] = files
    index_path.write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Convert a UTF-8 CSV question sheet into trainer JSON."
    )
    parser.add_argument("csv_path", help="CSV file, such as templates/questions-template.csv")
    parser.add_argument(
        "-o",
        "--output",
        required=True,
        help="Output JSON path, such as questions/example-import.json",
    )
    parser.add_argument("--title", default="USCGA Q&A Trainer — Imported questions")
    parser.add_argument(
        "--description",
        default="EXAMPLE CONTENT. Imported practice questions. Not official USCGA policy, exam items, or manual citations.",
    )
    parser.add_argument(
        "--add-to-index",
        action="store_true",
        help="Add the output file to questions/index.json after a successful conversion.",
    )
    parser.add_argument(
        "--repo-root",
        default=str(repo_root_from_script()),
        help="Repository root. Defaults to the parent of tools/.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    repo_root = Path(args.repo_root).resolve()
    csv_path = Path(args.csv_path)
    if not csv_path.is_absolute():
        csv_path = (Path.cwd() / csv_path).resolve()
    output_path = Path(args.output)
    if not output_path.is_absolute():
        output_path = (Path.cwd() / output_path).resolve()

    errors: list[str] = []
    if not csv_path.is_file():
        print(f"CSV file not found: {csv_path}", file=sys.stderr)
        return 1

    try:
        headers, rows = read_csv_rows(csv_path)
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 1

    missing = [name for name in REQUIRED_COLUMNS if name not in headers]
    if missing:
        print(
            "Missing required column(s): " + ", ".join(missing),
            file=sys.stderr,
        )
        return 1

    unknown = [
        name
        for name in headers
        if name and name not in REQUIRED_COLUMNS and name not in OPTIONAL_COLUMNS
    ]
    if unknown:
        print(
            "Unknown column(s): " + ", ".join(unknown),
            file=sys.stderr,
        )
        return 1

    try:
        reference_ids = load_reference_ids(repo_root)
    except (OSError, json.JSONDecodeError) as error:
        print(f"Could not read references/references.json: {error}", file=sys.stderr)
        return 1

    existing_ids = existing_question_ids(repo_root, output_path)
    seen_ids: dict[str, int] = {}
    questions = []
    data_row_count = 0
    for index, row in enumerate(rows, start=2):
        if not any(cell(row, name) for name in REQUIRED_COLUMNS + OPTIONAL_COLUMNS):
            continue
        data_row_count += 1
        question = convert_row(
            row,
            index,
            reference_ids,
            seen_ids,
            existing_ids,
            repo_root,
            errors,
        )
        if question is not None:
            questions.append(question)

    if data_row_count == 0:
        errors.append("The CSV file has a header but no question rows.")

    if errors:
        for message in errors:
            print(message, file=sys.stderr)
        print("No JSON file was written.", file=sys.stderr)
        return 1

    bank = {
        "title": args.title,
        "description": args.description,
        "exampleContent": True,
        "questions": questions,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(bank, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(questions)} questions to {output_path}")

    if args.add_to_index:
        try:
            add_to_index(repo_root, output_path)
        except (OSError, ValueError, json.JSONDecodeError) as error:
            print(f"Converted the CSV, but could not update questions/index.json: {error}", file=sys.stderr)
            return 1
        print("Updated questions/index.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
