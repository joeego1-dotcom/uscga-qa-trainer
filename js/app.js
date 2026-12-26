/* USCGA Q&A Trainer — Step 1
 * Loads questions/sample.json, maps each item to SurveyJS, then shows a score
 * and a per-question review. Plain JavaScript, no build step.
 */

(function () {
  var QUESTION_BANK_URL = "questions/sample.json";
  var bank = null;

  var statusEl = document.getElementById("status");
  var surveyEl = document.getElementById("surveyContainer");
  var resultsEl = document.getElementById("results");
  var scoreLineEl = document.getElementById("scoreLine");
  var reviewListEl = document.getElementById("reviewList");
  var restartButton = document.getElementById("restartButton");

  function setStatus(message, isError) {
    statusEl.hidden = !message;
    statusEl.textContent = message || "";
    statusEl.className = isError ? "status error" : "status";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeText(value) {
    return String(value == null ? "" : value)
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function choiceText(choices, value) {
    if (!choices || !choices.length) {
      return String(value);
    }
    for (var i = 0; i < choices.length; i++) {
      if (String(choices[i].value) === String(value)) {
        return choices[i].text;
      }
    }
    return String(value);
  }

  function formatAnswer(question, answer) {
    if (answer == null || answer === "") {
      return "(no answer)";
    }

    if (question.type === "multiple-choice") {
      return choiceText(question.choices, answer);
    }

    if (question.type === "true-false") {
      return answer === true || answer === "true" ? "True" : "False";
    }

    if (question.type === "fill-in") {
      return String(answer);
    }

    if (question.type === "matching") {
      var rows = (question.choices && question.choices.rows) || [];
      var columns = (question.choices && question.choices.columns) || [];
      var parts = [];
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        var picked = answer[row.value];
        parts.push(row.text + " → " + (picked ? choiceText(columns, picked) : "(no match)"));
      }
      return parts.join("; ");
    }

    return String(answer);
  }

  function formatCorrectAnswer(question) {
    if (question.type === "fill-in") {
      var accepted = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer];
      if (accepted.length === 1) {
        return accepted[0];
      }
      return accepted[0] + " (also accepted: " + accepted.slice(1).join(", ") + ")";
    }
    return formatAnswer(question, question.correctAnswer);
  }

  function isCorrect(question, answer) {
    if (question.type === "multiple-choice") {
      return String(answer) === String(question.correctAnswer);
    }

    if (question.type === "true-false") {
      return answer === question.correctAnswer;
    }

    if (question.type === "fill-in") {
      var accepted = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer];
      var given = normalizeText(answer);
      for (var i = 0; i < accepted.length; i++) {
        if (given === normalizeText(accepted[i])) {
          return true;
        }
      }
      return false;
    }

    if (question.type === "matching") {
      if (!answer || typeof answer !== "object") {
        return false;
      }
      var expected = question.correctAnswer || {};
      var keys = Object.keys(expected);
      if (keys.length === 0) {
        return false;
      }
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        if (String(answer[key]) !== String(expected[key])) {
          return false;
        }
      }
      return true;
    }

    return false;
  }

  /* Map one bank question to a SurveyJS question object. */
  function toSurveyQuestion(question) {
    var common = {
      name: question.id,
      title: question.prompt,
      isRequired: true
    };

    if (question.type === "multiple-choice") {
      common.type = "radiogroup";
      common.choices = question.choices;
      return common;
    }

    if (question.type === "true-false") {
      common.type = "boolean";
      common.labelTrue = "True";
      common.labelFalse = "False";
      common.displayMode = "radio";
      return common;
    }

    if (question.type === "fill-in") {
      common.type = "text";
      common.placeholder = "Type your answer";
      return common;
    }

    if (question.type === "matching") {
      common.type = "matrix";
      common.rows = question.choices.rows;
      common.columns = question.choices.columns;
      common.isAllRowRequired = true;
      return common;
    }

    throw new Error("Unsupported question type: " + question.type);
  }

  function toSurveyJson(questionBank) {
    var pages = [];
    for (var i = 0; i < questionBank.questions.length; i++) {
      var question = questionBank.questions[i];
      pages.push({
        name: "page-" + question.id,
        title: "Question " + (i + 1) + " of " + questionBank.questions.length,
        elements: [toSurveyQuestion(question)]
      });
    }

    return {
      title: questionBank.title,
      description: questionBank.description,
      showTitle: false,
      showProgressBar: "top",
      showQuestionNumbers: "off",
      completeText: "Finish and see score",
      showCompletedPage: false,
      pages: pages
    };
  }

  function gradeQuiz(questionBank, answers) {
    var review = [];
    var score = 0;

    for (var i = 0; i < questionBank.questions.length; i++) {
      var question = questionBank.questions[i];
      var given = answers[question.id];
      var correct = isCorrect(question, given);
      if (correct) {
        score += 1;
      }
      review.push({
        question: question,
        given: given,
        correct: correct
      });
    }

    return { score: score, total: questionBank.questions.length, review: review };
  }

  function renderReview(result) {
    scoreLineEl.textContent =
      "Score: " + result.score + " out of " + result.total +
      " (" + Math.round((result.score / result.total) * 100) + "%)";

    var html = "";
    for (var i = 0; i < result.review.length; i++) {
      var item = result.review[i];
      var q = item.question;
      html += '<article class="review-item">';
      html += "<h3>Question " + (i + 1) + ": " + escapeHtml(q.prompt) + "</h3>";
      html +=
        '<p class="review-meta">' +
        escapeHtml(q.type) + " · " +
        escapeHtml(q.difficulty) + " · " +
        escapeHtml(q.topic) + " · " +
        escapeHtml((q.qualifications || []).join(", ")) +
        "</p>";
      html +=
        '<p class="' + (item.correct ? "mark-correct" : "mark-incorrect") + '">' +
        (item.correct ? "Correct" : "Incorrect") +
        "</p>";
      html += "<p><span class=\"review-label\">Your answer:</span> " +
        escapeHtml(formatAnswer(q, item.given)) + "</p>";
      html += "<p><span class=\"review-label\">Correct answer:</span> " +
        escapeHtml(formatCorrectAnswer(q)) + "</p>";
      html += "<p><span class=\"review-label\">Explanation:</span> " +
        escapeHtml(q.explanation) + "</p>";
      html += "<p><span class=\"review-label\">Reference:</span> " +
        escapeHtml(q.reference) + "</p>";
      html += "</article>";
    }

    reviewListEl.innerHTML = html;
    surveyEl.hidden = true;
    resultsEl.hidden = false;
    setStatus("");
  }

  function startQuiz() {
    resultsEl.hidden = true;
    surveyEl.hidden = false;
    reviewListEl.innerHTML = "";

    var survey = new Survey.Model(toSurveyJson(bank));
    survey.onComplete.add(function (sender) {
      renderReview(gradeQuiz(bank, sender.data));
    });
    survey.render(surveyEl);
    setStatus("");
  }

  function loadBank() {
    if (typeof Survey === "undefined") {
      setStatus("SurveyJS did not load. Check the network connection and reload the page.", true);
      return;
    }

    fetch(QUESTION_BANK_URL)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Could not load " + QUESTION_BANK_URL + " (HTTP " + response.status + ")");
        }
        return response.json();
      })
      .then(function (data) {
        bank = data;
        startQuiz();
      })
      .catch(function (error) {
        setStatus(
          error.message +
            ". Serve this folder with a local web server; opening index.html as a file can block fetch.",
          true
        );
      });
  }

  restartButton.addEventListener("click", function () {
    startQuiz();
    window.scrollTo(0, 0);
  });

  document.addEventListener("DOMContentLoaded", loadBank);
})();
