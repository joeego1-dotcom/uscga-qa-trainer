/* Missed-question hold for regular quizzes.
 * A question stays out of a regular quiz until, after its latest miss,
 * the member has finished at least 2 counted quizzes totaling at least 20 answers.
 * Counted quizzes are regular quizzes and weekly challenges.
 * Practice past misses and challenge-practice quizzes do not count toward that release.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.UscgaMissHold = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function attemptTime(attempt) {
    var time = new Date((attempt && attempt.completed_at) || 0).getTime();
    return isNaN(time) ? 0 : time;
  }

  function sortedAttempts(attempts) {
    return (attempts || []).slice().sort(function (a, b) {
      var diff = attemptTime(a) - attemptTime(b);
      if (diff !== 0) {
        return diff;
      }
      return String((a && a.id) || "").localeCompare(String((b && b.id) || ""));
    });
  }

  function attemptKind(attempt) {
    if (attempt && attempt.quiz_kind) {
      return attempt.quiz_kind;
    }
    if (attempt && attempt.filters && attempt.filters.mode === "review") {
      return "practice-misses";
    }
    if (attempt && attempt.filters && attempt.filters.mode === "challenge") {
      return attempt.filters.practice ? "challenge-practice" : "challenge";
    }
    return "regular";
  }

  function isReviewAttempt(attempt) {
    var kind = attemptKind(attempt);
    return kind === "practice-misses" || kind === "challenge-practice";
  }

  function answeredCount(attempt) {
    var answers = attempt && Array.isArray(attempt.answers) ? attempt.answers : null;
    var count = 0;
    var i;
    if (!answers) {
      return Number((attempt && attempt.question_count) || 0);
    }
    for (i = 0; i < answers.length; i++) {
      if (answers[i] && answers[i].id) {
        count += 1;
      }
    }
    return count;
  }

  function heldQuestionIds(attempts) {
    var sorted = sortedAttempts(attempts);
    var lastMissIndex = {};
    var held = [];
    var i;
    var j;
    for (i = 0; i < sorted.length; i++) {
      var answers = Array.isArray(sorted[i].answers) ? sorted[i].answers : [];
      for (j = 0; j < answers.length; j++) {
        var answer = answers[j] || {};
        if (answer.id && answer.correct === false) {
          lastMissIndex[answer.id] = i;
        }
      }
    }
    Object.keys(lastMissIndex).forEach(function (id) {
      var laterQuizzes = 0;
      var laterAnswers = 0;
      for (i = lastMissIndex[id] + 1; i < sorted.length; i++) {
        if (isReviewAttempt(sorted[i])) {
          continue;
        }
        laterQuizzes += 1;
        laterAnswers += answeredCount(sorted[i]);
      }
      if (laterQuizzes < 2 || laterAnswers < 20) {
        held.push(id);
      }
    });
    held.sort();
    return held;
  }

  return {
    answeredCount: answeredCount,
    attemptKind: attemptKind,
    heldQuestionIds: heldQuestionIds
  };
});
