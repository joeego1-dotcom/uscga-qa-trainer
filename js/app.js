/* USCGA Q&A Trainer — Step 2
 * Loads questions/sample.json, lets the user filter by qualification,
 * difficulty, and topic, then runs a SurveyJS quiz on the matching items.
 */

(function () {
  var QUESTION_BANK_URL = "questions/sample.json";
  var DIFFICULTY_ORDER = ["basic", "intermediate", "advanced"];
  var bank = null;
  var activeQuestions = [];

  var statusEl = document.getElementById("status");
  var setupEl = document.getElementById("setup");
  var surveyEl = document.getElementById("surveyContainer");
  var resultsEl = document.getElementById("results");
  var scoreLineEl = document.getElementById("scoreLine");
  var reviewListEl = document.getElementById("reviewList");
  var restartButton = document.getElementById("restartButton");
  var filterForm = document.getElementById("filterForm");
  var qualificationOptionsEl = document.getElementById("qualificationOptions");
  var difficultyOptionsEl = document.getElementById("difficultyOptions");
  var topicSelect = document.getElementById("topicSelect");
  var limitSelect = document.getElementById("limitSelect");
  var matchCountEl = document.getElementById("matchCount");
  var emptyMessageEl = document.getElementById("emptyMessage");
  var startButton = document.getElementById("startButton");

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

  function uniqueValues(list) {
    var seen = {};
    var values = [];
    for (var i = 0; i < list.length; i++) {
      var value = list[i];
      if (value && !seen[value]) {
        seen[value] = true;
        values.push(value);
      }
    }
    return values;
  }

  function collectQualifications(questions) {
    var values = [];
    for (var i = 0; i < questions.length; i++) {
      var quals = questions[i].qualifications || [];
      for (var j = 0; j < quals.length; j++) {
        values.push(quals[j]);
      }
    }
    return uniqueValues(values).sort();
  }

  function collectDifficulties(questions) {
    var raw = [];
    for (var i = 0; i < questions.length; i++) {
      raw.push(questions[i].difficulty);
    }
    var values = uniqueValues(raw);
    values.sort(function (a, b) {
      var aIndex = DIFFICULTY_ORDER.indexOf(a);
      var bIndex = DIFFICULTY_ORDER.indexOf(b);
      if (aIndex === -1) {
        aIndex = DIFFICULTY_ORDER.length;
      }
      if (bIndex === -1) {
        bIndex = DIFFICULTY_ORDER.length;
      }
      if (aIndex !== bIndex) {
        return aIndex - bIndex;
      }
      return String(a).localeCompare(String(b));
    });
    return values;
  }

  function collectTopics(questions) {
    var raw = [];
    for (var i = 0; i < questions.length; i++) {
      raw.push(questions[i].topic);
    }
    return uniqueValues(raw).sort();
  }

  function addRadio(container, name, value, label, checked) {
    var id = name + "-" + value.replace(/\s+/g, "-");
    var wrapper = document.createElement("label");
    wrapper.setAttribute("for", id);
    var input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.id = id;
    input.value = value;
    input.checked = checked;
    wrapper.appendChild(input);
    wrapper.appendChild(document.createTextNode(label));
    container.appendChild(wrapper);
  }

  function addCheckbox(container, name, value, label, checked) {
    var id = name + "-" + value.replace(/\s+/g, "-");
    var wrapper = document.createElement("label");
    wrapper.setAttribute("for", id);
    var input = document.createElement("input");
    input.type = "checkbox";
    input.name = name;
    input.id = id;
    input.value = value;
    input.checked = checked;
    wrapper.appendChild(input);
    wrapper.appendChild(document.createTextNode(label));
    container.appendChild(wrapper);
  }

  function addOption(select, value, label) {
    var option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function buildFilterControls() {
    var questions = bank.questions || [];
    qualificationOptionsEl.innerHTML = "";
    difficultyOptionsEl.innerHTML = "";
    topicSelect.innerHTML = "";

    addRadio(qualificationOptionsEl, "qualification", "All", "All", true);
    collectQualifications(questions).forEach(function (qualification) {
      addRadio(qualificationOptionsEl, "qualification", qualification, qualification, false);
    });

    collectDifficulties(questions).forEach(function (difficulty) {
      addCheckbox(difficultyOptionsEl, "difficulty", difficulty, difficulty, true);
    });

    addOption(topicSelect, "All", "All topics");
    collectTopics(questions).forEach(function (topic) {
      addOption(topicSelect, topic, topic);
    });
  }

  function selectedQualification() {
    var checked = filterForm.querySelector('input[name="qualification"]:checked');
    return checked ? checked.value : "All";
  }

  function selectedDifficulties() {
    var boxes = filterForm.querySelectorAll('input[name="difficulty"]:checked');
    var values = [];
    for (var i = 0; i < boxes.length; i++) {
      values.push(boxes[i].value);
    }
    return values;
  }

  function questionMatches(question, qualification, difficulties, topic) {
    var quals = question.qualifications || [];
    var qualificationOk = qualification === "All" || quals.indexOf(qualification) !== -1;
    var difficultyOk = difficulties.indexOf(question.difficulty) !== -1;
    var topicOk = topic === "All" || question.topic === topic;
    return qualificationOk && difficultyOk && topicOk;
  }

  function matchingQuestions() {
    var qualification = selectedQualification();
    var difficulties = selectedDifficulties();
    var topic = topicSelect.value || "All";
    var matches = [];
    var questions = bank.questions || [];

    for (var i = 0; i < questions.length; i++) {
      if (questionMatches(questions[i], qualification, difficulties, topic)) {
        matches.push(questions[i]);
      }
    }
    return matches;
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function applyLimit(questions) {
    var limitValue = limitSelect.value;
    if (limitValue === "all") {
      return questions.slice();
    }
    var limit = parseInt(limitValue, 10);
    if (!limit || questions.length <= limit) {
      return questions.slice();
    }
    return shuffle(questions).slice(0, limit);
  }

  function updateMatchSummary() {
    var difficulties = selectedDifficulties();
    var matches = matchingQuestions();
    var count = matches.length;

    if (difficulties.length === 0) {
      matchCountEl.textContent = "0 questions match these filters.";
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent =
        "Select at least one difficulty level. Then choose filters that match at least one sample question.";
      startButton.disabled = true;
      return;
    }

    matchCountEl.textContent =
      count + (count === 1 ? " question matches" : " questions match") + " these filters.";

    if (count === 0) {
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent =
        "No sample questions match those filters. Try All qualifications, another difficulty, or All topics.";
      startButton.disabled = true;
    } else {
      emptyMessageEl.hidden = true;
      emptyMessageEl.textContent = "";
      startButton.disabled = false;
    }
  }

  function showSetup() {
    resultsEl.hidden = true;
    surveyEl.hidden = true;
    surveyEl.innerHTML = "";
    setupEl.hidden = false;
    updateMatchSummary();
    setStatus("");
    window.scrollTo(0, 0);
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

  function toSurveyJson(questions) {
    var pages = [];
    for (var i = 0; i < questions.length; i++) {
      var question = questions[i];
      pages.push({
        name: "page-" + question.id,
        title: "Question " + (i + 1) + " of " + questions.length,
        elements: [toSurveyQuestion(question)]
      });
    }

    return {
      title: bank.title,
      description: bank.description,
      showTitle: false,
      showProgressBar: "top",
      showQuestionNumbers: "off",
      completeText: "Finish and see score",
      showCompletedPage: false,
      pages: pages
    };
  }

  function gradeQuiz(questions, answers) {
    var review = [];
    var score = 0;

    for (var i = 0; i < questions.length; i++) {
      var question = questions[i];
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

    return { score: score, total: questions.length, review: review };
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
    setupEl.hidden = true;
    surveyEl.hidden = true;
    resultsEl.hidden = false;
    setStatus("");
    window.scrollTo(0, 0);
  }

  function startQuiz() {
    var matches = matchingQuestions();
    if (matches.length === 0) {
      updateMatchSummary();
      return;
    }

    activeQuestions = applyLimit(matches);
    resultsEl.hidden = true;
    setupEl.hidden = true;
    surveyEl.hidden = false;
    reviewListEl.innerHTML = "";

    var survey = new Survey.Model(toSurveyJson(activeQuestions));
    survey.onComplete.add(function (sender) {
      renderReview(gradeQuiz(activeQuestions, sender.data));
    });
    survey.render(surveyEl);
    setStatus("");
    window.scrollTo(0, 0);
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
        buildFilterControls();
        showSetup();
      })
      .catch(function (error) {
        setStatus(
          error.message +
            ". Serve this folder with a local web server; opening index.html as a file can block fetch.",
          true
        );
      });
  }

  filterForm.addEventListener("change", updateMatchSummary);
  filterForm.addEventListener("submit", function (event) {
    event.preventDefault();
    startQuiz();
  });

  restartButton.addEventListener("click", function () {
    showSetup();
  });

  document.addEventListener("DOMContentLoaded", loadBank);
})();
