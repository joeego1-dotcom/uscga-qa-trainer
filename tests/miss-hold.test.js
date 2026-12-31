const assert = require("assert");
const hold = require("../js/miss-hold.js");

function answers(count, missIds) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    rows.push({ id: "q" + (i + 1), correct: true });
  }
  (missIds || []).forEach(function (id, index) {
    if (index < rows.length) {
      rows[index] = { id: id, correct: false };
    } else {
      rows.push({ id: id, correct: false });
    }
  });
  return rows;
}

function attempt(id, completedAt, count, missIds, mode) {
  return {
    id: id,
    completed_at: completedAt,
    question_count: count,
    filters: mode ? { mode: mode } : {},
    answers: answers(count, missIds),
  };
}

const miss = attempt("a1", "2026-01-01T00:00:00Z", 5, ["held-q"]);
const quiz2 = attempt("a2", "2026-01-02T00:00:00Z", 5, []);
const quiz3 = attempt("a3", "2026-01-03T00:00:00Z", 5, []);
const quiz4 = attempt("a4", "2026-01-04T00:00:00Z", 10, []);

assert.deepStrictEqual(hold.heldQuestionIds([]), []);
assert.deepStrictEqual(hold.heldQuestionIds([miss]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, quiz2, quiz3]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, quiz2, quiz3, quiz4]), []);

const remiss = attempt("a5", "2026-01-05T00:00:00Z", 5, ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, quiz2, quiz3, quiz4, remiss]), ["held-q"]);

const reviewA = attempt("r1", "2026-01-02T00:00:00Z", 10, [], "review");
const reviewB = attempt("r2", "2026-01-03T00:00:00Z", 10, [], "review");
const regularA = attempt("g1", "2026-01-04T00:00:00Z", 10, []);
const regularB = attempt("g2", "2026-01-05T00:00:00Z", 10, []);
assert.deepStrictEqual(hold.heldQuestionIds([miss, reviewA]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, reviewA, reviewB]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, reviewA, reviewB, regularA]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, reviewA, reviewB, regularA, regularB]), []);

const oneLong = attempt("long", "2026-01-02T00:00:00Z", 20, []);
assert.deepStrictEqual(hold.heldQuestionIds([miss, oneLong]), ["held-q"]);

function challengeAttempt(id, completedAt, count, kind) {
  return {
    id: id,
    completed_at: completedAt,
    question_count: count,
    quiz_kind: kind,
    filters: { mode: kind === "challenge-practice" ? "challenge" : "challenge", practice: kind === "challenge-practice" },
    answers: answers(count, []),
  };
}

const challengeA = challengeAttempt("c1", "2026-01-02T00:00:00Z", 10, "challenge");
const challengeB = challengeAttempt("c2", "2026-01-03T00:00:00Z", 10, "challenge");
const practiceChallenge = challengeAttempt("c3", "2026-01-02T00:00:00Z", 20, "challenge-practice");
assert.deepStrictEqual(hold.heldQuestionIds([miss, challengeA]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, challengeA, challengeB]), []);
assert.deepStrictEqual(hold.heldQuestionIds([miss, practiceChallenge]), ["held-q"]);
assert.deepStrictEqual(hold.heldQuestionIds([miss, practiceChallenge, challengeA, regularA]), []);
assert.strictEqual(hold.attemptKind({ filters: { mode: "review" } }), "practice-misses");
assert.strictEqual(hold.attemptKind({ quiz_kind: "challenge" }), "challenge");

console.log("miss-hold tests passed");
