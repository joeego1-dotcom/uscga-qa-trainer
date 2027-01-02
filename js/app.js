/* USCGA Q&A Trainer — Step 16
 * Google sign-in, members allowlist, access requests, SurveyJS quiz,
 * saved attempts, question images, progress views, compact tabs,
 * a reference filter, questions stored in Supabase, admin CSV
 * upload plus JSON/CSV export, hostname-based TEST/PROD config,
 * SAR Trainer link click tracking, missed-question review, and admin insights.
 */

(function () {
  var QUESTION_BANK_URL = "questions/sample.json";
  var REFERENCES_URL = "references/references.json";
  var UNASSIGNED_REFERENCE = "unassigned";
  var DIFFICULTY_ORDER = ["basic", "intermediate", "advanced"];
  var STUB_STORAGE_KEY = "uscga-qa-trainer-auth-stub";
  var STUB_ATTEMPTS_KEY = "uscga-qa-trainer-stub-attempts";
  var STUB_REQUESTS_KEY = "uscga-qa-trainer-stub-requests";
  var STUB_ADMIN_PROGRESS_KEY = "uscga-qa-trainer-stub-admin-progress";
  var STUB_QUESTIONS_KEY = "uscga-qa-trainer-stub-questions";
  var STUB_LINK_CLICKS_KEY = "uscga-qa-trainer-stub-link-clicks";
  var STUB_DISPUTES_KEY = "uscga-qa-trainer-stub-disputes";
  var currentSetupView = "quiz";
  var returnSetupView = "quiz";
  var EXTERNAL_TRAINERS = [
    {
      key: "sar-trainer",
      label: "SAR Trainer",
      url: "https://nationaluscgsar.netlify.app/"
    }
  ];
  var recentAttemptsCache = [];
  var attemptsExpanded = false;
  var pendingRequestCount = 0;
  var INACTIVE_MESSAGE = "Your account isn't on the USCGA member allowlist. Contact your admin.";
  var ALLOWED_QUALIFICATIONS = [
    "Crew",
    "Coxswain",
    "Aircrew",
    "Air Observer",
    "Copilot",
    "First Pilot",
    "Aircraft Commander",
    "Instructor Pilot",
    "Flight Examiner"
  ];
  var GENERAL_QUALIFICATION_FILTER = "general";
  var CHALLENGE_TRACKS = ["general", "surface", "aviation"];
  var bank = null;
  var referenceLibrary = [];
  var activeQuestions = [];
  var supabaseClient = null;
  var currentUser = null;
  var currentMember = null;
  var bankLoaded = false;
  var bankLoading = false;
  var allowlistChecking = false;
  var signOutMessage = "";
  var quizStartedAt = null;
  var activeFilters = null;
  var currentSurvey = null;
  var missedQuestionIds = [];
  var heldQuestionIds = [];
  var holdNoteEl = document.getElementById("holdNote");
  var quizHoldNoteEl = document.getElementById("quizHoldNote");
  var myHoldCountEl = document.getElementById("myHoldCount");
  var reviewMissedButton = document.getElementById("reviewMissedButton");
  var pastMissesHelpEl = document.getElementById("pastMissesHelp");
  var myMissedCountEl = document.getElementById("myMissedCount");
  var lastQuizResult = null;
  var resultsReviewMode = "";
  var resultsReviewMissedButton = document.getElementById("resultsReviewMissedButton");
  var resultsReviewAllButton = document.getElementById("resultsReviewAllButton");

  var statusEl = document.getElementById("status");
  var setupEl = document.getElementById("setup");
  var surveyEl = document.getElementById("surveyContainer");
  var resultsEl = document.getElementById("results");
  var scoreLineEl = document.getElementById("scoreLine");
  var reviewListEl = document.getElementById("reviewList");
  var restartButton = document.getElementById("restartButton");
  var filterForm = document.getElementById("filterForm");
  var qualificationSelect = document.getElementById("qualificationSelect");
  var difficultyOptionsEl = document.getElementById("difficultyOptions");
  var difficultySummaryEl = document.getElementById("difficultySummary");
  var difficultyDetailsEl = document.getElementById("difficultyDetails");
  var setupTabsEl = document.getElementById("setupTabs");
  var tabChallengesEl = document.getElementById("tabChallenges");
  var tabProgressEl = document.getElementById("tabProgress");
  var tabAdminEl = document.getElementById("tabAdmin");
  var panelQuizEl = document.getElementById("panelQuiz");
  var panelChallengesEl = document.getElementById("panelChallenges");
  var panelProgressEl = document.getElementById("panelProgress");
  var panelAdminEl = document.getElementById("panelAdmin");
  var sarTrainerLinkEl = document.getElementById("sarTrainerLink");
  var resetFiltersButton = document.getElementById("resetFiltersButton");
  var attemptsMoreButton = document.getElementById("attemptsMoreButton");
  var topicSelect = document.getElementById("topicSelect");
  var referenceDetailsEl = document.getElementById("referenceDetails");
  var referenceSummaryEl = document.getElementById("referenceSummary");
  var referenceOptionsEl = document.getElementById("referenceOptions");
  var sectionFilterEl = document.getElementById("sectionFilter");
  var REFERENCE_GROUP_ORDER = ["General / All Auxiliary", "Auxiliary", "Coast Guard", "FAA", "NMC", "Other"];
  var limitSelect = document.getElementById("limitSelect");
  var matchCountEl = document.getElementById("matchCount");
  var emptyMessageEl = document.getElementById("emptyMessage");
  var bankNoticeEl = document.getElementById("bankNotice");
  var startButton = document.getElementById("startButton");
  var signInEl = document.getElementById("signIn");
  var signInButton = document.getElementById("signInButton");
  var signOutButton = document.getElementById("signOutButton");
  var authBarEl = document.getElementById("authBar");
  var authEmailEl = document.getElementById("authEmail");
  var authErrorEl = document.getElementById("authError");
  var saveStatusEl = document.getElementById("saveStatus");
  var recentAttemptsNoteEl = document.getElementById("recentAttemptsNote");
  var recentAttemptsListEl = document.getElementById("recentAttemptsList");
  var imageLightboxEl = document.getElementById("imageLightbox");
  var imageLightboxImgEl = document.getElementById("imageLightboxImg");
  var imageLightboxCaptionEl = document.getElementById("imageLightboxCaption");
  var imageLightboxCloseEl = document.getElementById("imageLightboxClose");
  var lightboxOpener = null;
  var accessGateEl = document.getElementById("accessGate");
  var accessGateMessageEl = document.getElementById("accessGateMessage");
  var accessEmailLineEl = document.getElementById("accessEmailLine");
  var accessRequestForm = document.getElementById("accessRequestForm");
  var accessFullNameEl = document.getElementById("accessFullName");
  var accessMemberIdEl = document.getElementById("accessMemberId");
  var accessFlotillaEl = document.getElementById("accessFlotilla");
  var accessNoteEl = document.getElementById("accessNote");
  var accessFormErrorEl = document.getElementById("accessFormError");
  var adminRequestsEl = document.getElementById("adminRequests");
  var adminRequestsTitleEl = document.getElementById("adminRequestsTitle");
  var adminRequestsNoteEl = document.getElementById("adminRequestsNote");
  var adminRequestsListEl = document.getElementById("adminRequestsList");
  var myProgressNoteEl = document.getElementById("myProgressNote");
  var myProgressBodyEl = document.getElementById("myProgressBody");
  var myLinkClicksEl = document.getElementById("myLinkClicks");
  var externalTrainerLinksEl = document.getElementById("sarTrainerLink");
  var adminLinkClicksEl = document.getElementById("adminLinkClicks");
  var adminLinkClicksNoteEl = document.getElementById("adminLinkClicksNote");
  var adminProgressEl = document.getElementById("adminProgress");
  var adminProgressNoteEl = document.getElementById("adminProgressNote");
  var adminProgressListEl = document.getElementById("adminProgressList");
  var adminQuestionsEl = document.getElementById("adminQuestions");
  var adminQuestionsTitleEl = document.getElementById("adminQuestionsTitle");
  var adminQuestionsNoteEl = document.getElementById("adminQuestionsNote");
  var adminQuestionsListEl = document.getElementById("adminQuestionsList");
  var adminTabRequestsEl = document.getElementById("adminTabRequests");
  var adminTabProgressEl = document.getElementById("adminTabProgress");
  var adminTabQuestionsEl = document.getElementById("adminTabQuestions");
  var adminTabInsightsEl = document.getElementById("adminTabInsights");
  var adminTabDisputesEl = document.getElementById("adminTabDisputes");
  var adminInsightsEl = document.getElementById("adminInsights");
  var adminDisputesEl = document.getElementById("adminDisputes");
  var adminDisputesTitleEl = document.getElementById("adminDisputesTitle");
  var adminDisputesNoteEl = document.getElementById("adminDisputesNote");
  var adminDisputesListEl = document.getElementById("adminDisputesList");
  var disputeShowResolvedEl = document.getElementById("disputeShowResolved");
  var openDisputeQuestionIds = {};
  var lastAttemptId = null;
  var disputeEditorReturn = false;
  var openDisputeCount = 0;
  var adminDisputeRows = [];
  var adminInsightsNoteEl = document.getElementById("adminInsightsNote");
  var adminMissedQuestionsEl = document.getElementById("adminMissedQuestions");
  var adminInactiveMembersEl = document.getElementById("adminInactiveMembers");
  var insightQuestionRows = [];
  var insightSortKey = "pctWrong";
  var insightSortDir = "desc";
  var insightAttempts = [];
  var insightMembers = [];
  var insightClicks = [];
  var questionEditorEl = document.getElementById("questionEditor");
  var questionEditorErrorEl = document.getElementById("questionEditorError");
  var questionEditorTitleEl = document.getElementById("questionEditorTitle");
  var adminQuestionRows = [];
  var adminQuestionVisibleCount = 50;
  var editingQuestionId = null;
  var questionsLoadError = "";
  var csvPreviewRecords = [];
  var csvPreviewItems = [];
  var csvPreviewTableVisible = false;
  var activeChallenge = null;
  var challengeWeekRows = [];
  var challengeAttemptsCache = [];
  var STUB_CHALLENGES_KEY = "uscga-qa-trainer-stub-challenges";
  var IMPORT_BATCH_SIZE = 25;
  var QUESTION_TYPES = ["multiple-choice", "true-false", "fill-in", "matching"];

  function setStatus(message, isError) {
    statusEl.hidden = !message;
    statusEl.textContent = message || "";
    statusEl.className = isError ? "status error" : "status";
  }

  function formatQuestionQualifications(qualifications) {
    var values = qualifications || [];
    return values.length ? values.join(", ") : "All Auxiliary (general)";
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

  function customDropdowns() {
    return document.querySelectorAll("details.compact-details");
  }

  function syncDropdownExpanded(details) {
    var summary = details.querySelector("summary");
    if (summary) {
      summary.setAttribute("aria-expanded", details.open ? "true" : "false");
    }
  }

  function closeCustomDropdowns(except) {
    var list = customDropdowns();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i] !== except && list[i].open) {
        list[i].open = false;
      }
      syncDropdownExpanded(list[i]);
    }
  }

  function dropdownContains(details, node) {
    return !!(details && node && details.contains(node));
  }

  function updateDifficultySummary() {
    var selected = selectedDifficulties();
    if (!selected.length) {
      difficultySummaryEl.textContent = "None selected";
      return;
    }
    if (selected.length === collectDifficulties((bank && bank.questions) || []).length) {
      difficultySummaryEl.textContent = "All difficulties";
      return;
    }
    difficultySummaryEl.textContent = selected.join(", ");
  }

  function findReference(referenceId) {
    var i;
    for (i = 0; i < referenceLibrary.length; i++) {
      if (referenceLibrary[i].id === referenceId) {
        return referenceLibrary[i];
      }
    }
    return null;
  }

  function questionReferenceId(question) {
    if (question && question.referenceId && findReference(question.referenceId)) {
      return question.referenceId;
    }
    return UNASSIGNED_REFERENCE;
  }

  function usedReferenceOptions(questions) {
    var counts = {};
    var options = [];
    var unassignedCount = 0;
    var i;
    for (i = 0; i < questions.length; i++) {
      var refId = questionReferenceId(questions[i]);
      if (refId === UNASSIGNED_REFERENCE) {
        unassignedCount += 1;
        continue;
      }
      counts[refId] = (counts[refId] || 0) + 1;
    }
    Object.keys(counts).forEach(function (refId) {
      var ref = findReference(refId);
      if (ref) {
        options.push({
          id: ref.id,
          title: ref.title || ref.id,
          group: referenceGroupName(ref),
          count: counts[refId]
        });
      }
    });
    options.sort(function (a, b) {
      var groupDiff = referenceGroupRank(a.group) - referenceGroupRank(b.group);
      if (groupDiff !== 0) {
        return groupDiff;
      }
      return String(a.title || a.id).localeCompare(String(b.title || b.id));
    });
    return { options: options, unassignedCount: unassignedCount };
  }

  function referenceGroupName(ref) {
    var group = ref && ref.group ? String(ref.group).trim() : "";
    return group || "Other";
  }

  function referenceGroupRank(group) {
    var index = REFERENCE_GROUP_ORDER.indexOf(group);
    return index === -1 ? REFERENCE_GROUP_ORDER.length : index;
  }

  function selectedReferencesFrom(container, name) {
    if (!container) {
      return [];
    }
    var boxes = container.querySelectorAll('input[name="' + name + '"]:checked');
    var values = [];
    var i;
    for (i = 0; i < boxes.length; i++) {
      values.push(boxes[i].value);
    }
    return values;
  }

  function selectedReferences() {
    return selectedReferencesFrom(referenceOptionsEl, "reference");
  }

  function updateReferenceSummaryFor(summaryEl, selected) {
    if (!summaryEl) {
      return;
    }
    if (!selected.length) {
      summaryEl.textContent = "All references";
      return;
    }
    if (selected.length === 1) {
      var only = selected[0];
      if (only === UNASSIGNED_REFERENCE) {
        summaryEl.textContent = "Unassigned";
        return;
      }
      var ref = findReference(only);
      summaryEl.textContent = ref ? (ref.title || ref.id) : only;
      return;
    }
    summaryEl.textContent = selected.length + " references";
  }

  function updateReferenceSummary() {
    updateReferenceSummaryFor(referenceSummaryEl, selectedReferences());
  }

  function renderReferenceChoices(container, questions, checkboxName, previous) {
    var used;
    var currentGroup = "";
    var checked = {};
    if (!container) {
      return;
    }
    (previous || []).forEach(function (id) {
      checked[id] = true;
    });
    container.innerHTML = "";
    used = usedReferenceOptions(questions);
    used.options.forEach(function (ref) {
      if (ref.group !== currentGroup) {
        currentGroup = ref.group;
        var heading = document.createElement("p");
        heading.className = "reference-group-heading";
        heading.textContent = currentGroup;
        container.appendChild(heading);
      }
      addCheckbox(
        container,
        checkboxName,
        ref.id,
        (ref.title || ref.id) + " (" + ref.count + ")",
        !!checked[ref.id]
      );
    });
    if (used.unassignedCount) {
      addCheckbox(
        container,
        checkboxName,
        UNASSIGNED_REFERENCE,
        "Unassigned (" + used.unassignedCount + ")",
        !!checked[UNASSIGNED_REFERENCE]
      );
    }
  }

  function sectionFilterText() {
    return sectionFilterEl ? String(sectionFilterEl.value || "") : "";
  }

  function questionMatchesSection(question, sectionText) {
    var parsed = parseQuestionSearch(sectionText);
    var haystack = String((question && question.referenceDetail) || "").toLowerCase();
    var i;
    if (!parsed.terms.length && !parsed.phrases.length) {
      return true;
    }
    for (i = 0; i < parsed.terms.length; i++) {
      if (haystack.indexOf(parsed.terms[i]) === -1) {
        return false;
      }
    }
    for (i = 0; i < parsed.phrases.length; i++) {
      if (haystack.indexOf(parsed.phrases[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function savedReferenceIds(filters) {
    var data = filters || {};
    if (Array.isArray(data.references)) {
      return data.references.slice();
    }
    if (data.reference && data.reference !== "All") {
      return [data.reference];
    }
    return [];
  }

  function formatSavedReferences(filters) {
    var ids = savedReferenceIds(filters);
    if (!ids.length) {
      return "All";
    }
    return ids.map(function (id) {
      if (id === UNASSIGNED_REFERENCE) {
        return "Unassigned";
      }
      var ref = findReference(id);
      return ref ? (ref.title || ref.id) : id;
    }).join(", ");
  }

  function formatQuestionReference(question) {
    var ref = question && question.referenceId ? findReference(question.referenceId) : null;
    var detail = question && question.referenceDetail ? String(question.referenceDetail) : "";
    if (ref) {
      return {
        title: ref.title || ref.id,
        url: ref.url || "",
        detail: detail,
        fallback: ""
      };
    }
    if (question && question.referenceId) {
      return {
        title: question.referenceId,
        url: "",
        detail: detail,
        fallback: ""
      };
    }
    return {
      title: "",
      url: "",
      detail: detail,
      fallback: (question && question.reference) || "Unassigned"
    };
  }

  function referenceHtml(question) {
    var info = formatQuestionReference(question);
    var html = "";
    if (info.title) {
      if (info.url) {
        html += '<a href="' + escapeHtml(info.url) + '" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(info.title) + "</a>";
      } else {
        html += escapeHtml(info.title);
      }
      if (info.detail) {
        html += " · " + escapeHtml(info.detail);
      }
      return html;
    }
    html += escapeHtml(info.fallback);
    if (info.detail) {
      html += " · " + escapeHtml(info.detail);
    }
    return html;
  }

  function validateQuestionReferences(questions) {
    var i;
    for (i = 0; i < questions.length; i++) {
      var question = questions[i];
      if (question.referenceId && !findReference(question.referenceId)) {
        console.warn(
          "Question " + question.id + " has unknown referenceId " + question.referenceId + "."
        );
      }
    }
  }

  function buildFilterControls() {
    var questions = bank.questions || [];
    qualificationSelect.innerHTML = "";
    difficultyOptionsEl.innerHTML = "";
    topicSelect.innerHTML = "";
    if (referenceOptionsEl) {
      referenceOptionsEl.innerHTML = "";
    }

    addOption(qualificationSelect, "All", "All");
    addOption(qualificationSelect, GENERAL_QUALIFICATION_FILTER, "All Auxiliary (general)");
    collectQualifications(questions).forEach(function (qualification) {
      addOption(qualificationSelect, qualification, qualification);
    });

    collectDifficulties(questions).forEach(function (difficulty) {
      addCheckbox(difficultyOptionsEl, "difficulty", difficulty, difficulty, true);
    });
    updateDifficultySummary();

    addOption(topicSelect, "All", "All topics");
    collectTopics(questions).forEach(function (topic) {
      addOption(topicSelect, topic, topic);
    });

    renderReferenceChoices(referenceOptionsEl, questions, "reference", []);
    updateReferenceSummary();
  }

  function selectedQualification() {
    return qualificationSelect.value || "All";
  }

  function selectedDifficulties() {
    var boxes = filterForm.querySelectorAll('input[name="difficulty"]:checked');
    var values = [];
    for (var i = 0; i < boxes.length; i++) {
      values.push(boxes[i].value);
    }
    return values;
  }

  function questionMatchesQualification(question, qualification) {
    var quals = (question && question.qualifications) || [];
    if (qualification === "All" || qualification === "all") {
      return true;
    }
    if (qualification === GENERAL_QUALIFICATION_FILTER) {
      return quals.length === 0;
    }
    return quals.indexOf(qualification) !== -1;
  }

  function questionMatches(question, qualification, difficulties, topic, referenceIds, sectionText) {
    var qualificationOk = questionMatchesQualification(question, qualification);
    var difficultyOk = difficulties.indexOf(question.difficulty) !== -1;
    var topicOk = topic === "All" || question.topic === topic;
    var referenceOk = !referenceIds.length || referenceIds.indexOf(questionReferenceId(question)) !== -1;
    var sectionOk = questionMatchesSection(question, sectionText);
    return qualificationOk && difficultyOk && topicOk && referenceOk && sectionOk;
  }

  function matchingQuestions() {
    var qualification = selectedQualification();
    var difficulties = selectedDifficulties();
    var topic = topicSelect.value || "All";
    var referenceIds = selectedReferences();
    var sectionText = sectionFilterText();
    var matches = [];
    var questions = bank.questions || [];

    for (var i = 0; i < questions.length; i++) {
      if (questionMatches(questions[i], qualification, difficulties, topic, referenceIds, sectionText)) {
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

  function normalizeQuestionLimit(value) {
    var limit = String(value == null ? "" : value);
    if (limit === "all" || limit === "5" || limit === "10" || limit === "20" || limit === "30") {
      return limit;
    }
    return "10";
  }

  function applyLimit(questions) {
    var limitValue = normalizeQuestionLimit(limitSelect.value);
    var ordered = shuffle(questions);
    var limit;
    if (limitValue === "all") {
      return ordered;
    }
    limit = parseInt(limitValue, 10);
    if (ordered.length <= limit) {
      return ordered;
    }
    return ordered.slice(0, limit);
  }

  function shuffleQuizChoices(question) {
    var copy = {};
    var key;
    for (key in question) {
      if (Object.prototype.hasOwnProperty.call(question, key)) {
        copy[key] = question[key];
      }
    }
    if (question.type === "multiple-choice" && window.UscgaChoiceOrder) {
      copy.choices = window.UscgaChoiceOrder.shuffleChoicesKeepingPinned(question.choices || []);
    } else if (question.type === "matching" && question.choices) {
      copy.choices = {
        rows: shuffle((question.choices.rows || []).slice()),
        columns: shuffle((question.choices.columns || []).slice())
      };
    }
    return copy;
  }

  function prepareQuizQuestions(questions) {
    return shuffle(questions).map(shuffleQuizChoices);
  }

  function heldIdLookup() {
    var lookup = {};
    var i;
    for (i = 0; i < heldQuestionIds.length; i++) {
      lookup[heldQuestionIds[i]] = true;
    }
    return lookup;
  }

  function availableMatchingQuestions() {
    var lookup = heldIdLookup();
    return matchingQuestions().filter(function (question) {
      return !lookup[question.id];
    });
  }

  function plannedQuizLength(availableCount) {
    var limitValue = normalizeQuestionLimit(limitSelect.value);
    var limit;
    if (limitValue === "all") {
      return availableCount;
    }
    limit = parseInt(limitValue, 10);
    if (availableCount <= limit) {
      return availableCount;
    }
    return limit;
  }

  function holdNoteText(heldCount, quizLength) {
    var heldNoun = heldCount === 1 ? "question is" : "questions are";
    var quizNoun = quizLength === 1 ? "question" : "questions";
    return heldCount + " recently missed " + heldNoun + " on hold, so this quiz has " +
      quizLength + " " + quizNoun + ".";
  }

  function setHoldNote(message) {
    if (!holdNoteEl) {
      return;
    }
    holdNoteEl.hidden = !message;
    holdNoteEl.textContent = message || "";
  }

  function setQuizHoldNote(message) {
    if (!quizHoldNoteEl) {
      return;
    }
    quizHoldNoteEl.hidden = !message;
    quizHoldNoteEl.textContent = message || "";
  }

  function updateMatchSummary() {
    if (questionsLoadError) {
      matchCountEl.textContent = "0 questions match these filters.";
      setHoldNote("");
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent = questionsLoadError;
      startButton.disabled = true;
      return;
    }
    var difficulties = selectedDifficulties();
    var matches = matchingQuestions();
    var available = availableMatchingQuestions();
    var count = matches.length;
    var heldInPool = count - available.length;
    var quizLength = plannedQuizLength(available.length);

    if (difficulties.length === 0) {
      matchCountEl.textContent = "0 questions match these filters.";
      setHoldNote("");
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent =
        "Select at least one difficulty level. Then choose filters that match at least one question.";
      startButton.disabled = true;
      return;
    }

    matchCountEl.textContent =
      count + (count === 1 ? " question matches" : " questions match") + " these filters.";

    if (count === 0) {
      setHoldNote("");
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent =
        "No questions match those filters. Try All qualifications, another difficulty, All topics, or All references.";
      startButton.disabled = true;
    } else if (available.length === 0) {
      setHoldNote(holdNoteText(heldInPool, 0));
      emptyMessageEl.hidden = false;
      emptyMessageEl.textContent =
        "No questions match those filters. Try All qualifications, another difficulty, All topics, or All references.";
      startButton.disabled = true;
    } else {
      emptyMessageEl.hidden = true;
      emptyMessageEl.textContent = "";
      startButton.disabled = false;
      if (heldInPool > 0 && quizLength < plannedQuizLength(count)) {
        setHoldNote(holdNoteText(heldInPool, quizLength));
      } else {
        setHoldNote("");
      }
    }
  }

  function disposeSurvey() {
    if (currentSurvey && typeof currentSurvey.dispose === "function") {
      currentSurvey.dispose();
    }
    currentSurvey = null;
    /* SurveyJS 3 will not render again after this container's innerHTML is cleared. */
  }

  function hideQuizScreens() {
    setupEl.hidden = true;
    resultsEl.hidden = true;
    surveyEl.hidden = true;
    if (accessGateEl) {
      accessGateEl.hidden = true;
    }
    disposeSurvey();
  }

  function isActiveMember(member) {
    return !!(member && member.active === true);
  }

  function showAuthError(message) {
    authErrorEl.hidden = !message;
    authErrorEl.textContent = message || "";
  }

  function showSignedOut(message) {
    currentUser = null;
    currentMember = null;
    missedQuestionIds = [];
    heldQuestionIds = [];
    setHoldNote("");
    setQuizHoldNote("");
    renderMissedControls();
    if (window.UscgaFooterDates) {
      window.UscgaFooterDates.clearQuestionDate();
    }
    allowlistChecking = false;
    hideQuizScreens();
    if (adminRequestsEl) {
      adminRequestsEl.hidden = true;
    }
    if (adminProgressEl) {
      adminProgressEl.hidden = true;
    }
    if (adminQuestionsEl) {
      adminQuestionsEl.hidden = true;
    }
    if (document.getElementById("adminImportExport")) {
      document.getElementById("adminImportExport").hidden = true;
    }
    if (adminDisputesEl) {
      adminDisputesEl.hidden = true;
    }
    authBarEl.hidden = true;
    authEmailEl.textContent = "";
    signInEl.hidden = false;
    showAuthError(message || "");
    setStatus("");
  }

  function memberLabel(user, member) {
    var name = (member && member.display_name) || user.email || "Google user";
    var role = (member && member.role) || "member";
    return name + " · " + role;
  }

  function showSignedIn(user, member) {
    currentUser = user;
    currentMember = member || currentMember;
    signInEl.hidden = true;
    showAuthError("");
    authBarEl.hidden = false;
    if (currentMember) {
      authEmailEl.textContent = "Signed in as " + memberLabel(user, currentMember);
    } else {
      authEmailEl.textContent = "Signed in as " + (user.email || "Google user");
    }
  }

  function showSetup() {
    if (!currentUser || !isActiveMember(currentMember)) {
      showSignedOut("Sign in with Google to open the quiz.");
      return;
    }
    resultsEl.hidden = true;
    surveyEl.hidden = true;
    accessGateEl.hidden = true;
    disposeSurvey();
    setupEl.hidden = false;
    setQuizHoldNote("");
    setChallengeHeading("");
    updateMatchSummary();
    renderExternalTrainerLinks();
    loadRecentAttempts();
    loadMyProgress();
    loadAdminRequests();
    loadAdminProgress();
    loadAdminLinkClicks();
    loadAdminQuestions();
    loadAdminDisputes();
    loadMissedPool();
    loadChallenges();
    applySetupTab(showSetup.returnView || "quiz");
    showSetup.returnView = "quiz";
    setStatus("");
    window.scrollTo(0, 0);
  }

  function visibleSetupTabs() {
    var tabs = [tabChallengesEl, tabProgressEl];
    if (isAdminMember(currentMember)) {
      tabs.push(tabAdminEl);
    }
    return tabs;
  }

  function updateAdminTabLabel() {
    tabAdminEl.textContent = pendingRequestCount ? "Admin (" + pendingRequestCount + ")" : "Admin";
  }

  function applySetupTab(tabName) {
    var admin = isAdminMember(currentMember);
    tabAdminEl.hidden = !admin;
    if (tabName === "admin" && !admin) {
      tabName = "quiz";
    }
    if (!admin) {
      pendingRequestCount = 0;
    }
    if (tabName !== "quiz" && tabName !== "challenges" && tabName !== "progress" && tabName !== "admin") {
      tabName = "quiz";
    }
    currentSetupView = tabName;

    var buttons = [
      { el: tabChallengesEl, name: "challenges" },
      { el: tabProgressEl, name: "progress" },
      { el: tabAdminEl, name: "admin" }
    ];
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].el.setAttribute("aria-pressed", buttons[i].name === tabName ? "true" : "false");
    }

    panelQuizEl.hidden = tabName !== "quiz";
    panelChallengesEl.hidden = tabName !== "challenges";
    panelProgressEl.hidden = tabName !== "progress";
    panelAdminEl.hidden = tabName !== "admin";
    if (tabName === "admin") {
      var selectedAdmin = adminTabDisputesEl && adminTabDisputesEl.getAttribute("aria-selected") === "true"
        ? "disputes"
        : document.getElementById("adminTabChallenge") && document.getElementById("adminTabChallenge").getAttribute("aria-selected") === "true"
          ? "challenge"
        : adminTabInsightsEl && adminTabInsightsEl.getAttribute("aria-selected") === "true"
          ? "insights"
          : document.getElementById("adminTabImportExport") && document.getElementById("adminTabImportExport").getAttribute("aria-selected") === "true"
            ? "import"
            : adminTabQuestionsEl.getAttribute("aria-selected") === "true"
              ? "questions"
              : adminTabProgressEl.getAttribute("aria-selected") === "true"
                ? "progress"
              : "requests";
      showAdminSection(selectedAdmin);
    }
    updateAdminTabLabel();
  }

  function toggleSetupView(tabName) {
    applySetupTab(currentSetupView === tabName ? "quiz" : tabName);
  }

  function closeSetupPanel() {
    var opener = currentSetupView === "challenges" ? tabChallengesEl
      : currentSetupView === "progress" ? tabProgressEl
        : currentSetupView === "admin" ? tabAdminEl
          : null;
    applySetupTab("quiz");
    if (opener) {
      opener.focus();
    }
  }

  function redirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  function isLocalHost() {
    var host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1";
  }

  /* Test-only stub. It stays off unless the page is opened on localhost
   * with ?authStub=1. It is not used for the owner's TEST PASS. */
  function authStubRequested() {
    var params = new URLSearchParams(window.location.search);
    return isLocalHost() && params.get("authStub") === "1";
  }

  function readStubUser() {
    if (!authStubRequested()) {
      return null;
    }
    try {
      var raw = window.sessionStorage.getItem(STUB_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeStubUser(user) {
    if (user) {
      window.sessionStorage.setItem(STUB_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(STUB_STORAGE_KEY);
    }
  }

  function readAuthErrorFromUrl() {
    var search = new URLSearchParams(window.location.search);
    var hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    var description = search.get("error_description") || hash.get("error_description");
    var error = search.get("error") || hash.get("error");
    if (!error && !description) {
      return "";
    }
    return description || error || "Sign-in did not finish.";
  }

  function clearAuthParamsFromUrl() {
    if (!window.history || !window.history.replaceState) {
      return;
    }
    var clean = window.location.origin + window.location.pathname;
    if (authStubRequested()) {
      clean += "?authStub=1";
    }
    window.history.replaceState({}, document.title, clean);
  }

  function createSupabaseClient() {
    var config = window.USCGA_CONFIG || {};
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("Supabase did not load. Check the network connection and reload the page.");
    }
    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      throw new Error("Supabase config is missing from js/config.js.");
    }
    return window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
  }

  function stubParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function stubAllowlistDenied() {
    return authStubRequested() && stubParam("allowlist") === "deny";
  }

  function stubInactiveMember() {
    return authStubRequested() && stubParam("member") === "inactive";
  }

  function stubAdmin() {
    return authStubRequested() && stubParam("role") === "admin";
  }

  function readStubRequests() {
    try {
      var raw = window.sessionStorage.getItem(STUB_REQUESTS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStubRequests(requests) {
    window.sessionStorage.setItem(STUB_REQUESTS_KEY, JSON.stringify(requests));
  }

  function seedStubAdminRequest() {
    if (window.sessionStorage.getItem(STUB_REQUESTS_KEY)) {
      return;
    }
    var requests = [];
    requests.push({
      id: "stub-request-1",
      user_id: "stub-requester",
      email: "requester@example.com",
      full_name: "Stub Requester",
      member_id: "1234567",
      flotilla: "12-34",
      requested_qualifications: ["Crew", "Coxswain"],
      note: "Please add me for boat crew practice.",
      status: "pending",
      created_at: new Date().toISOString(),
      review_note: null
    });
    writeStubRequests(requests);
  }

  function readOwnMember(user) {
    if (authStubRequested()) {
      if (stubAllowlistDenied()) {
        return Promise.resolve(null);
      }
      if (stubInactiveMember()) {
        return Promise.resolve({
          email: (user.email || "stub.user@example.com").toLowerCase(),
          display_name: "Inactive Member",
          role: "member",
          active: false
        });
      }
      return Promise.resolve({
        email: (user.email || "stub.user@example.com").toLowerCase(),
        display_name: stubAdmin() ? "Stub Admin" : "Stub Member",
        role: stubAdmin() ? "admin" : "member",
        active: true
      });
    }

    if (!supabaseClient) {
      return Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    }

    return supabaseClient
      .from("members")
      .select("email, display_name, role, active")
      .eq("email", (user.email || "").toLowerCase())
      .maybeSingle()
      .then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not check the member allowlist.");
        }
        return result.data || null;
      });
  }

  function selectedQualifications(root) {
    var boxes = root.querySelectorAll('input[name="requested_qualifications"]:checked, input[data-admin-qualification]:checked');
    var values = [];
    var i;
    for (i = 0; i < boxes.length; i++) {
      if (ALLOWED_QUALIFICATIONS.indexOf(boxes[i].value) !== -1) {
        values.push(boxes[i].value);
      }
    }
    return values;
  }

  function formatRequestedQualifications(qualifications) {
    var values = Array.isArray(qualifications) ? qualifications.filter(function (item) {
      return ALLOWED_QUALIFICATIONS.indexOf(item) !== -1;
    }) : [];
    return values.length ? values.join(", ") : "None";
  }

  function syncRequestedQualificationNone(changed) {
    var noneBox = accessRequestForm.querySelector('input[name="requested_qualifications_none"]');
    var boxes = accessRequestForm.querySelectorAll('input[name="requested_qualifications"]');
    var i;
    if (!noneBox) {
      return;
    }
    if (changed === noneBox && noneBox.checked) {
      for (i = 0; i < boxes.length; i++) {
        boxes[i].checked = false;
      }
      return;
    }
    if (changed && changed.name === "requested_qualifications" && changed.checked) {
      noneBox.checked = false;
    }
  }

  function syncAdminQualificationNone(card, changed) {
    var noneBox = card.querySelector('input[data-admin-qualification-none]');
    var boxes = card.querySelectorAll('input[data-admin-qualification]');
    var i;
    if (!noneBox) {
      return;
    }
    if (changed === noneBox && noneBox.checked) {
      for (i = 0; i < boxes.length; i++) {
        boxes[i].checked = false;
      }
      return;
    }
    if (changed && changed.hasAttribute("data-admin-qualification") && changed.checked) {
      noneBox.checked = false;
    }
  }

  function showAccessFormError(message) {
    accessFormErrorEl.hidden = !message;
    accessFormErrorEl.textContent = message || "";
  }

  function resetAccessForm() {
    accessRequestForm.reset();
    showAccessFormError("");
  }

  function showAccessGate(user, options) {
    currentUser = user;
    currentMember = null;
    hideQuizScreens();
    signInEl.hidden = true;
    showAuthError("");
    authBarEl.hidden = false;
    authEmailEl.textContent = "Signed in as " + (user.email || "Google user");
    accessGateEl.hidden = false;
    accessGateMessageEl.textContent = options.message || "";
    accessGateMessageEl.hidden = !options.message;
    accessEmailLineEl.textContent = "Verified Google email: " + (user.email || "Google user");
    accessRequestForm.hidden = !options.showForm;
    if (options.showForm) {
      resetAccessForm();
    }
    setStatus("");
    window.scrollTo(0, 0);
  }

  function latestOwnRequest(requests) {
    var latest = null;
    var i;
    for (i = 0; i < requests.length; i++) {
      if (!latest || new Date(requests[i].created_at) > new Date(latest.created_at)) {
        latest = requests[i];
      }
    }
    return latest;
  }

  function readOwnRequests() {
    if (authStubRequested()) {
      var email = (currentUser && currentUser.email) || "stub.user@example.com";
      var requests = readStubRequests();
      var own = [];
      var i;
      for (i = 0; i < requests.length; i++) {
        if ((requests[i].email || "").toLowerCase() === email.toLowerCase()) {
          own.push(requests[i]);
        }
      }
      var preset = stubParam("request");
      if (!own.length && preset === "pending") {
        own.push({
          email: email,
          status: "pending",
          created_at: new Date().toISOString()
        });
      }
      if (!own.length && preset === "denied") {
        own.push({
          email: email,
          status: "denied",
          created_at: new Date().toISOString(),
          review_note: "Please include your flotilla and try again."
        });
      }
      return Promise.resolve(own);
    }

    if (!supabaseClient) {
      return Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    }

    return supabaseClient
      .from("access_requests")
      .select("id, email, full_name, status, created_at, review_note, requested_qualifications")
      .order("created_at", { ascending: false })
      .then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not load your access request.");
        }
        return result.data || [];
      });
  }

  function showRequestState(user, requests) {
    var latest = latestOwnRequest(requests);
    if (latest && latest.status === "pending") {
      showAccessGate(user, {
        message: "Request pending since " + formatAttemptDate(latest.created_at) +
          ". Qualifications: " + formatRequestedQualifications(latest.requested_qualifications) + ".",
        showForm: false
      });
      return;
    }
    if (latest && latest.status === "denied") {
      showAccessGate(user, {
        message: "Your access request was denied." +
          (latest.review_note ? " Review note: " + latest.review_note : "") +
          " Qualifications: " + formatRequestedQualifications(latest.requested_qualifications) + "." +
          " You may submit a new request.",
        showForm: true
      });
      return;
    }
    showAccessGate(user, {
      message: "",
      showForm: true
    });
  }

  function submitAccessRequest(event) {
    event.preventDefault();
    if (!currentUser) {
      return;
    }

    var fullName = (accessFullNameEl.value || "").trim();
    var memberId = (accessMemberIdEl.value || "").trim();
    var flotilla = (accessFlotillaEl.value || "").trim();
    var note = (accessNoteEl.value || "").trim();
    var qualifications = selectedQualifications(accessRequestForm);

    if (!fullName) {
      showAccessFormError("Enter your full name.");
      return;
    }
    if (fullName.length > 100 || memberId.length > 20 || flotilla.length > 50 || note.length > 500) {
      showAccessFormError("One or more fields are too long.");
      return;
    }

    showAccessFormError("");
    setStatus("Sending your access request…");

    var payload = {
      full_name: fullName,
      member_id: memberId || null,
      flotilla: flotilla || null,
      requested_qualifications: qualifications,
      note: note || null
    };

    var save;
    if (authStubRequested()) {
      var requests = readStubRequests();
      var i;
      for (i = 0; i < requests.length; i++) {
        if (requests[i].status === "pending" &&
            (requests[i].email || "").toLowerCase() === (currentUser.email || "").toLowerCase()) {
          save = Promise.reject(new Error("You already have a pending request."));
          break;
        }
      }
      if (!save) {
        payload.id = "stub-" + Date.now();
        payload.user_id = "stub-user";
        payload.email = (currentUser.email || "stub.user@example.com").toLowerCase();
        payload.status = "pending";
        payload.created_at = new Date().toISOString();
        requests.push(payload);
        writeStubRequests(requests);
        save = Promise.resolve();
      }
    } else if (!supabaseClient) {
      save = Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    } else {
      save = supabaseClient.from("access_requests").insert(payload).then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not submit the access request.");
        }
      });
    }

    save.then(function () {
      return readOwnRequests();
    }).then(function (requests) {
      showRequestState(currentUser, requests);
    }).catch(function (error) {
      setStatus("");
      showAccessFormError(error.message || "Could not submit the access request.");
    });
  }

  function isAdminMember(member) {
    return isActiveMember(member) && member.role === "admin";
  }

  function renderAdminRequests(requests, note) {
    if (!isAdminMember(currentMember)) {
      adminRequestsEl.hidden = true;
      return;
    }

    pendingRequestCount = requests.length;
    updateAdminTabLabel();
    adminRequestsTitleEl.textContent = "Pending requests (" + requests.length + ")";
    adminRequestsNoteEl.textContent = note || (requests.length ? "" : "No pending access requests.");

    var html = "";
    var i;
    for (i = 0; i < requests.length; i++) {
      var req = requests[i];
      var quals = req.requested_qualifications || [];
      html += '<article class="admin-request" data-request-id="' + escapeHtml(req.id) + '">';
      html += "<p><strong>" + escapeHtml(req.full_name || "") + "</strong></p>";
      html += "<p>Email: " + escapeHtml(req.email || "") + "</p>";
      html += "<p>Member ID: " + escapeHtml(req.member_id || "(none)") + "</p>";
      html += "<p>Flotilla: " + escapeHtml(req.flotilla || "(none)") + "</p>";
      html += "<p>Requested: " + escapeHtml(formatRequestedQualifications(quals)) + "</p>";
      html += "<p>Note: " + escapeHtml(req.note || "(none)") + "</p>";
      html += "<p>Submitted: " + escapeHtml(formatAttemptDate(req.created_at)) + "</p>";
      html += '<fieldset><legend>Qualifications to grant</legend><div class="option-list qualification-list">';
      var requestKey = escapeHtml(req.id);
      var granted = quals.filter(function (item) {
        return ALLOWED_QUALIFICATIONS.indexOf(item) !== -1;
      });
      html += '<label><input type="checkbox" id="admin-qual-none-' + requestKey +
        '" name="admin_qualifications_none_' + requestKey +
        '" value="none" data-admin-qualification-none="true"' +
        (granted.length ? "" : " checked") + "> None</label>";
      var q;
      for (q = 0; q < ALLOWED_QUALIFICATIONS.length; q++) {
        var value = ALLOWED_QUALIFICATIONS[q];
        html += '<label><input type="checkbox" id="admin-qual-' + requestKey + "-" + q +
          '" name="admin_qualifications_' + requestKey + "_" + q +
          '" value="' + value + '" data-admin-qualification="true"' +
          (granted.indexOf(value) !== -1 ? " checked" : "") + "> " + value + "</label>";
      }
      html += "</div></fieldset>";
      html += '<label class="field-label">Role <select name="admin_role">' +
        '<option value="member">member</option>' +
        '<option value="instructor">instructor</option>' +
        '<option value="admin">admin</option>' +
        "</select></label>";
      html += '<label class="field-label">Deny note (optional) <input type="text" name="admin_review_note" maxlength="500"></label>';
      html += '<div class="admin-actions">' +
        '<button type="button" class="restart-button" data-admin-action="approve">Approve</button>' +
        '<button type="button" class="restart-button" data-admin-action="deny">Deny</button>' +
        "</div></article>";
    }
    adminRequestsListEl.innerHTML = html;
  }

  function loadAdminRequests() {
    if (!isAdminMember(currentMember)) {
      adminRequestsEl.hidden = true;
      return;
    }

    if (authStubRequested()) {
      seedStubAdminRequest();
      var pending = [];
      var requests = readStubRequests();
      var i;
      for (i = 0; i < requests.length; i++) {
        if (requests[i].status === "pending") {
          pending.push(requests[i]);
        }
      }
      renderAdminRequests(pending, "");
      return;
    }

    if (!supabaseClient) {
      renderAdminRequests([], "Could not load pending requests.");
      return;
    }

    fetchAllRows(function () {
      return supabaseClient
        .from("access_requests")
        .select("id, email, full_name, member_id, flotilla, requested_qualifications, note, status, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
    }, "Could not load pending requests.").then(function (rows) {
      renderAdminRequests(rows || [], "");
    }).catch(function (error) {
      renderAdminRequests([], error.message || "Could not load pending requests.");
    });
  }

  function reviewAccessRequest(card, action) {
    var requestId = card.getAttribute("data-request-id");
    var qualifications = selectedQualifications(card);
    var roleSelect = card.querySelector('select[name="admin_role"]');
    var noteInput = card.querySelector('input[name="admin_review_note"]');
    var role = roleSelect ? roleSelect.value : "member";
    var reviewNote = noteInput ? noteInput.value : "";
    var requestedLine = card.querySelector("p");
    var requestedText = "";
    var paragraphs = card.querySelectorAll("p");
    var p;
    for (p = 0; p < paragraphs.length; p++) {
      if ((paragraphs[p].textContent || "").indexOf("Requested: ") === 0) {
        requestedText = paragraphs[p].textContent;
        break;
      }
    }
    var confirmText = action === "approve"
      ? "Approve this access request and add the member to the allowlist?" +
        (requestedText ? " " + requestedText : "")
      : "Deny this access request?";

    if (!window.confirm(confirmText)) {
      return;
    }

    setStatus(action === "approve" ? "Approving request…" : "Denying request…");

    var work;
    if (authStubRequested()) {
      var requests = readStubRequests();
      var i;
      for (i = 0; i < requests.length; i++) {
        if (requests[i].id === requestId && requests[i].status === "pending") {
          requests[i].status = action === "approve" ? "approved" : "denied";
          requests[i].review_note = action === "deny" ? (reviewNote || null) : null;
          requests[i].reviewed_at = new Date().toISOString();
          if (action === "approve") {
            requests[i].granted_qualifications = qualifications || [];
          }
        }
      }
      writeStubRequests(requests);
      work = Promise.resolve();
    } else if (!supabaseClient) {
      work = Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    } else if (action === "approve") {
      work = supabaseClient.rpc("approve_access_request", {
        request_id: requestId,
        qualifications: qualifications || [],
        role: role
      }).then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not approve the request.");
        }
      });
    } else {
      work = supabaseClient.rpc("deny_access_request", {
        request_id: requestId,
        review_note: reviewNote
      }).then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not deny the request.");
        }
      });
    }

    work.then(function () {
      setStatus("");
      loadAdminRequests();
    }).catch(function (error) {
      setStatus(error.message || "Could not update the request.", true);
    });
  }

  function continueAfterSignIn(user) {
    if (allowlistChecking) {
      return;
    }
    if (currentUser && isActiveMember(currentMember) && currentUser.email === user.email && bankLoaded) {
      if (setupEl.hidden && resultsEl.hidden && surveyEl.hidden) {
        showSetup();
      }
      return;
    }

    allowlistChecking = true;
    showSignedIn(user);
    setStatus("Checking the member allowlist…");

    readOwnMember(user)
      .then(function (member) {
        allowlistChecking = false;
        if (member && member.active === false) {
          showAccessGate(user, {
            message: INACTIVE_MESSAGE,
            showForm: false
          });
          return;
        }
        if (!isActiveMember(member)) {
          currentUser = user;
          return readOwnRequests().then(function (requests) {
            showRequestState(user, requests);
          });
        }
        showSignedIn(user, member);
        if (bankLoaded) {
          showSetup();
          return;
        }
        if (!bankLoading) {
          loadBank();
        }
      })
      .catch(function (error) {
        allowlistChecking = false;
        showAccessGate(user, {
          message: error.message || "Could not check the member allowlist.",
          showForm: false
        });
      });
  }

  function startGoogleSignIn() {
    showAuthError("");
    setStatus("Redirecting to Google sign-in…");

    if (authStubRequested()) {
      var stubUser = { email: "stub.user@example.com" };
      writeStubUser(stubUser);
      continueAfterSignIn(stubUser);
      return;
    }

    if (!supabaseClient) {
      showSignedOut("Sign-in is not available. Reload the page and try again.");
      return;
    }

    supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectUrl(),
        skipBrowserRedirect: true
      }
    }).then(function (result) {
      if (result.error) {
        showSignedOut(result.error.message || "Google sign-in could not start.");
        return;
      }
      var authorizeUrl = result.data && result.data.url;
      if (!authorizeUrl) {
        showSignedOut("Google sign-in could not start.");
        return;
      }

      /* Probe first so a disabled provider or other authorize error stays
       * on this page instead of showing a raw Supabase error document. */
      fetch(authorizeUrl, { method: "GET", redirect: "manual" })
        .then(function (response) {
          if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
            window.location.assign(authorizeUrl);
            return null;
          }
          if (!response.ok) {
            return response.json().then(function (body) {
              var message = (body && (body.msg || body.error_description || body.error)) ||
                "Google sign-in could not start.";
              showSignedOut(message);
            });
          }
          window.location.assign(authorizeUrl);
          return null;
        })
        .catch(function () {
          window.location.assign(authorizeUrl);
        });
    }).catch(function (error) {
      showSignedOut(error.message || "Google sign-in could not start.");
    });
  }

  function signOut() {
    signOutMessage = "";
    writeStubUser(null);
    window.sessionStorage.removeItem(STUB_ATTEMPTS_KEY);
    hideQuizScreens();

    if (authStubRequested() || !supabaseClient) {
      showSignedOut("");
      return;
    }

    supabaseClient.auth.signOut().then(function (result) {
      if (result.error) {
        showSignedOut(result.error.message || "Sign-out did not finish. Reload the page.");
        return;
      }
      showSignedOut("");
    }).catch(function (error) {
      showSignedOut(error.message || "Sign-out did not finish. Reload the page.");
    });
  }

  function initAuth() {
    var urlError = readAuthErrorFromUrl();

    if (authStubRequested()) {
      var stubUser = readStubUser();
      if (stubUser) {
        continueAfterSignIn(stubUser);
      } else {
        showSignedOut(urlError);
      }
      return;
    }

    try {
      supabaseClient = createSupabaseClient();
    } catch (error) {
      showSignedOut(error.message);
      return;
    }

    supabaseClient.auth.getSession().then(function (result) {
      if (result.error) {
        showSignedOut(result.error.message || urlError || "Could not restore the sign-in session.");
        return;
      }
      var session = result.data && result.data.session;
      if (session && session.user) {
        clearAuthParamsFromUrl();
        continueAfterSignIn(session.user);
        return;
      }
      showSignedOut(urlError);
    }).catch(function (error) {
      showSignedOut(error.message || urlError || "Could not restore the sign-in session.");
    });

    supabaseClient.auth.onAuthStateChange(function (event, session) {
      if (event === "INITIAL_SESSION") {
        return;
      }
      if (event === "SIGNED_OUT") {
        showSignedOut(signOutMessage);
        signOutMessage = "";
        return;
      }
      if (session && session.user) {
        continueAfterSignIn(session.user);
      }
    });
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
      if (Array.isArray(answer)) {
        return answer.map(function (value) {
          return choiceText(question.choices, value);
        }).join(", ");
      }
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
      var expected = Array.isArray(question.correctAnswer) ? question.correctAnswer.slice() : [question.correctAnswer];
      var given = Array.isArray(answer) ? answer.slice() : [answer];
      if (given.length !== expected.length) {
        return false;
      }
      expected = expected.map(String).sort();
      given = given.map(String).sort();
      return expected.every(function (value, index) {
        return value === given[index];
      });
    }

    if (question.type === "true-false") {
      var givenTrue = answer === true || answer === "true";
      var givenFalse = answer === false || answer === "false";
      if (!givenTrue && !givenFalse) {
        return false;
      }
      return givenTrue === (question.correctAnswer === true);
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

  function questionImageList(question) {
    if (question.images && question.images.length) {
      return question.images;
    }
    if (question.image) {
      return [question.image];
    }
    return [];
  }

  function isSafeImageSrc(src) {
    return typeof src === "string" &&
      src.indexOf("images/") === 0 &&
      src.indexOf("..") === -1 &&
      src.indexOf("\\") === -1;
  }

  function validateQuestionImages(questions) {
    for (var i = 0; i < questions.length; i++) {
      var images = questionImageList(questions[i]);
      for (var j = 0; j < images.length; j++) {
        if (!images[j] || !images[j].alt) {
          console.warn(
            "Question " + questions[i].id + " has an image without alt text."
          );
        }
        if (images[j] && images[j].src && !isSafeImageSrc(images[j].src)) {
          console.warn(
            "Question " + questions[i].id + " has an image src outside images/."
          );
        }
      }
    }
  }

  function findQuestionById(questionId) {
    var questions = (bank && bank.questions) || [];
    for (var i = 0; i < questions.length; i++) {
      if (questions[i].id === questionId) {
        return questions[i];
      }
    }
    return null;
  }

  function bindImageFallback(img, fallback) {
    img.addEventListener("error", function () {
      img.hidden = true;
      fallback.hidden = false;
    });
  }

  function openImageLightbox(opener) {
    if (!opener || !imageLightboxEl) {
      return;
    }
    var src = opener.getAttribute("data-image-src");
    var alt = opener.getAttribute("data-image-alt") || "Question image";
    var caption = opener.getAttribute("data-image-caption") || alt;
    if (!isSafeImageSrc(src)) {
      return;
    }
    lightboxOpener = opener;
    imageLightboxImgEl.src = src;
    imageLightboxImgEl.alt = alt;
    imageLightboxCaptionEl.textContent = caption;
    imageLightboxEl.hidden = false;
    document.body.classList.add("lightbox-open");
    imageLightboxCloseEl.focus();
  }

  function closeImageLightbox() {
    if (!imageLightboxEl || imageLightboxEl.hidden) {
      return;
    }
    imageLightboxEl.hidden = true;
    document.body.classList.remove("lightbox-open");
    imageLightboxImgEl.removeAttribute("src");
    if (lightboxOpener && typeof lightboxOpener.focus === "function") {
      lightboxOpener.focus();
    }
    lightboxOpener = null;
  }

  function bindReviewImageControls() {
    var reviewImgs = reviewListEl.querySelectorAll(".question-image img");
    for (var r = 0; r < reviewImgs.length; r++) {
      (function (img) {
        var fallback = img.parentNode.nextElementSibling;
        if (fallback) {
          bindImageFallback(img, fallback);
        }
      })(reviewImgs[r]);
    }
    var reviewLinks = reviewListEl.querySelectorAll(".question-image-link");
    for (var i = 0; i < reviewLinks.length; i++) {
      reviewLinks[i].addEventListener("click", function (event) {
        openImageLightbox(event.currentTarget);
      });
    }
  }

  function buildImageFigure(image) {
    var figure = document.createElement("figure");
    figure.className = "question-image";

    var alt = (image && image.alt) || "Question image";
    var fallback = document.createElement("p");
    fallback.className = "question-image-missing";
    fallback.hidden = true;
    fallback.textContent = alt + ". The image file is missing, but the quiz can continue.";

    if (!image || !isSafeImageSrc(image.src)) {
      fallback.hidden = false;
      figure.appendChild(fallback);
      return figure;
    }

    var link = document.createElement("button");
    link.type = "button";
    link.className = "question-image-link";
    link.setAttribute("aria-label", "View larger image: " + alt);
    link.setAttribute("data-image-src", image.src);
    link.setAttribute("data-image-alt", alt);
    link.setAttribute("data-image-caption", image.caption || alt);

    var img = document.createElement("img");
    img.src = image.src;
    img.alt = alt;
    bindImageFallback(img, fallback);
    link.appendChild(img);
    link.addEventListener("click", function () {
      openImageLightbox(link);
    });
    figure.appendChild(link);

    if (image.caption) {
      var caption = document.createElement("figcaption");
      caption.textContent = image.caption;
      figure.appendChild(caption);
    }
    var creditText = image.credit || image.source;
    if (creditText) {
      var credit = document.createElement("p");
      credit.className = "question-image-credit";
      credit.textContent = creditText;
      figure.appendChild(credit);
    }

    figure.appendChild(fallback);
    return figure;
  }

  function imageFigureHtml(image) {
    var alt = (image && image.alt) || "Question image";
    if (!image || !isSafeImageSrc(image.src)) {
      return '<figure class="question-image"><p class="question-image-missing">' +
        escapeHtml(alt) + ". The image file is missing, but the quiz can continue.</p></figure>";
    }

    var html = '<figure class="question-image">';
    html += '<button type="button" class="question-image-link" data-image-src="' + escapeHtml(image.src) +
      '" data-image-alt="' + escapeHtml(alt) +
      '" data-image-caption="' + escapeHtml(image.caption || alt) +
      '" aria-label="View larger image: ' + escapeHtml(alt) + '">';
    html += '<img src="' + escapeHtml(image.src) + '" alt="' + escapeHtml(alt) + '">';
    html += "</button>";
    html += '<p class="question-image-missing" hidden>' + escapeHtml(alt) +
      ". The image file is missing, but the quiz can continue.</p>";
    if (image.caption) {
      html += "<figcaption>" + escapeHtml(image.caption) + "</figcaption>";
    }
    var creditText = image.credit || image.source;
    if (creditText) {
      html += '<p class="question-image-credit">' + escapeHtml(creditText) + "</p>";
    }
    html += "</figure>";
    return html;
  }

  function attachQuestionImages(survey) {
    survey.onAfterRenderQuestion.add(function (sender, options) {
      var question = findQuestionById(options.question.name);
      if (!question) {
        return;
      }
      var images = questionImageList(question);
      if (!images.length) {
        return;
      }
      var host = options.htmlElement;
      var header = host.querySelector(".sd-question__header") || host.querySelector(".sd-title") || host;
      for (var i = 0; i < images.length; i++) {
        var figure = buildImageFigure(images[i]);
        if (header.nextSibling) {
          header.parentNode.insertBefore(figure, header.nextSibling);
        } else {
          header.parentNode.appendChild(figure);
        }
      }
    });
  }

  function toSurveyQuestion(question) {
    var common = {
      name: question.id,
      title: question.prompt,
      isRequired: true
    };

    if (question.type === "multiple-choice") {
      common.type = Array.isArray(question.correctAnswer) ? "checkbox" : "radiogroup";
      common.choices = question.choices;
      return common;
    }

    if (question.type === "true-false") {
      common.type = "radiogroup";
      common.choices = [
        { value: "true", text: "True" },
        { value: "false", text: "False" }
      ];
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

  function currentFilterSnapshot() {
    return {
      qualification: selectedQualification(),
      difficulty: selectedDifficulties(),
      topic: topicSelect.value || "All",
      reference: selectedReferences().length === 1 ? selectedReferences()[0] : (selectedReferences().length ? selectedReferences() : "All"),
      references: selectedReferences(),
      section: sectionFilterText().trim(),
      limit: normalizeQuestionLimit(limitSelect.value)
    };
  }

  function formatAttemptDate(value) {
    var date = value ? new Date(value) : new Date();
    if (isNaN(date.getTime())) {
      return "(unknown date)";
    }
    return date.toLocaleString("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }) + " ET";
  }

  function formatAttemptFilters(filters) {
    var data = filters || {};
    var difficulty = Array.isArray(data.difficulty) ? data.difficulty.join(", ") : (data.difficulty || "all");
    var limit = data.limit && data.limit !== "all" ? data.limit : "all";
    var mode = data.mode === "review" ? "review · " : data.mode === "challenge" ? (data.practice ? "challenge practice · " : "challenge · ") : "";
    var section = data.section ? " · " + data.section : "";
    return mode + (data.qualification || "All") + " · " + difficulty + " · " + (data.topic || "All") +
      " · " + formatSavedReferences(data) + section + " · limit " + limit;
  }

  function buildAttemptPayload(result) {
    var answers = [];
    for (var i = 0; i < result.review.length; i++) {
      var item = result.review[i];
      answers.push({
        id: item.question.id,
        correct: item.correct,
        given: item.given == null ? null : item.given,
        topic: item.question.topic || null,
        difficulty: item.question.difficulty || null,
        qualifications: item.question.qualifications || [],
        referenceId: item.question.referenceId || null
      });
    }

    var total = result.total || 0;
    var scorePct = total ? Math.round((result.score / total) * 1000) / 10 : 0;

    return {
      email: currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : null,
      started_at: quizStartedAt,
      completed_at: new Date().toISOString(),
      filters: activeFilters || currentFilterSnapshot(),
      question_count: total,
      correct_count: result.score,
      score_pct: scorePct,
      answers: answers,
      quiz_kind: attemptKindFromFilters(activeFilters),
      challenge_week: activeChallenge ? activeChallenge.week : null,
      challenge_track: activeChallenge ? activeChallenge.track : null
    };
  }

  function attemptKindFromFilters(filters) {
    var data = filters || {};
    if (data.mode === "review") {
      return "practice-misses";
    }
    if (data.mode === "challenge") {
      return data.practice ? "challenge-practice" : "challenge";
    }
    return "regular";
  }

  function attemptKind(attempt) {
    if (window.UscgaMissHold && window.UscgaMissHold.attemptKind) {
      return window.UscgaMissHold.attemptKind(attempt);
    }
    return attemptKindFromFilters(attempt && attempt.filters);
  }

  function isCountedAttempt(attempt) {
    var kind = attemptKind(attempt);
    return kind === "regular" || kind === "challenge";
  }

  function isRegularStatAttempt(attempt) {
    return attemptKind(attempt) === "regular" || attemptKind(attempt) === "practice-misses";
  }

  function readStubAttempts() {
    try {
      var raw = window.sessionStorage.getItem(STUB_ATTEMPTS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStubAttempts(attempts) {
    window.sessionStorage.setItem(STUB_ATTEMPTS_KEY, JSON.stringify(attempts.slice(0, 50)));
  }

  function setSaveStatus(message, kind) {
    saveStatusEl.hidden = !message;
    saveStatusEl.textContent = message || "";
    saveStatusEl.className = "save-status" + (kind ? " " + kind : "");
  }

  function saveAttempt(result) {
    var payload = buildAttemptPayload(result);
    setSaveStatus("Saving attempt…", "");

    if (authStubRequested()) {
      var stubAttempts = readStubAttempts();
      if (payload.quiz_kind === "challenge" && stubAttempts.some(function (attempt) {
        return attempt.quiz_kind === "challenge" &&
          attempt.challenge_week === payload.challenge_week &&
          attempt.challenge_track === payload.challenge_track;
      })) {
        setSaveStatus("This week's challenge score is already saved.", "failed");
        return;
      }
      payload.id = "stub-attempt-" + Date.now();
      lastAttemptId = payload.id;
      stubAttempts.unshift(payload);
      writeStubAttempts(stubAttempts);
      setSaveStatus("Stub attempt saved locally. This is not written to Supabase.", "saved");
      loadMissedPool();
      loadChallenges();
      return;
    }

    if (!supabaseClient) {
      setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
      return;
    }

    supabaseClient
      .from("quiz_attempts")
      .insert(payload)
      .select("id")
      .single()
      .then(function (insertResult) {
        if (insertResult.error) {
          setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
          return;
        }
        lastAttemptId = insertResult.data && insertResult.data.id ? insertResult.data.id : null;
        setSaveStatus("Attempt saved.", "saved");
        loadMissedPool();
        loadChallenges();
      })
      .catch(function () {
        setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
      });
  }

  function renderRecentAttempts(attempts, note) {
    recentAttemptsCache = attempts || [];
    recentAttemptsNoteEl.textContent = note || "";
    if (!recentAttemptsCache.length) {
      recentAttemptsListEl.innerHTML = "<p class=\"setup-help\">No saved attempts yet.</p>";
      attemptsMoreButton.hidden = true;
      return;
    }

    var visibleCount = attemptsExpanded ? Math.min(recentAttemptsCache.length, 10) : Math.min(recentAttemptsCache.length, 3);
    var html = "";
    for (var i = 0; i < visibleCount; i++) {
      var attempt = recentAttemptsCache[i];
      html += '<article class="attempt-item">';
      html += "<p><strong>" + escapeHtml(formatAttemptDate(attempt.completed_at)) + "</strong></p>";
      html += "<p>" + escapeHtml(formatAttemptFilters(attempt.filters)) + "</p>";
      html += "<p>Score: " + escapeHtml(String(attempt.correct_count)) + " out of " +
        escapeHtml(String(attempt.question_count)) + " (" + escapeHtml(String(attempt.score_pct)) + "%)</p>";
      html += "</article>";
    }
    recentAttemptsListEl.innerHTML = html;
    attemptsMoreButton.hidden = recentAttemptsCache.length <= 3;
    attemptsMoreButton.textContent = attemptsExpanded ? "Show fewer" : "Show more";
  }

  function emptyBucketMap() {
    return {};
  }

  function addBucket(map, key, correct) {
    if (!key) {
      return;
    }
    if (!map[key]) {
      map[key] = { correct: 0, total: 0 };
    }
    map[key].total += 1;
    if (correct) {
      map[key].correct += 1;
    }
  }

  function bucketAccuracy(bucket) {
    if (!bucket || !bucket.total) {
      return 0;
    }
    return Math.round((bucket.correct / bucket.total) * 1000) / 10;
  }

  function sortedBucketKeys(map) {
    return Object.keys(map).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function summarizeProgress(attempts) {
    attempts = (attempts || []).filter(isRegularStatAttempt);
    var summary = {
      attemptCount: attempts.length,
      lastAttempt: null,
      bestScore: null,
      latestScore: null,
      byTopic: emptyBucketMap(),
      byQualification: emptyBucketMap(),
      byDifficulty: emptyBucketMap(),
      detailedAnswers: 0,
      undetailedAttempts: 0
    };
    var newest = null;
    var i;
    var j;

    for (i = 0; i < attempts.length; i++) {
      var attempt = attempts[i];
      var score = attempt.score_pct == null ? null : Number(attempt.score_pct);
      if (score != null && !isNaN(score)) {
        if (summary.bestScore == null || score > summary.bestScore) {
          summary.bestScore = score;
        }
      }
      if (!newest || new Date(attempt.completed_at) > new Date(newest.completed_at)) {
        newest = attempt;
      }

      var answers = Array.isArray(attempt.answers) ? attempt.answers : [];
      var detailed = false;
      for (j = 0; j < answers.length; j++) {
        var answer = answers[j] || {};
        if (!answer.topic && !answer.difficulty && !(answer.qualifications && answer.qualifications.length)) {
          continue;
        }
        detailed = true;
        summary.detailedAnswers += 1;
        addBucket(summary.byTopic, answer.topic, !!answer.correct);
        addBucket(summary.byDifficulty, answer.difficulty, !!answer.correct);
        var quals = answer.qualifications || [];
        var q;
        if (!quals.length) {
          addBucket(summary.byQualification, "All Auxiliary", !!answer.correct);
        }
        for (q = 0; q < quals.length; q++) {
          addBucket(summary.byQualification, quals[q], !!answer.correct);
        }
      }
      if (!detailed) {
        summary.undetailedAttempts += 1;
      }
    }

    if (newest) {
      summary.lastAttempt = newest.completed_at;
      summary.latestScore = newest.score_pct == null ? null : Number(newest.score_pct);
    }
    return summary;
  }

  function weakestTopicNames(byTopic) {
    var keys = Object.keys(byTopic);
    if (keys.length < 2) {
      return [];
    }
    var lowest = null;
    var i;
    for (i = 0; i < keys.length; i++) {
      var accuracy = bucketAccuracy(byTopic[keys[i]]);
      if (lowest == null || accuracy < lowest) {
        lowest = accuracy;
      }
    }
    var weak = [];
    for (i = 0; i < keys.length; i++) {
      if (bucketAccuracy(byTopic[keys[i]]) === lowest) {
        weak.push(keys[i]);
      }
    }
    return weak.sort();
  }

  function progressTableHtml(title, map, weakNames) {
    var keys = sortedBucketKeys(map);
    var html = "<h4>" + escapeHtml(title) + "</h4>";
    if (!keys.length) {
      return html + "<p class=\"setup-help\">No detailed answers yet.</p>";
    }
    html += '<table class="progress-table"><thead><tr><th>Name</th><th>Correct</th><th>Accuracy</th></tr></thead><tbody>';
    var i;
    for (i = 0; i < keys.length; i++) {
      var key = keys[i];
      var bucket = map[key];
      var weak = weakNames && weakNames.indexOf(key) !== -1;
      html += '<tr' + (weak ? ' class="progress-weak"' : "") + ">";
      html += "<td>" + escapeHtml(key) + (weak ? " (weakest)" : "") + "</td>";
      html += "<td>" + bucket.correct + " / " + bucket.total + "</td>";
      html += "<td>" + bucketAccuracy(bucket) + "%</td>";
      html += "</tr>";
    }
    html += "</tbody></table>";
    return html;
  }

  function renderProgressSummary(summary) {
    if (!summary.attemptCount) {
      return "<p class=\"setup-help\">No saved attempts yet.</p>";
    }

    var html = '<div class="progress-summary">';
    html += "<p>Attempts: " + summary.attemptCount + "</p>";
    html += "<p>Last attempt: " + escapeHtml(formatAttemptDate(summary.lastAttempt)) + "</p>";
    html += "<p>Best score: " + (summary.bestScore == null ? "(none)" : escapeHtml(String(summary.bestScore)) + "%") + "</p>";
    html += "<p>Latest score: " + (summary.latestScore == null ? "(none)" : escapeHtml(String(summary.latestScore)) + "%") + "</p>";
    html += "</div>";

    var weak = weakestTopicNames(summary.byTopic);
    if (weak.length) {
      html += "<p>Weakest topic" + (weak.length === 1 ? "" : "s") + ": " + escapeHtml(weak.join(", ")) + "</p>";
    }
    if (summary.undetailedAttempts) {
      html += "<p class=\"setup-help\">" + summary.undetailedAttempts +
        " older attempt" + (summary.undetailedAttempts === 1 ? "" : "s") +
        " count toward totals only, because they have no per-question topic detail.</p>";
    }
    html += progressTableHtml("By topic", summary.byTopic, weak);
    html += progressTableHtml("By qualification", summary.byQualification);
    html += progressTableHtml("By difficulty", summary.byDifficulty);
    return html;
  }

  function renderMyProgress(attempts, note) {
    myProgressNoteEl.textContent = note || "";
    myProgressBodyEl.innerHTML = renderProgressSummary(summarizeProgress(attempts || []));
    renderMyChallengeProgress(attempts || []);
  }

  function readProgressAttempts() {
    if (authStubRequested()) {
      return Promise.resolve(readStubAttempts());
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    }

    return fetchAllRows(function () {
      return supabaseClient
        .from("progress_attempts")
        .select("id, email, completed_at, filters, question_count, correct_count, score_pct, answers, quiz_kind, challenge_week, challenge_track")
        .order("completed_at", { ascending: false })
        .order("id", { ascending: false });
    }, "Could not load progress.").catch(function () {
      return fetchAllRows(function () {
        return supabaseClient
          .from("quiz_attempts")
          .select("id, email, completed_at, filters, question_count, correct_count, score_pct, answers, quiz_kind, challenge_week, challenge_track")
          .order("completed_at", { ascending: false })
          .order("id", { ascending: false });
      }, "Could not load progress.");
    });
  }

  function trainerByKey(linkKey) {
    var i;
    for (i = 0; i < EXTERNAL_TRAINERS.length; i++) {
      if (EXTERNAL_TRAINERS[i].key === linkKey) {
        return EXTERNAL_TRAINERS[i];
      }
    }
    return null;
  }

  function readStubLinkClicks() {
    try {
      var parsed = JSON.parse(window.sessionStorage.getItem(STUB_LINK_CLICKS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStubLinkClicks(rows) {
    window.sessionStorage.setItem(STUB_LINK_CLICKS_KEY, JSON.stringify(rows));
  }

  function summarizeLinkClicks(rows, linkKey) {
    var count = 0;
    var last = "";
    var i;
    for (i = 0; i < (rows || []).length; i++) {
      if (rows[i].link_key !== linkKey) {
        continue;
      }
      count += 1;
      if (!last || String(rows[i].clicked_at) > String(last)) {
        last = rows[i].clicked_at;
      }
    }
    return { count: count, last: last };
  }

  function formatLinkClickSummary(summary) {
    var times = summary.count === 1 ? "time" : "times";
    if (!summary.count) {
      return "SAR Trainer opened: 0 times";
    }
    return "SAR Trainer opened: " + summary.count + " " + times + ", last on " + formatAttemptDate(summary.last);
  }

  function renderExternalTrainerLinks() {
    if (!sarTrainerLinkEl) {
      return;
    }
    sarTrainerLinkEl.hidden = !(currentUser && isActiveMember(currentMember));
  }

  function resetQuizFilters() {
    var boxes;
    var i;
    if (!bank) {
      return;
    }
    qualificationSelect.value = "All";
    topicSelect.value = "All";
    boxes = difficultyOptionsEl.querySelectorAll('input[name="difficulty"]');
    for (i = 0; i < boxes.length; i++) {
      boxes[i].checked = true;
    }
    if (difficultyDetailsEl) {
      difficultyDetailsEl.open = false;
    }
    renderReferenceChoices(referenceOptionsEl, bank.questions || [], "reference", []);
    if (referenceDetailsEl) {
      referenceDetailsEl.open = false;
    }
    if (sectionFilterEl) {
      sectionFilterEl.value = "";
    }
    limitSelect.value = normalizeQuestionLimit("10");
    updateDifficultySummary();
    updateReferenceSummary();
    updateMatchSummary();
  }

  function recordLinkClick(trainer) {
    var row = {
      email: currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : "",
      link_key: trainer.key,
      url: trainer.url,
      clicked_at: new Date().toISOString()
    };
    if (authStubRequested()) {
      var stubRows = readStubLinkClicks();
      stubRows.push(row);
      writeStubLinkClicks(stubRows);
      return Promise.resolve();
    }
    if (!supabaseClient) {
      return Promise.resolve();
    }
    return supabaseClient.from("link_clicks").insert({
      email: row.email,
      link_key: row.link_key,
      url: row.url
    }).then(function (result) {
      if (result.error) {
        throw new Error(result.error.message || "Could not save the link click.");
      }
    }).catch(function () {
      /* Opening the trainer must not wait on click tracking. */
    });
  }

  function readOwnLinkClicks() {
    if (authStubRequested()) {
      var email = currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : "stub.user@example.com";
      return Promise.resolve(readStubLinkClicks().filter(function (row) {
        return !row.email || String(row.email).toLowerCase() === email;
      }));
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Sign-in is not available."));
    }
    return fetchAllRows(function () {
      var query = supabaseClient
        .from("link_clicks")
        .select("id, email, link_key, url, clicked_at")
        .eq("link_key", "sar-trainer")
        .order("clicked_at", { ascending: false })
        .order("id", { ascending: false });
      if (currentUser && currentUser.id) {
        query = query.eq("user_id", currentUser.id);
      }
      return query;
    }, "Could not load SAR Trainer opens.");
  }

  function loadMyLinkClicks() {
    if (!myLinkClicksEl) {
      return;
    }
    if (!currentUser || !isActiveMember(currentMember)) {
      myLinkClicksEl.textContent = "";
      return;
    }
    readOwnLinkClicks().then(function (rows) {
      myLinkClicksEl.textContent = formatLinkClickSummary(summarizeLinkClicks(rows, "sar-trainer"));
    }).catch(function () {
      myLinkClicksEl.textContent = "SAR Trainer opens could not be loaded.";
    });
  }

  function renderAdminLinkClicks(members, clicks, note) {
    if (!adminLinkClicksEl) {
      return;
    }
    if (!isAdminMember(currentMember)) {
      adminLinkClicksEl.innerHTML = "";
      if (adminLinkClicksNoteEl) {
        adminLinkClicksNoteEl.textContent = "";
      }
      return;
    }
    adminLinkClicksNoteEl.textContent = note || "";
    var byEmail = {};
    var i;
    for (i = 0; i < (clicks || []).length; i++) {
      var click = clicks[i];
      if (click.link_key && click.link_key !== "sar-trainer") {
        continue;
      }
      var email = String(click.email || "").toLowerCase() || "(unknown)";
      if (!byEmail[email]) {
        byEmail[email] = { count: 0, last: "" };
      }
      byEmail[email].count += 1;
      if (!byEmail[email].last || String(click.clicked_at) > String(byEmail[email].last)) {
        byEmail[email].last = click.clicked_at;
      }
    }
    var emails = Object.keys(byEmail).sort();
    if (!emails.length) {
      adminLinkClicksEl.innerHTML = "<p class=\"setup-help\">No SAR Trainer opens yet.</p>";
      return;
    }
    var names = {};
    for (i = 0; i < (members || []).length; i++) {
      names[String(members[i].email || "").toLowerCase()] = members[i].display_name || members[i].email;
    }
    var html = '<table class="link-clicks-table"><thead><tr><th>Member</th><th>Email</th><th>Opens</th><th>Last opened</th></tr></thead><tbody>';
    for (i = 0; i < emails.length; i++) {
      html += "<tr><td>" + escapeHtml(names[emails[i]] || emails[i]) + "</td><td>" +
        escapeHtml(emails[i]) + "</td><td>" + byEmail[emails[i]].count + "</td><td>" +
        escapeHtml(byEmail[emails[i]].last ? formatAttemptDate(byEmail[emails[i]].last) : "(none)") +
        "</td></tr>";
    }
    html += "</tbody></table>";
    adminLinkClicksEl.innerHTML = html;
  }

  function loadAdminLinkClicks() {
    if (!isAdminMember(currentMember)) {
      renderAdminLinkClicks([], [], "");
      return;
    }
    if (authStubRequested()) {
      var stub = readStubAdminProgress();
      renderAdminLinkClicks(stub.members || [], readStubLinkClicks(), "Stub SAR Trainer opens stay in this browser tab only.");
      return;
    }
    if (!supabaseClient) {
      renderAdminLinkClicks([], [], "Could not load external trainer use.");
      return;
    }
    adminLinkClicksNoteEl.textContent = "Loading external trainer use…";
    Promise.all([
      fetchAllRows(function () {
        return supabaseClient.from("members").select("email, display_name").order("email", { ascending: true });
      }, "Could not load members."),
      fetchAllRows(function () {
        return supabaseClient.from("link_clicks").select("id, email, link_key, clicked_at").eq("link_key", "sar-trainer").order("clicked_at", { ascending: false }).order("id", { ascending: false });
      }, "Could not load external trainer use.")
    ]).then(function (results) {
      renderAdminLinkClicks(results[0] || [], results[1] || [], "");
    }).catch(function (error) {
      renderAdminLinkClicks([], [], error.message || "Could not load external trainer use.");
    });
  }

  function loadMyProgress() {
    myProgressNoteEl.textContent = "Loading progress…";
    myProgressBodyEl.innerHTML = "";
    loadMyLinkClicks();
    readProgressAttempts()
      .then(function (attempts) {
        var own = attempts;
        if (authStubRequested()) {
          renderMyProgress(own, "Stub progress uses attempts saved in this browser tab only.");
          missedQuestionIds = missedIdsFromAttempts(own);
          heldQuestionIds = heldIdsFromAttempts(own);
          renderMissedControls();
          updateMatchSummary();
          return;
        }
        var email = currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : "";
        var filtered = [];
        var i;
        for (i = 0; i < own.length; i++) {
          if (!own[i].email || String(own[i].email).toLowerCase() === email) {
            filtered.push(own[i]);
          }
        }
        renderMyProgress(filtered, "");
        missedQuestionIds = missedIdsFromAttempts(filtered);
        heldQuestionIds = heldIdsFromAttempts(filtered);
        renderMissedControls();
        updateMatchSummary();
      })
      .catch(function () {
        renderMyProgress([], "Could not load progress.");
      });
  }

  function seedStubAdminProgress() {
    if (window.sessionStorage.getItem(STUB_ADMIN_PROGRESS_KEY)) {
      return;
    }
    var payload = {
      members: [
        {
          email: "stub.user@example.com",
          display_name: "Stub Admin",
          qualifications: ["Crew"],
          role: "admin",
          active: true
        },
        {
          email: "crew.member@example.com",
          display_name: "Stub Crew Member",
          qualifications: ["Crew", "Coxswain"],
          role: "member",
          active: true
        }
      ],
      attempts: [
        {
          email: "crew.member@example.com",
          completed_at: "2026-12-20T15:00:00.000Z",
          question_count: 2,
          correct_count: 1,
          score_pct: 50,
          answers: [
            { id: "sample-mc-pfd", correct: true, topic: "Personal flotation", difficulty: "basic", qualifications: ["Crew"] },
            { id: "sample-tf-alcohol", correct: false, topic: "Safe operation", difficulty: "basic", qualifications: ["Crew", "Coxswain"] }
          ]
        },
        {
          email: "crew.member@example.com",
          completed_at: "2026-12-18T15:00:00.000Z",
          question_count: 3,
          correct_count: 2,
          score_pct: 66.7,
          answers: [
            { id: "old-1", correct: true },
            { id: "old-2", correct: true },
            { id: "old-3", correct: false }
          ]
        }
      ]
    };
    window.sessionStorage.setItem(STUB_ADMIN_PROGRESS_KEY, JSON.stringify(payload));
  }

  function readStubAdminProgress() {
    seedStubAdminProgress();
    try {
      return JSON.parse(window.sessionStorage.getItem(STUB_ADMIN_PROGRESS_KEY) || "{}");
    } catch (error) {
      return { members: [], attempts: [] };
    }
  }

  function attemptsForEmail(attempts, email) {
    var matched = [];
    var i;
    var target = String(email || "").toLowerCase();
    for (i = 0; i < attempts.length; i++) {
      if (String(attempts[i].email || "").toLowerCase() === target) {
        matched.push(attempts[i]);
      }
    }
    return matched;
  }

  function averageScore(attempts) {
    if (!attempts.length) {
      return null;
    }
    var total = 0;
    var count = 0;
    var i;
    for (i = 0; i < attempts.length; i++) {
      if (attempts[i].score_pct != null && !isNaN(Number(attempts[i].score_pct))) {
        total += Number(attempts[i].score_pct);
        count += 1;
      }
    }
    return count ? Math.round((total / count) * 10) / 10 : null;
  }

  function renderAdminProgress(members, attempts, note) {
    if (!isAdminMember(currentMember)) {
      adminProgressEl.hidden = true;
      return;
    }
    adminProgressNoteEl.textContent = note || "";
    if (!members.length) {
      adminProgressListEl.innerHTML = "<p class=\"setup-help\">No members found.</p>";
      return;
    }

    var html = "";
    var i;
    for (i = 0; i < members.length; i++) {
      var member = members[i];
      var memberAttempts = attemptsForEmail(attempts, member.email);
      var summary = summarizeProgress(memberAttempts);
      html += '<article class="member-progress" data-member-email="' + escapeHtml(member.email) + '">';
      html += "<p><strong>" + escapeHtml(member.display_name || member.email) + "</strong></p>";
      html += "<p>" + escapeHtml(member.email) + "</p>";
      html += "<p>Qualifications: " + escapeHtml((member.qualifications || []).join(", ") || "(none)") + "</p>";
      html += "<p>Attempts: " + summary.attemptCount +
        " · Average: " + (averageScore(memberAttempts) == null ? "(none)" : averageScore(memberAttempts) + "%") +
        " · Last attempt: " + (summary.lastAttempt ? escapeHtml(formatAttemptDate(summary.lastAttempt)) : "(none)") +
        "</p>";
      html += '<button type="button" class="restart-button" data-progress-expand="' +
        escapeHtml(member.email) + '">Show topic breakdown</button>';
      html += '<div class="member-progress-detail" hidden></div>';
      html += "</article>";
    }
    adminProgressListEl.innerHTML = html;
    adminProgressListEl._attempts = attempts;
  }

  function loadAdminProgress() {
    if (!isAdminMember(currentMember)) {
      adminProgressEl.hidden = true;
      return;
    }

    if (authStubRequested()) {
      var stub = readStubAdminProgress();
      var attempts = (stub.attempts || []).concat(readStubAttempts().map(function (attempt) {
        attempt.email = attempt.email || "stub.user@example.com";
        return attempt;
      }));
      renderAdminProgress(stub.members || [], attempts, "Stub member progress stays in this browser tab only.");
      return;
    }

    if (!supabaseClient) {
      renderAdminProgress([], [], "Could not load member progress.");
      return;
    }

    adminProgressNoteEl.textContent = "Loading member progress…";
    adminProgressListEl.innerHTML = "";

    Promise.all([
      fetchAllRows(function () {
        return supabaseClient
          .from("members")
          .select("email, display_name, qualifications, role, active")
          .order("email", { ascending: true });
      }, "Could not load members."),
      readProgressAttempts()
    ]).then(function (results) {
      renderAdminProgress(results[0] || [], results[1] || [], "");
    }).catch(function (error) {
      renderAdminProgress([], [], error.message || "Could not load member progress.");
    });
  }

  function loadRecentAttempts() {
    if (authStubRequested()) {
      renderRecentAttempts(
        readStubAttempts().slice(0, 10),
        "Stub attempts stay in this browser tab only. They are not saved to Supabase."
      );
      return;
    }

    if (!supabaseClient) {
      renderRecentAttempts([], "Recent attempts are unavailable until sign-in is ready.");
      return;
    }

    recentAttemptsNoteEl.textContent = "Loading recent attempts…";
    recentAttemptsListEl.innerHTML = "";

    supabaseClient
      .from("quiz_attempts")
      .select("completed_at, filters, question_count, correct_count, score_pct")
      .order("completed_at", { ascending: false })
      .limit(10)
      .then(function (result) {
        if (result.error) {
          renderRecentAttempts([], "Could not load recent attempts.");
          return;
        }
        renderRecentAttempts(result.data || [], "");
      })
      .catch(function () {
        renderRecentAttempts([], "Could not load recent attempts.");
      });
  }

  function missedCountForResult(result) {
    var count = 0;
    var i;
    if (!result || !result.review) {
      return 0;
    }
    for (i = 0; i < result.review.length; i++) {
      if (!result.review[i].correct) {
        count += 1;
      }
    }
    return count;
  }

  function updateResultsActionButtons() {
    var missedCount = missedCountForResult(lastQuizResult);
    if (resultsReviewMissedButton) {
      resultsReviewMissedButton.disabled = missedCount === 0;
      resultsReviewMissedButton.textContent = missedCount ? "Review missed" : "No missed questions";
      resultsReviewMissedButton.setAttribute("aria-pressed", resultsReviewMode === "missed" ? "true" : "false");
    }
    if (resultsReviewAllButton) {
      resultsReviewAllButton.disabled = false;
      resultsReviewAllButton.setAttribute("aria-pressed", resultsReviewMode === "all" ? "true" : "false");
    }
  }

  function renderReviewItems(result, mode) {
    var html = "";
    var i;
    if (!result || !mode) {
      reviewListEl.innerHTML = "";
      return;
    }
    for (i = 0; i < result.review.length; i++) {
      var item = result.review[i];
      var q = item.question;
      if (mode === "missed" && item.correct) {
        continue;
      }
      html += '<article class="review-item">';
      html += "<h3>Question " + (i + 1) + ": " + escapeHtml(q.prompt) + "</h3>";
      var reviewImages = questionImageList(q);
      for (var imageIndex = 0; imageIndex < reviewImages.length; imageIndex++) {
        html += imageFigureHtml(reviewImages[imageIndex]);
      }
      html +=
        '<p class="review-meta">' +
        escapeHtml(q.type) + " · " +
        escapeHtml(q.difficulty) + " · " +
        escapeHtml(q.topic) + " · " +
        escapeHtml(formatQuestionQualifications(q.qualifications)) +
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
        referenceHtml(q) + "</p>";
      html += disputeBlockHtml(q);
      html += "</article>";
    }

    reviewListEl.innerHTML = html;
    bindReviewImageControls();
  }

  function disputeBlockHtml(question) {
    var disputed = !!openDisputeQuestionIds[question.id];
    var html = '<div class="dispute-block" data-question-id="' + escapeHtml(question.id) + '">';
    if (disputed) {
      html += '<button type="button" class="restart-button dispute-button" disabled>Disputed ✓</button>';
    } else {
      html += '<button type="button" class="restart-button dispute-button" data-dispute-open="' +
        escapeHtml(question.id) + '">Dispute answer</button>';
      html += '<form class="dispute-form" hidden data-dispute-form="' + escapeHtml(question.id) + '">';
      html += '<label>Comment (optional)<textarea maxlength="1000" rows="3" data-dispute-comment></textarea></label>';
      html += '<button type="submit" class="restart-button">Submit</button>';
      html += '<button type="button" class="restart-button" data-dispute-cancel="' + escapeHtml(question.id) + '">Cancel</button>';
      html += '<p class="setup-help" data-dispute-error hidden></p>';
      html += "</form>";
    }
    html += "</div>";
    return html;
  }

  function setResultsReviewMode(mode) {
    if (!lastQuizResult) {
      return;
    }
    if (mode === "missed" && missedCountForResult(lastQuizResult) === 0) {
      return;
    }
    resultsReviewMode = resultsReviewMode === mode ? "" : mode;
    updateResultsActionButtons();
    loadMyOpenDisputes().then(function () {
      renderReviewItems(lastQuizResult, resultsReviewMode);
    });
  }

  function renderReview(result) {
    lastQuizResult = result;
    resultsReviewMode = "";
    if (restartButton) {
      restartButton.textContent = returnSetupView === "challenges" ? "Return to Weekly Challenges" : "Return to filters";
    }
    scoreLineEl.textContent =
      "Score: " + result.score + " out of " + result.total +
      " (" + Math.round((result.score / result.total) * 100) + "%)";

    updateResultsActionButtons();
    renderReviewItems(result, "");
    setupEl.hidden = true;
    surveyEl.hidden = true;
    resultsEl.hidden = false;
    setStatus("");
    saveAttempt(result);
    window.scrollTo(0, 0);
  }

  function setChallengeHeading(message) {
    var heading = document.getElementById("quizChallengeHeading");
    if (!heading) {
      return;
    }
    heading.hidden = !message;
    heading.textContent = message || "";
  }

  function readStubChallenges() {
    try {
      var raw = window.sessionStorage.getItem(STUB_CHALLENGES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStubChallenges(rows) {
    window.sessionStorage.setItem(STUB_CHALLENGES_KEY, JSON.stringify(rows));
  }

  function currentChallengeWeek() {
    return window.UscgaChallengeWeek
      ? window.UscgaChallengeWeek.challengeWeekStart(new Date())
      : "";
  }

  function challengeAttemptFor(attempts, week, track, kind) {
    var i;
    for (i = 0; i < (attempts || []).length; i++) {
      var attempt = attempts[i];
      if (attemptKind(attempt) === kind &&
          String(attempt.challenge_week || "") === String(week) &&
          attempt.challenge_track === track) {
        return attempt;
      }
    }
    return null;
  }

  function heldQuestionsInChallenge(questionIds) {
    var held = {};
    var count = 0;
    heldQuestionIds.forEach(function (id) {
      held[id] = true;
    });
    (questionIds || []).forEach(function (id) {
      if (held[id]) {
        count += 1;
      }
    });
    return count;
  }

  function stubChallengeQuestions(track) {
    return ((bank && bank.questions) || []).filter(function (question) {
      return window.UscgaChallengeWeek && window.UscgaChallengeWeek.questionMatchesTrack(question, track);
    });
  }

  function getStubWeeklyChallenge(track, week) {
    var rows = readStubChallenges();
    var i;
    if (CHALLENGE_TRACKS.indexOf(track) === -1) {
      return Promise.reject(new Error("Challenge track must be surface, aviation, or general."));
    }
    for (i = 0; i < rows.length; i++) {
      if (rows[i].week_start === week && rows[i].track === track) {
        return Promise.resolve(rows[i]);
      }
    }
    var eligible = stubChallengeQuestions(track).map(function (question) {
      return question.id;
    });
    var used = [];
    rows.forEach(function (row) {
      if (row.track === track && row.week_start < week) {
        used = used.concat(row.question_ids || []);
      }
    });
    var picked = window.UscgaChallengeWeek.pickChallengeQuestionIds(eligible, used, 20);
    if (picked.length < 20) {
      return Promise.reject(new Error("Not enough active questions are available for this challenge."));
    }
    var created = {
      week_start: week,
      track: track,
      question_ids: picked,
      created_at: new Date().toISOString()
    };
    rows.push(created);
    writeStubChallenges(rows);
    return Promise.resolve(created);
  }

  function getWeeklyChallenge(track, week) {
    if (authStubRequested()) {
      return getStubWeeklyChallenge(track, week);
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Challenges are unavailable until sign-in is ready."));
    }
    return supabaseClient.rpc("get_weekly_challenge", {
      p_track: track,
      p_week_start: week
    }).then(function (result) {
      if (result.error) {
        throw new Error(result.error.message || "Could not load the weekly challenge.");
      }
      var row = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!row) {
        throw new Error("Could not load the weekly challenge.");
      }
      return row;
    });
  }

  function listChallengeWeeks() {
    if (authStubRequested()) {
      return Promise.resolve(readStubChallenges());
    }
    if (!supabaseClient) {
      return Promise.resolve([]);
    }
    return fetchAllRows(function () {
      return supabaseClient
        .from("challenge_weeks")
        .select("week_start, track, question_ids, created_at")
        .order("week_start", { ascending: false });
    }, "Could not load past challenges.");
  }

  function challengeTrackLabel(track) {
    if (track === "aviation") {
      return "Aviation";
    }
    if (track === "general") {
      return "All Auxiliary";
    }
    return "Surface";
  }

  function challengeTrackTitle(track) {
    return challengeTrackLabel(track) + " Challenge";
  }

  function renderChallengeCard(track, attempts, weekRow) {
    var prefix = CHALLENGE_TRACKS.indexOf(track) === -1 ? "surface" : track;
    var weekEl = document.getElementById(prefix + "ChallengeWeek");
    var statusEl = document.getElementById(prefix + "ChallengeStatus");
    var holdEl = document.getElementById(prefix + "ChallengeHold");
    var takeEl = document.getElementById(prefix + "ChallengeTake");
    var weekApi = window.UscgaChallengeWeek;
    var week = currentChallengeWeek();
    var done = challengeAttemptFor(attempts, week, track, "challenge");
    var heldCount = weekRow ? heldQuestionsInChallenge(weekRow.question_ids) : 0;
    if (weekEl && weekApi) {
      weekEl.textContent = "This week: " + weekApi.formatChallengeWeekRange(week) +
        ". Next challenge opens " + weekApi.formatChallengeDay(weekApi.nextChallengeWeek(week)) + " at 12:00 AM ET.";
    }
    if (holdEl) {
      holdEl.hidden = !heldCount;
      holdEl.textContent = heldCount
        ? heldCount + " recently missed question" + (heldCount === 1 ? "" : "s") +
          " on hold " + (heldCount === 1 ? "is" : "are") + " in this week's challenge, because the set is the same for everyone."
        : "";
    }
    if (done) {
      if (statusEl) {
        statusEl.textContent = "Completed: " + done.correct_count + "/" + done.question_count +
          ". Next challenge opens " + weekApi.formatChallengeDay(weekApi.nextChallengeWeek(week)) + ".";
      }
      if (takeEl) {
        takeEl.disabled = true;
        takeEl.textContent = "Completed " + done.correct_count + "/" + done.question_count;
      }
    } else {
      if (statusEl) {
        statusEl.textContent = "Not taken yet. One scored attempt this week.";
      }
      if (takeEl) {
        takeEl.disabled = false;
        takeEl.textContent = "Take";
      }
    }
  }

  function renderPastChallenges(weeks, attempts) {
    var list = document.getElementById("pastChallengesList");
    var current = currentChallengeWeek();
    var html = "";
    if (!list) {
      return;
    }
    (weeks || []).filter(function (row) {
      return row.week_start < current;
    }).forEach(function (row) {
      var practice = challengeAttemptFor(attempts, row.week_start, row.track, "challenge-practice");
      var label = challengeTrackLabel(row.track) + " · " +
        window.UscgaChallengeWeek.formatChallengeWeekRange(row.week_start);
      html += '<div class="past-challenge-row">';
      html += "<span>" + escapeHtml(label) + "</span>";
      if (practice) {
        html += "<span>Practice " + practice.correct_count + "/" + practice.question_count + "</span>";
      }
      html += '<button type="button" class="restart-button" data-challenge-practice="' +
        escapeHtml(row.track) + '" data-challenge-week="' + escapeHtml(row.week_start) +
        '">Practice</button>';
      html += "</div>";
    });
    list.innerHTML = html || "<p class=\"setup-help\">No past challenges yet.</p>";
  }

  function renderMyChallengeProgress(attempts) {
    var body = document.getElementById("myChallengeBody");
    var note = document.getElementById("myChallengeNote");
    var rows = (attempts || []).filter(function (attempt) {
      return attemptKind(attempt) === "challenge";
    });
    var total = 0;
    var html = "";
    if (!body) {
      return;
    }
    rows.forEach(function (attempt) {
      total += Number(attempt.correct_count || 0);
    });
    if (note) {
      note.textContent = rows.length
        ? "Challenges taken: " + rows.length + ". Average score: " +
          (rows.length ? (Math.round((total / rows.length) * 10) / 10) : 0) + "/20."
        : "No counted challenges yet.";
    }
    rows.forEach(function (attempt) {
      html += "<p>" + escapeHtml(challengeTrackLabel(attempt.challenge_track) +
        " · " + window.UscgaChallengeWeek.formatChallengeWeekRange(attempt.challenge_week) +
        " · " + attempt.correct_count + "/" + attempt.question_count) + "</p>";
    });
    body.innerHTML = html;
  }

  function loadChallenges() {
    var week = currentChallengeWeek();
    if (!currentUser || !isActiveMember(currentMember) || !week) {
      return Promise.resolve();
    }
    return Promise.all(CHALLENGE_TRACKS.map(function (track) {
      return getWeeklyChallenge(track, week).catch(function (error) {
        return { error: error.message, track: track };
      });
    }).concat([
      listChallengeWeeks().catch(function () {
        return [];
      }),
      readProgressAttempts().catch(function () {
        return [];
      })
    ])).then(function (results) {
      var attempts = ownAttempts(results[CHALLENGE_TRACKS.length + 1] || []);
      var statusEl;
      challengeWeekRows = results[CHALLENGE_TRACKS.length] || [];
      challengeAttemptsCache = attempts;
      CHALLENGE_TRACKS.forEach(function (track, index) {
        renderChallengeCard(track, attempts, results[index] && results[index].question_ids ? results[index] : null);
        if (results[index] && results[index].error) {
          statusEl = document.getElementById(track + "ChallengeStatus");
          if (statusEl) {
            statusEl.textContent = results[index].error;
          }
        }
      });
      renderPastChallenges(challengeWeekRows, attempts);
    });
  }

  function startChallenge(track, week, practice) {
    if (!currentUser || !isActiveMember(currentMember)) {
      showSignedOut("Sign in with Google to open the quiz.");
      return;
    }
    if (!practice && challengeAttemptFor(challengeAttemptsCache, week, track, "challenge")) {
      return;
    }
    getWeeklyChallenge(track, week).then(function (row) {
      var questions = (row.question_ids || []).map(activeQuestionById).filter(Boolean);
      if (questions.length !== (row.question_ids || []).length) {
        throw new Error("Some challenge questions are no longer available.");
      }
      activeChallenge = {
        track: track,
        week: week,
        practice: !!practice
      };
      returnSetupView = "challenges";
      activeQuestions = prepareQuizQuestions(questions);
      activeFilters = currentFilterSnapshot();
      activeFilters.mode = "challenge";
      activeFilters.practice = !!practice;
      activeFilters.challengeWeek = week;
      activeFilters.challengeTrack = track;
      activeFilters.limit = "all";
      setQuizHoldNote("");
      setChallengeHeading(
        (practice ? "Practice · " : "") +
        challengeTrackTitle(track) +
        " · " + window.UscgaChallengeWeek.formatChallengeWeekRange(week) +
        " · no time limit"
      );
      quizStartedAt = new Date().toISOString();
      resultsEl.hidden = true;
      setupEl.hidden = true;
      surveyEl.hidden = false;
      reviewListEl.innerHTML = "";
      lastQuizResult = null;
      resultsReviewMode = "";
      lastAttemptId = null;
      setSaveStatus("", "");
      disposeSurvey();
      currentSurvey = new Survey.Model(toSurveyJson(activeQuestions));
      attachQuestionImages(currentSurvey);
      currentSurvey.onComplete.add(function (sender) {
        renderReview(gradeQuiz(activeQuestions, sender.data));
      });
      currentSurvey.render(surveyEl);
      setStatus("");
      window.scrollTo(0, 0);
    }).catch(function (error) {
      setStatus(error.message || "Could not start the challenge.", true);
    });
  }

  function startQuiz() {
    if (!currentUser || !isActiveMember(currentMember)) {
      showSignedOut("Sign in with Google to open the quiz.");
      return;
    }
    activeChallenge = null;
    returnSetupView = "quiz";
    setChallengeHeading("");
    var matches = matchingQuestions();
    var available = availableMatchingQuestions();
    if (available.length === 0) {
      updateMatchSummary();
      return;
    }

    activeQuestions = applyLimit(available).map(shuffleQuizChoices);
    if (activeQuestions.length < plannedQuizLength(matches.length)) {
      setQuizHoldNote(holdNoteText(matches.length - available.length, activeQuestions.length));
    } else {
      setQuizHoldNote("");
    }
    activeFilters = currentFilterSnapshot();
    quizStartedAt = new Date().toISOString();
    resultsEl.hidden = true;
    setupEl.hidden = true;
    surveyEl.hidden = false;
    reviewListEl.innerHTML = "";
    lastQuizResult = null;
    resultsReviewMode = "";
    lastAttemptId = null;
    setSaveStatus("", "");

    disposeSurvey();
    currentSurvey = new Survey.Model(toSurveyJson(activeQuestions));
    attachQuestionImages(currentSurvey);
    currentSurvey.onComplete.add(function (sender) {
      renderReview(gradeQuiz(activeQuestions, sender.data));
    });
    currentSurvey.render(surveyEl);
    setStatus("");
    window.scrollTo(0, 0);
  }

  function ownAttempts(attempts) {
    if (authStubRequested()) {
      return attempts || [];
    }
    var email = currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : "";
    return (attempts || []).filter(function (attempt) {
      return !attempt.email || String(attempt.email).toLowerCase() === email;
    });
  }

  function activeQuestionById(id) {
    var questions = (bank && bank.questions) || [];
    var i;
    for (i = 0; i < questions.length; i++) {
      if (questions[i].id === id) {
        return questions[i];
      }
    }
    return null;
  }

  function missedIdsFromAttempts(attempts) {
    var state = {};
    var sorted = (attempts || []).slice().sort(function (a, b) {
      return new Date(a.completed_at || 0) - new Date(b.completed_at || 0);
    });
    var i;
    var j;
    for (i = 0; i < sorted.length; i++) {
      if (attemptKind(sorted[i]) === "challenge-practice") {
        continue;
      }
      var answers = Array.isArray(sorted[i].answers) ? sorted[i].answers : [];
      for (j = 0; j < answers.length; j++) {
        var answer = answers[j] || {};
        if (!answer.id) {
          continue;
        }
        if (answer.correct === false) {
          state[answer.id] = { inPool: true, streak: 0 };
        } else if (answer.correct === true && state[answer.id] && state[answer.id].inPool) {
          state[answer.id].streak += 1;
          if (state[answer.id].streak >= 2) {
            state[answer.id].inPool = false;
          }
        }
      }
    }
    return Object.keys(state).filter(function (id) {
      return state[id].inPool && activeQuestionById(id);
    });
  }

  function heldIdsFromAttempts(attempts) {
    var ids = window.UscgaMissHold ? window.UscgaMissHold.heldQuestionIds(attempts) : [];
    return ids.filter(function (id) {
      return !!activeQuestionById(id);
    });
  }

  function renderMissedControls() {
    var count = missedQuestionIds.length;
    var showPractice = !!(currentUser && isActiveMember(currentMember));
    if (reviewMissedButton) {
      reviewMissedButton.disabled = count === 0;
      reviewMissedButton.textContent = count ? "Practice past misses (" + count + ")" : "No past misses";
    }
    if (pastMissesHelpEl) {
      pastMissesHelpEl.hidden = !showPractice;
    }
    if (myMissedCountEl) {
      myMissedCountEl.textContent = "Past misses to practice: " + count;
    }
    if (myHoldCountEl) {
      myHoldCountEl.textContent = "Recently missed questions on hold: " + heldQuestionIds.length;
    }
  }

  function loadMissedPool() {
    if (!currentUser || !isActiveMember(currentMember)) {
      missedQuestionIds = [];
      renderMissedControls();
      return Promise.resolve([]);
    }
    return readProgressAttempts().then(function (attempts) {
      var own = ownAttempts(attempts);
      missedQuestionIds = missedIdsFromAttempts(own);
      heldQuestionIds = heldIdsFromAttempts(own);
      renderMissedControls();
      updateMatchSummary();
      return missedQuestionIds;
    }).catch(function () {
      missedQuestionIds = [];
      heldQuestionIds = [];
      renderMissedControls();
      updateMatchSummary();
      return [];
    });
  }

  function startReviewQuiz() {
    if (!currentUser || !isActiveMember(currentMember)) {
      showSignedOut("Sign in with Google to open the quiz.");
      return;
    }
    var questions = missedQuestionIds.map(activeQuestionById).filter(Boolean);
    if (!questions.length) {
      renderMissedControls();
      return;
    }
    activeChallenge = null;
    returnSetupView = "quiz";
    setChallengeHeading("");
    activeQuestions = prepareQuizQuestions(questions);
    activeFilters = currentFilterSnapshot();
    activeFilters.mode = "review";
    setQuizHoldNote("");
    activeFilters.limit = "all";
    quizStartedAt = new Date().toISOString();
    resultsEl.hidden = true;
    setupEl.hidden = true;
    surveyEl.hidden = false;
    reviewListEl.innerHTML = "";
    lastQuizResult = null;
    resultsReviewMode = "";
    lastAttemptId = null;
    setSaveStatus("", "");
    disposeSurvey();
    currentSurvey = new Survey.Model(toSurveyJson(activeQuestions));
    attachQuestionImages(currentSurvey);
    currentSurvey.onComplete.add(function (sender) {
      renderReview(gradeQuiz(activeQuestions, sender.data));
    });
    currentSurvey.render(surveyEl);
    setStatus("");
    window.scrollTo(0, 0);
  }

  function fetchJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not load " + url + " (HTTP " + response.status + ")");
      }
      return response.json();
    });
  }

  function showBankNotice(message) {
    if (!bankNoticeEl) {
      return;
    }
    if (!message) {
      bankNoticeEl.hidden = true;
      bankNoticeEl.textContent = "";
      return;
    }
    bankNoticeEl.hidden = false;
    bankNoticeEl.textContent = message;
  }

  function rowToQuestion(row) {
    var question = {
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      correctAnswer: row.correct_answer,
      explanation: row.explanation || "",
      difficulty: row.difficulty,
      qualifications: row.qualifications || [],
      topic: row.topic || "",
      active: row.active !== false
    };
    if (row.type === "matching") {
      question.choices = {
        rows: row.choices || [],
        columns: row.match_columns || []
      };
    } else if (row.choices) {
      question.choices = row.choices;
    }
    if (row.reference_id) {
      question.referenceId = row.reference_id;
    }
    if (row.reference_detail) {
      question.referenceDetail = row.reference_detail;
    }
    if (row.reference) {
      question.reference = row.reference;
    }
    if (row.image) {
      question.image = row.image;
    }
    return question;
  }

  function questionToRow(question) {
    var row = {
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      choices: null,
      match_columns: null,
      correct_answer: question.correctAnswer,
      explanation: question.explanation || "",
      difficulty: question.difficulty,
      qualifications: question.qualifications || [],
      topic: question.topic || "",
      reference_id: question.referenceId || null,
      reference_detail: question.referenceDetail || null,
      reference: question.reference || null,
      image: question.image || null,
      active: question.active !== false
    };
    if (question.type === "matching") {
      row.choices = (question.choices && question.choices.rows) || [];
      row.match_columns = (question.choices && question.choices.columns) || [];
    } else if (question.choices) {
      row.choices = question.choices;
    }
    return row;
  }

  function readStubQuestions() {
    try {
      return JSON.parse(window.sessionStorage.getItem(STUB_QUESTIONS_KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  function writeStubQuestions(rows) {
    window.sessionStorage.setItem(STUB_QUESTIONS_KEY, JSON.stringify(rows));
  }

  function stampStubQuestionDates(rows) {
    var changed = false;
    (rows || []).forEach(function (row) {
      if (!row.updated_at && !row.created_at) {
        row.created_at = "2026-12-31T17:00:00.000Z";
        row.updated_at = "2026-12-31T17:00:00.000Z";
        changed = true;
      }
    });
    if (changed) {
      writeStubQuestions(rows);
    }
    return rows;
  }

  function seedStubQuestions() {
    var existing = readStubQuestions();
    if (existing) {
      return Promise.resolve(stampStubQuestionDates(existing));
    }
    return fetchJson(QUESTION_BANK_URL).then(function (data) {
      var rows = (data.questions || []).map(function (question) {
        var row = questionToRow(question);
        row.active = true;
        return row;
      });
      writeStubQuestions(rows);
      return stampStubQuestionDates(rows);
    });
  }

  function fetchAllRows(buildQuery, errorMessage) {
    var pageSize = 1000;
    var rows = [];
    function loadPage(from) {
      return buildQuery().range(from, from + pageSize - 1).then(function (result) {
        var page;
        if (result.error) {
          throw new Error(result.error.message || errorMessage);
        }
        page = result.data || [];
        rows = rows.concat(page);
        if (page.length < pageSize) {
          return rows;
        }
        return loadPage(from + pageSize);
      });
    }
    return loadPage(0);
  }

  function formatCount(value) {
    return Number(value || 0).toLocaleString("en-US");
  }

  function questionsInDatabaseLabel(count) {
    var n = Number(count || 0);
    return formatCount(n) + (n === 1 ? " question in the database" : " questions in the database");
  }

  function questionsMatchFiltersLabel(matchCount, totalCount) {
    var matched = Number(matchCount || 0);
    var total = Number(totalCount || 0);
    var noun = total === 1 ? "question" : "questions";
    var verb = matched === 1 ? "matches" : "match";
    return formatCount(matched) + " of " + formatCount(total) + " " + noun +
      " in the database " + verb + " your filters";
  }

  function searchInputNarrowsList(value) {
    return String(value || "").replace(/"/g, "").replace(/\s+/g, "").length >= 2;
  }

  function parseQuestionSearch(value) {
    var text = String(value || "");
    var terms = [];
    var phrases = [];
    var i = 0;
    while (i < text.length) {
      while (i < text.length && /\s/.test(text.charAt(i))) {
        i += 1;
      }
      if (i >= text.length) {
        break;
      }
      if (text.charAt(i) === '"') {
        i += 1;
        var phraseStart = i;
        while (i < text.length && text.charAt(i) !== '"') {
          i += 1;
        }
        var phrase = text.slice(phraseStart, i).trim();
        if (text.charAt(i) === '"') {
          i += 1;
        }
        if (phrase) {
          phrases.push(phrase.toLowerCase());
        }
      } else {
        var termStart = i;
        while (i < text.length && !/\s/.test(text.charAt(i)) && text.charAt(i) !== '"') {
          i += 1;
        }
        var term = text.slice(termStart, i);
        if (term) {
          terms.push(term.toLowerCase());
        }
      }
    }
    return { terms: terms, phrases: phrases };
  }

  function pushSearchText(parts, value) {
    if (value == null || value === "") {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(function (item) {
        pushSearchText(parts, item);
      });
      return;
    }
    if (typeof value === "object") {
      pushSearchText(parts, value.text);
      pushSearchText(parts, value.value);
      return;
    }
    parts.push(String(value));
  }

  function imageFileName(src) {
    var path = String(src || "").split("?")[0].split("#")[0];
    var bits = path.split("/");
    return bits[bits.length - 1] || "";
  }

  function questionSearchHaystack(row) {
    var question = rowToQuestion(row);
    var image = row.image || {};
    var parts = [];
    pushSearchText(parts, row.id);
    pushSearchText(parts, row.prompt);
    if (row.type === "matching") {
      pushSearchText(parts, row.choices);
      pushSearchText(parts, row.match_columns);
    } else {
      pushSearchText(parts, row.choices);
    }
    pushSearchText(parts, formatCorrectAnswer(question));
    pushSearchText(parts, row.explanation);
    pushSearchText(parts, row.topic);
    pushSearchText(parts, row.reference_id || row.referenceId);
    pushSearchText(parts, row.reference_detail || row.referenceDetail);
    pushSearchText(parts, imageFileName(image.src || row.imageSrc));
    pushSearchText(parts, image.alt || row.imageAlt);
    pushSearchText(parts, image.caption || row.imageCaption);
    return parts.join(" ").toLowerCase();
  }

  function questionMatchesSearch(row, parsed) {
    var haystack = questionSearchHaystack(row);
    var i;
    for (i = 0; i < parsed.terms.length; i++) {
      if (haystack.indexOf(parsed.terms[i]) === -1) {
        return false;
      }
    }
    for (i = 0; i < parsed.phrases.length; i++) {
      if (haystack.indexOf(parsed.phrases[i]) === -1) {
        return false;
      }
    }
    return true;
  }

  function fetchQuestionRows(includeRetired) {
    if (authStubRequested()) {
      if (stubParam("questions") === "fail") {
        return Promise.reject(new Error("Could not load questions from Supabase."));
      }
      return seedStubQuestions().then(function (rows) {
        if (includeRetired && isAdminMember(currentMember)) {
          return rows.slice();
        }
        return rows.filter(function (row) {
          return row.active !== false;
        });
      });
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Supabase is not available, so questions could not be loaded."));
    }
    return fetchAllRows(function () {
      var query = supabaseClient.from("questions").select("*").order("id");
      if (!includeRetired) {
        query = query.eq("active", true);
      }
      return query;
    }, "Could not load questions from Supabase.");
  }

  function applyLoadedQuestions(rows) {
    bank = {
      title: "USCGA Q&A Trainer",
      description: "USCGA Q&A Trainer questions.",
      questions: rows.filter(function (row) {
        return row.active !== false;
      }).map(rowToQuestion)
    };
    questionsLoadError = "";
    validateQuestionImages(bank.questions || []);
    validateQuestionReferences(bank.questions || []);
    buildFilterControls();
    showBankNotice("");
    if (window.UscgaFooterDates) {
      window.UscgaFooterDates.setQuestionDateFromRows(rows);
    }
  }

  function loadBank() {
    if (typeof Survey === "undefined") {
      setStatus("SurveyJS did not load. Check the network connection and reload the page.", true);
      return;
    }

    bankLoading = true;
    setStatus("Loading the question bank…");
    Promise.all([
      fetchQuestionRows(false),
      fetchJson(REFERENCES_URL)
    ])
      .then(function (results) {
        referenceLibrary = (results[1] && results[1].references) || [];
        applyLoadedQuestions(results[0] || []);
        bankLoaded = true;
        bankLoading = false;
        showSetup();
      })
      .catch(function (error) {
        bankLoading = false;
        bankLoaded = true;
        questionsLoadError = error.message || "Could not load questions from Supabase.";
        bank = { title: "USCGA Q&A Trainer", questions: [] };
        fetchJson(REFERENCES_URL).then(function (refs) {
          referenceLibrary = (refs && refs.references) || [];
        }).catch(function () {
          referenceLibrary = [];
        }).then(function () {
          buildFilterControls();
          showSetup();
          showBankNotice(questionsLoadError + " The quiz cannot start until the question bank loads.");
          startButton.disabled = true;
        });
      });
  }

  function syncQuestionLimitSelect() {
    if (!limitSelect) {
      return;
    }
    limitSelect.value = normalizeQuestionLimit(limitSelect.value);
  }

  syncQuestionLimitSelect();
  filterForm.addEventListener("change", function () {
    syncQuestionLimitSelect();
    updateDifficultySummary();
    updateReferenceSummary();
    updateMatchSummary();
  });
  if (sectionFilterEl) {
    sectionFilterEl.addEventListener("input", function () {
      updateMatchSummary();
    });
  }

  function watchCustomDropdown(details) {
    function syncOpenState() {
      if (details.open) {
        closeCustomDropdowns(details);
      }
      syncDropdownExpanded(details);
    }
    details.addEventListener("toggle", syncOpenState);
    if (window.MutationObserver) {
      new MutationObserver(syncOpenState).observe(details, {
        attributes: true,
        attributeFilter: ["open"]
      });
    }
  }

  watchCustomDropdown(difficultyDetailsEl);
  if (referenceDetailsEl) {
    watchCustomDropdown(referenceDetailsEl);
  }
  if (document.getElementById("adminReferenceDetails")) {
    watchCustomDropdown(document.getElementById("adminReferenceDetails"));
  }

  document.addEventListener("pointerdown", function (event) {
    var list = customDropdowns();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].open && !dropdownContains(list[i], event.target)) {
        list[i].open = false;
        syncDropdownExpanded(list[i]);
      }
    }
  });

  document.addEventListener("focusin", function (event) {
    var list = customDropdowns();
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].open && !dropdownContains(list[i], event.target)) {
        list[i].open = false;
        syncDropdownExpanded(list[i]);
      }
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") {
      return;
    }
    var list = customDropdowns();
    var i;
    var closed = false;
    for (i = 0; i < list.length; i++) {
      if (list[i].open) {
        var summary = list[i].querySelector("summary");
        list[i].open = false;
        syncDropdownExpanded(list[i]);
        if (summary) {
          summary.focus();
        }
        closed = true;
      }
    }
    if (closed) {
      event.preventDefault();
    }
  });
  filterForm.addEventListener("submit", function (event) {
    event.preventDefault();
    startQuiz();
  });
  if (reviewMissedButton) {
    reviewMissedButton.addEventListener("click", startReviewQuiz);
  }
  if (resetFiltersButton) {
    resetFiltersButton.addEventListener("click", resetQuizFilters);
  }
  CHALLENGE_TRACKS.forEach(function (track) {
    var button = document.getElementById(track + "ChallengeTake");
    if (button) {
      button.addEventListener("click", function () {
        startChallenge(track, currentChallengeWeek(), false);
      });
    }
  });
  if (document.getElementById("pastChallengesList")) {
    document.getElementById("pastChallengesList").addEventListener("click", function (event) {
      var button = event.target && event.target.closest ? event.target.closest("[data-challenge-practice]") : null;
      if (!button) {
        return;
      }
      startChallenge(button.getAttribute("data-challenge-practice"), button.getAttribute("data-challenge-week"), true);
    });
  }
  if (document.getElementById("adminTabChallenge")) {
    document.getElementById("adminTabChallenge").addEventListener("click", function () {
      showAdminSection("challenge");
    });
  }
  if (document.getElementById("adminChallengeWeek")) {
    document.getElementById("adminChallengeWeek").addEventListener("change", renderAdminChallenge);
  }
  if (document.getElementById("adminChallengeTrack")) {
    document.getElementById("adminChallengeTrack").addEventListener("change", renderAdminChallenge);
  }

  if (resultsReviewMissedButton) {
    resultsReviewMissedButton.addEventListener("click", function () {
      setResultsReviewMode("missed");
    });
  }
  if (resultsReviewAllButton) {
    resultsReviewAllButton.addEventListener("click", function () {
      setResultsReviewMode("all");
    });
  }

  restartButton.addEventListener("click", function () {
    showSetup.returnView = returnSetupView === "challenges" ? "challenges" : "quiz";
    showSetup();
  });

  function truncatePrompt(text) {
    var value = String(text || "");
    return value.length > 80 ? value.slice(0, 77) + "..." : value;
  }

  function questionQualifications(row, answers) {
    if (row && row.qualifications && row.qualifications.length) {
      return row.qualifications;
    }
    var found = [];
    (answers || []).forEach(function (answer) {
      (answer.qualifications || []).forEach(function (item) {
        if (found.indexOf(item) === -1) {
          found.push(item);
        }
      });
    });
    return found;
  }

  function buildMissedQuestionStats(attempts, questions) {
    var byId = {};
    var questionMap = {};
    (questions || []).forEach(function (row) {
      questionMap[row.id] = row;
    });
    (attempts || []).forEach(function (attempt) {
      if (attemptKind(attempt) !== "regular" && attemptKind(attempt) !== "challenge") {
        return;
      }
      (attempt.answers || []).forEach(function (answer) {
        if (!answer || !answer.id) {
          return;
        }
        if (!byId[answer.id]) {
          byId[answer.id] = { id: answer.id, answered: 0, wrong: 0, answers: [] };
        }
        byId[answer.id].answered += 1;
        if (answer.correct === false) {
          byId[answer.id].wrong += 1;
        }
        byId[answer.id].answers.push(answer);
      });
    });
    return Object.keys(byId).map(function (id) {
      var item = byId[id];
      var row = questionMap[id] || {};
      var sample = item.answers[0] || {};
      return {
        id: id,
        prompt: row.prompt || id,
        topic: row.topic || sample.topic || "",
        difficulty: row.difficulty || sample.difficulty || "",
        qualifications: questionQualifications(row, item.answers),
        answered: item.answered,
        wrong: item.wrong,
        pctWrong: item.answered ? Math.round((item.wrong / item.answered) * 1000) / 10 : 0,
        row: row.id ? row : null
      };
    });
  }

  function filteredMissedQuestionStats() {
    var topic = (document.getElementById("insightTopicFilter") || {}).value || "all";
    var qualification = (document.getElementById("insightQualificationFilter") || {}).value || "all";
    var rows = insightQuestionRows.filter(function (row) {
      if (row.answered < 3) {
        return false;
      }
      if (topic !== "all" && row.topic !== topic) {
        return false;
      }
      if (!questionMatchesQualification(row, qualification)) {
        return false;
      }
      return true;
    });
    rows.sort(function (a, b) {
      var left = a[insightSortKey];
      var right = b[insightSortKey];
      if (typeof left === "string" || typeof right === "string") {
        left = String(left || "").toLowerCase();
        right = String(right || "").toLowerCase();
      }
      if (left < right) {
        return insightSortDir === "asc" ? -1 : 1;
      }
      if (left > right) {
        return insightSortDir === "asc" ? 1 : -1;
      }
      return 0;
    });
    return rows;
  }

  function challengeMembers() {
    if (authStubRequested()) {
      var stub = readStubAdminProgress();
      var members = (stub.members || []).slice();
      var email = currentUser && currentUser.email ? String(currentUser.email).toLowerCase() : "stub.user@example.com";
      if (!members.some(function (member) { return String(member.email || "").toLowerCase() === email; })) {
        members.unshift({
          email: email,
          display_name: "Stub Admin",
          active: true
        });
      }
      return Promise.resolve(members);
    }
    return fetchAllRows(function () {
      return supabaseClient.from("members").select("email, display_name, active").order("email");
    }, "Could not load members.");
  }

  function renderAdminChallenge() {
    var weekSelect = document.getElementById("adminChallengeWeek");
    var trackSelect = document.getElementById("adminChallengeTrack");
    var list = document.getElementById("adminChallengeList");
    var note = document.getElementById("adminChallengeNote");
    var week = weekSelect && weekSelect.value;
    var track = trackSelect && trackSelect.value;
    if (!list || !week || !track) {
      return;
    }
    challengeMembers().then(function (members) {
      return readInsightAttempts().then(function (attempts) {
        var html = "";
        var taken = 0;
        (members || []).filter(function (member) {
          return member.active !== false;
        }).forEach(function (member) {
          var email = String(member.email || "").toLowerCase();
          var attempt = (attempts || []).filter(function (row) {
            return attemptKind(row) === "challenge" &&
              String(row.challenge_week || "") === String(week) &&
              row.challenge_track === track &&
              String(row.email || "").toLowerCase() === email;
          })[0];
          html += "<p>" + escapeHtml(member.display_name || email) + " · " + escapeHtml(email) + " · ";
          if (attempt) {
            taken += 1;
            html += escapeHtml(attempt.correct_count + "/" + attempt.question_count);
          } else {
            html += "Not taken";
          }
          html += "</p>";
        });
        if (note) {
          note.textContent = taken + " taken. Members see only their own challenge results.";
        }
        list.innerHTML = html || "<p class=\"setup-help\">No active members.</p>";
      });
    }).catch(function (error) {
      if (note) {
        note.textContent = error.message || "Could not load challenge results.";
      }
    });
  }

  function loadAdminChallenge() {
    var weekSelect = document.getElementById("adminChallengeWeek");
    var current = currentChallengeWeek();
    if (!weekSelect) {
      return;
    }
    listChallengeWeeks().then(function (weeks) {
      var seen = {};
      var options = [current];
      seen[current] = true;
      (weeks || []).forEach(function (row) {
        if (row.week_start && !seen[row.week_start]) {
          seen[row.week_start] = true;
          options.push(row.week_start);
        }
      });
      options.sort().reverse();
      weekSelect.innerHTML = "";
      options.forEach(function (week) {
        addOption(weekSelect, week, window.UscgaChallengeWeek.formatChallengeWeekRange(week));
      });
      weekSelect.value = current;
      renderAdminChallenge();
    }).catch(function () {
      weekSelect.innerHTML = "";
      addOption(weekSelect, current, window.UscgaChallengeWeek.formatChallengeWeekRange(current));
      renderAdminChallenge();
    });
  }

  function renderAdminInsightsChallenge() {
    var box = document.getElementById("adminInsightsChallenge");
    var note = document.getElementById("adminInsightsChallengeNote");
    var groups = {};
    if (!box) {
      return;
    }
    (insightAttempts || []).forEach(function (attempt) {
      var key;
      if (attemptKind(attempt) !== "challenge") {
        return;
      }
      key = attempt.challenge_week + "|" + attempt.challenge_track;
      if (!groups[key]) {
        groups[key] = {
          week: attempt.challenge_week,
          track: attempt.challenge_track,
          participants: 0,
          scoreTotal: 0,
          misses: {}
        };
      }
      groups[key].participants += 1;
      groups[key].scoreTotal += Number(attempt.correct_count || 0);
      (attempt.answers || []).forEach(function (answer) {
        if (answer && answer.id && answer.correct === false) {
          groups[key].misses[answer.id] = (groups[key].misses[answer.id] || 0) + 1;
        }
      });
    });
    var keys = Object.keys(groups).sort().reverse();
    var html = "";
    keys.forEach(function (key) {
      var group = groups[key];
      var missIds = Object.keys(group.misses).sort(function (a, b) {
        return group.misses[b] - group.misses[a];
      }).slice(0, 3);
      html += "<p><strong>" + escapeHtml(challengeTrackLabel(group.track) +
        " · " + window.UscgaChallengeWeek.formatChallengeWeekRange(group.week)) + "</strong></p>";
      html += "<p>Participants: " + group.participants +
        ". Average score: " + (Math.round((group.scoreTotal / group.participants) * 10) / 10) + "/20.</p>";
      html += "<p>Most missed: " + escapeHtml(missIds.length ? missIds.map(function (id) {
        return id + " (" + group.misses[id] + ")";
      }).join(", ") : "none") + "</p>";
    });
    if (note) {
      note.textContent = keys.length ? "" : "No counted challenge attempts yet.";
    }
    box.innerHTML = html;
  }

  function renderAdminInsights() {
    if (!isAdminMember(currentMember) || !adminInsightsEl) {
      return;
    }
    var topics = [];
    var seen = {};
    insightQuestionRows.forEach(function (row) {
      if (row.topic && !seen[row.topic]) {
        seen[row.topic] = true;
        topics.push(row.topic);
      }
    });
    topics.sort();
    var topicSelect = document.getElementById("insightTopicFilter");
    var currentTopic = topicSelect.value || "all";
    topicSelect.innerHTML = "";
    addOption(topicSelect, "all", "All topics");
    topics.forEach(function (topic) {
      addOption(topicSelect, topic, topic);
    });
    topicSelect.value = seen[currentTopic] || currentTopic === "all" ? currentTopic : "all";

    var rows = filteredMissedQuestionStats();
    var html = "";
    if (!rows.length) {
      html = "<p class=\"setup-help\">No questions have at least 3 answers for these filters.</p>";
    } else {
      html = '<table class="link-clicks-table"><thead><tr>' +
        '<th><button type="button" class="insight-sort" data-insight-sort="prompt">Prompt</button></th>' +
        '<th><button type="button" class="insight-sort" data-insight-sort="topic">Topic</button></th>' +
        '<th><button type="button" class="insight-sort" data-insight-sort="difficulty">Difficulty</button></th>' +
        '<th><button type="button" class="insight-sort" data-insight-sort="answered">Times answered</button></th>' +
        '<th><button type="button" class="insight-sort" data-insight-sort="pctWrong">% wrong</button></th>' +
        "<th></th></tr></thead><tbody>";
      rows.forEach(function (row) {
        html += "<tr><td>" + escapeHtml(truncatePrompt(row.prompt)) + "</td><td>" +
          escapeHtml(row.topic) + "</td><td>" + escapeHtml(row.difficulty) + "</td><td>" +
          row.answered + "</td><td>" + row.pctWrong + "%</td><td>";
        if (row.row) {
          html += '<button type="button" class="restart-button" data-insight-edit="' + escapeHtml(row.id) + '">Edit</button>';
        }
        html += "</td></tr>";
      });
      html += "</tbody></table>";
    }
    adminMissedQuestionsEl.innerHTML = html;
    renderInactiveMembers();
  }

  function latestByEmail(rows, emailKey, dateKey) {
    var latest = {};
    (rows || []).forEach(function (row) {
      var email = String(row[emailKey] || "").toLowerCase();
      if (!email) {
        return;
      }
      if (!latest[email] || new Date(row[dateKey]) > new Date(latest[email])) {
        latest[email] = row[dateKey];
      }
    });
    return latest;
  }

  function renderInactiveMembers() {
    if (!adminInactiveMembersEl) {
      return;
    }
    var days = Number((document.getElementById("insightInactiveDays") || {}).value || 30);
    if (!days || days < 1) {
      days = 30;
    }
    var cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    var lastQuiz = latestByEmail(insightAttempts, "email", "completed_at");
    var lastSar = latestByEmail(insightClicks.filter(function (row) {
      return !row.link_key || row.link_key === "sar-trainer";
    }), "email", "clicked_at");
    var inactive = (insightMembers || []).filter(function (member) {
      if (member.active === false) {
        return false;
      }
      var last = lastQuiz[String(member.email || "").toLowerCase()];
      return !last || new Date(last).getTime() < cutoff;
    });
    if (!inactive.length) {
      adminInactiveMembersEl.innerHTML = "<p class=\"setup-help\">No inactive members for this threshold.</p>";
      return;
    }
    var html = '<table class="link-clicks-table"><thead><tr><th>Name</th><th>Email</th><th>Last quiz</th><th>Last SAR Trainer open</th></tr></thead><tbody>';
    inactive.forEach(function (member) {
      var email = String(member.email || "").toLowerCase();
      html += "<tr><td>" + escapeHtml(member.display_name || member.email) + "</td><td>" +
        escapeHtml(member.email || "") + "</td><td>" +
        escapeHtml(lastQuiz[email] ? formatAttemptDate(lastQuiz[email]) : "(none)") + "</td><td>" +
        escapeHtml(lastSar[email] ? formatAttemptDate(lastSar[email]) : "(none)") + "</td></tr>";
    });
    html += "</tbody></table>";
    adminInactiveMembersEl.innerHTML = html;
  }

  function readInsightAttempts() {
    if (authStubRequested()) {
      var stub = readStubAdminProgress();
      var attempts = (stub.attempts || []).concat(readStubAttempts().map(function (attempt) {
        attempt.email = attempt.email || "stub.user@example.com";
        return attempt;
      }));
      return Promise.resolve(attempts);
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    }
    return fetchAllRows(function () {
      return supabaseClient
        .from("progress_attempts")
        .select("id, email, completed_at, filters, question_count, correct_count, score_pct, answers, quiz_kind, challenge_week, challenge_track")
        .order("completed_at", { ascending: false })
        .order("id", { ascending: false });
    }, "Could not load insights.").catch(function () {
      return fetchAllRows(function () {
        return supabaseClient
          .from("quiz_attempts")
          .select("id, email, completed_at, filters, question_count, correct_count, score_pct, answers, quiz_kind, challenge_week, challenge_track")
          .order("completed_at", { ascending: false })
          .order("id", { ascending: false });
      }, "Could not load insights.");
    });
  }

  function loadAdminInsights() {
    if (!isAdminMember(currentMember)) {
      if (adminInsightsEl) {
        adminInsightsEl.hidden = true;
      }
      return;
    }
    adminInsightsNoteEl.textContent = "Loading insights…";
    var questionsPromise = fetchQuestionRows(true);
    var membersPromise;
    var clicksPromise;
    if (authStubRequested()) {
      var stub = readStubAdminProgress();
      membersPromise = Promise.resolve(stub.members || []);
      clicksPromise = Promise.resolve(readStubLinkClicks());
    } else if (!supabaseClient) {
      adminInsightsNoteEl.textContent = "Could not load insights.";
      return;
    } else {
      membersPromise = fetchAllRows(function () {
        return supabaseClient.from("members").select("email, display_name, active").order("email");
      }, "Could not load members.");
      clicksPromise = fetchAllRows(function () {
        return supabaseClient.from("link_clicks").select("id, email, link_key, clicked_at").eq("link_key", "sar-trainer").order("clicked_at", { ascending: false }).order("id", { ascending: false });
      }, "Could not load SAR Trainer opens.");
    }
    Promise.all([readInsightAttempts(), questionsPromise, membersPromise, clicksPromise]).then(function (results) {
      insightAttempts = results[0] || [];
      insightQuestionRows = buildMissedQuestionStats(insightAttempts, results[1] || []);
      insightMembers = results[2] || [];
      insightClicks = results[3] || [];
      adminQuestionRows = results[1] || adminQuestionRows;
      adminInsightsNoteEl.textContent = authStubRequested()
        ? "Stub insights use attempts saved in this browser tab only. Questions need at least 3 answers."
        : "Questions need at least 3 answers. Sorted by % wrong unless you choose another column.";
      renderAdminInsights();
      renderAdminInsightsChallenge();
    }).catch(function (error) {
      adminInsightsNoteEl.textContent = error.message || "Could not load insights.";
    });
  }

  function readStubDisputes() {
    try {
      var raw = window.sessionStorage.getItem(STUB_DISPUTES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeStubDisputes(rows) {
    window.sessionStorage.setItem(STUB_DISPUTES_KEY, JSON.stringify(rows));
  }

  function currentDisputeUserId() {
    if (currentUser && currentUser.id) {
      return currentUser.id;
    }
    return "stub-user";
  }

  function loadMyOpenDisputes() {
    openDisputeQuestionIds = {};
    if (!currentUser || !isActiveMember(currentMember)) {
      return Promise.resolve([]);
    }
    if (authStubRequested()) {
      readStubDisputes().forEach(function (row) {
        if (row.status === "open" && row.user_id === currentDisputeUserId()) {
          openDisputeQuestionIds[row.question_id] = true;
        }
      });
      return Promise.resolve([]);
    }
    if (!supabaseClient) {
      return Promise.resolve([]);
    }
    return fetchAllRows(function () {
      return supabaseClient
        .from("question_disputes")
        .select("id, question_id")
        .eq("status", "open")
        .eq("user_id", currentDisputeUserId())
        .order("id");
    }, "Could not load disputes.").then(function (rows) {
      (rows || []).forEach(function (row) {
        openDisputeQuestionIds[row.question_id] = true;
      });
      return rows || [];
    }).catch(function () {
      return [];
    });
  }

  function findReviewItem(questionId) {
    var review = lastQuizResult && lastQuizResult.review ? lastQuizResult.review : [];
    var i;
    for (i = 0; i < review.length; i++) {
      if (review[i].question && review[i].question.id === questionId) {
        return review[i];
      }
    }
    return null;
  }

  function submitQuestionDispute(questionId, comment) {
    var item = findReviewItem(questionId);
    if (!item) {
      return Promise.reject(new Error("That question is not in this review."));
    }
    var payload = {
      question_id: questionId,
      attempt_id: lastAttemptId,
      given_answer: formatAnswer(item.question, item.given),
      correct_answer_snapshot: formatCorrectAnswer(item.question),
      prompt_snapshot: item.question.prompt || questionId,
      comment: comment || null
    };
    if (authStubRequested()) {
      var rows = readStubDisputes();
      var alreadyOpen = rows.some(function (row) {
        return row.status === "open" && row.user_id === currentDisputeUserId() && row.question_id === questionId;
      });
      if (alreadyOpen) {
        openDisputeQuestionIds[questionId] = true;
        return Promise.resolve();
      }
      rows.unshift({
        id: "stub-dispute-" + Date.now(),
        question_id: questionId,
        user_id: currentDisputeUserId(),
        email: (currentUser && currentUser.email) || "stub.user@example.com",
        attempt_id: lastAttemptId,
        given_answer: payload.given_answer,
        correct_answer_snapshot: payload.correct_answer_snapshot,
        prompt_snapshot: payload.prompt_snapshot,
        comment: payload.comment,
        status: "open",
        created_at: new Date().toISOString()
      });
      writeStubDisputes(rows);
      openDisputeQuestionIds[questionId] = true;
      return Promise.resolve();
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Could not save the dispute."));
    }
    return supabaseClient
      .from("question_disputes")
      .insert(payload)
      .then(function (result) {
        if (result.error) {
          if (String(result.error.message || "").toLowerCase().indexOf("duplicate") !== -1 ||
              result.error.code === "23505") {
            openDisputeQuestionIds[questionId] = true;
            return;
          }
          throw new Error(result.error.message || "Could not save the dispute.");
        }
        openDisputeQuestionIds[questionId] = true;
      });
  }

  function updateDisputesTabLabel() {
    if (!adminTabDisputesEl) {
      return;
    }
    adminTabDisputesEl.textContent = openDisputeCount ? "Disputes (" + openDisputeCount + ")" : "Disputes";
  }

  function readAdminDisputes() {
    if (authStubRequested()) {
      return Promise.resolve(readStubDisputes());
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Could not load disputes."));
    }
    return fetchAllRows(function () {
      return supabaseClient
        .from("question_disputes")
        .select("id, question_id, email, given_answer, correct_answer_snapshot, prompt_snapshot, comment, status, created_at, resolution, resolution_note, resolved_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
    }, "Could not load disputes.");
  }

  function currentCorrectAnswerText(row) {
    if (!row) {
      return "";
    }
    return formatCorrectAnswer(rowToQuestion(row));
  }

  function renderAdminDisputes() {
    if (!adminDisputesListEl || !isAdminMember(currentMember)) {
      return;
    }
    var showResolved = !!(disputeShowResolvedEl && disputeShowResolvedEl.checked);
    var groups = {};
    var order = [];
    adminDisputeRows.forEach(function (row) {
      if (!showResolved && row.status !== "open") {
        return;
      }
      if (!groups[row.question_id]) {
        groups[row.question_id] = [];
        order.push(row.question_id);
      }
      groups[row.question_id].push(row);
    });
    openDisputeCount = adminDisputeRows.filter(function (row) {
      return row.status === "open";
    }).length;
    updateDisputesTabLabel();
    if (adminDisputesTitleEl) {
      adminDisputesTitleEl.textContent = "Open disputes (" + openDisputeCount + ")";
    }
    if (!order.length) {
      adminDisputesListEl.innerHTML = "<p class=\"setup-help\">" +
        (showResolved ? "No disputes to show." : "No open disputes.") + "</p>";
      return;
    }
    var html = "";
    order.forEach(function (questionId) {
      var disputes = groups[questionId];
      var questionRow = adminQuestionRows.filter(function (item) { return item.id === questionId; })[0];
      var openCount = disputes.filter(function (item) { return item.status === "open"; }).length;
      var prompt = questionRow ? questionRow.prompt : (disputes[0].prompt_snapshot || questionId);
      html += '<article class="dispute-group" data-dispute-question="' + escapeHtml(questionId) + '">';
      html += "<h4>" + escapeHtml(prompt) + "</h4>";
      if (!questionRow) {
        html += "<p class=\"setup-help\">This question is no longer in the question bank. The prompt above is the snapshot saved with the dispute.</p>";
        html += "<p><span class=\"review-label\">Correct answer at dispute time:</span> " +
          escapeHtml(disputes[0].correct_answer_snapshot || "") + "</p>";
      } else {
        html += "<p><span class=\"review-label\">Current correct answer:</span> " +
          escapeHtml(currentCorrectAnswerText(questionRow)) + "</p>";
      }
      html += "<p>" + disputes.length + (disputes.length === 1 ? " dispute" : " disputes") +
        (openCount ? " · " + openCount + " open" : "") + "</p>";
      disputes.forEach(function (dispute) {
        html += '<div class="dispute-entry">';
        html += "<p>" + escapeHtml(dispute.email || "") + " · " + escapeHtml(formatAttemptDate(dispute.created_at)) +
          " · " + escapeHtml(dispute.status || "") + "</p>";
        html += "<p><span class=\"review-label\">Their answer:</span> " + escapeHtml(dispute.given_answer || "(no answer)") + "</p>";
        html += "<p><span class=\"review-label\">Comment:</span> " + escapeHtml(dispute.comment || "(none)") + "</p>";
        if (dispute.status === "resolved") {
          html += "<p><span class=\"review-label\">Resolution:</span> " + escapeHtml(dispute.resolution || "") +
            (dispute.resolution_note ? " · " + escapeHtml(dispute.resolution_note) : "") + "</p>";
        }
        html += "</div>";
      });
      html += '<div class="dispute-actions">';
      if (questionRow) {
        html += '<button type="button" class="restart-button" data-dispute-edit="' + escapeHtml(questionId) + '">Edit question</button>';
      }
      if (openCount) {
        html += '<button type="button" class="restart-button" data-dispute-resolve-open="' + escapeHtml(questionId) + '">Resolve</button>';
      }
      html += "</div>";
      if (openCount) {
        html += '<form class="dispute-resolve" hidden data-dispute-resolve-form="' + escapeHtml(questionId) + '">';
        html += '<label>Resolution<select data-dispute-resolution>' +
          '<option value="Question corrected">Question corrected</option>' +
          '<option value="Answer stands">Answer stands</option>' +
          "</select></label>";
        html += '<label>Resolution note (optional)<textarea maxlength="1000" rows="2" data-dispute-resolution-note></textarea></label>';
        html += '<button type="submit" class="restart-button">Save resolution</button>';
        html += '<button type="button" class="restart-button" data-dispute-resolve-cancel="' + escapeHtml(questionId) + '">Cancel</button>';
        html += "</form>";
      }
      html += "</article>";
    });
    adminDisputesListEl.innerHTML = html;
  }

  function loadAdminDisputes() {
    if (!isAdminMember(currentMember)) {
      openDisputeCount = 0;
      updateDisputesTabLabel();
      if (adminDisputesEl) {
        adminDisputesEl.hidden = true;
      }
      return Promise.resolve([]);
    }
    if (adminDisputesNoteEl) {
      adminDisputesNoteEl.textContent = "Loading disputes…";
    }
    return Promise.all([
      readAdminDisputes(),
      fetchQuestionRows(true)
    ]).then(function (results) {
      adminDisputeRows = results[0] || [];
      adminQuestionRows = results[1] || adminQuestionRows;
      if (adminDisputesNoteEl) {
        adminDisputesNoteEl.textContent = authStubRequested()
          ? "Stub disputes stay in this browser tab only."
          : "";
      }
      renderAdminDisputes();
      return adminDisputeRows;
    }).catch(function (error) {
      adminDisputeRows = [];
      if (adminDisputesNoteEl) {
        adminDisputesNoteEl.textContent = error.message || "Could not load disputes.";
      }
      if (adminDisputesListEl) {
        adminDisputesListEl.innerHTML = "";
      }
      return [];
    });
  }

  function resolveQuestionDisputes(questionId, resolution, note) {
    if (authStubRequested()) {
      var rows = readStubDisputes().map(function (row) {
        if (row.question_id === questionId && row.status === "open") {
          row.status = "resolved";
          row.resolution = resolution;
          row.resolution_note = note || null;
          row.resolved_at = new Date().toISOString();
          row.resolved_by = currentDisputeUserId();
        }
        return row;
      });
      writeStubDisputes(rows);
      return Promise.resolve();
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Could not resolve disputes."));
    }
    return supabaseClient
      .from("question_disputes")
      .update({
        status: "resolved",
        resolved_at: new Date().toISOString(),
        resolved_by: currentUser && currentUser.id ? currentUser.id : null,
        resolution: resolution,
        resolution_note: note || null
      })
      .eq("question_id", questionId)
      .eq("status", "open")
      .then(function (result) {
        if (result.error) {
          throw new Error(result.error.message || "Could not resolve disputes.");
        }
      });
  }

  function showAdminSection(section) {
    var requests = section === "requests";
    var progress = section === "progress";
    var questions = section === "questions";
    var importExport = section === "import";
    var insights = section === "insights";
    var disputes = section === "disputes";
    var challenge = section === "challenge";
    var importExportEl = document.getElementById("adminImportExport");
    var adminChallengeEl = document.getElementById("adminChallenge");
    adminRequestsEl.hidden = !requests;
    adminProgressEl.hidden = !progress;
    adminQuestionsEl.hidden = !questions || !isAdminMember(currentMember);
    if (importExportEl) {
      importExportEl.hidden = !importExport || !isAdminMember(currentMember);
    }
    if (adminInsightsEl) {
      adminInsightsEl.hidden = !insights || !isAdminMember(currentMember);
    }
    if (adminDisputesEl) {
      adminDisputesEl.hidden = !disputes || !isAdminMember(currentMember);
    }
    if (adminChallengeEl) {
      adminChallengeEl.hidden = !challenge || !isAdminMember(currentMember);
    }
    if (challenge && isAdminMember(currentMember)) {
      loadAdminChallenge();
    }
    adminTabRequestsEl.setAttribute("aria-selected", requests ? "true" : "false");
    adminTabProgressEl.setAttribute("aria-selected", progress ? "true" : "false");
    adminTabQuestionsEl.setAttribute("aria-selected", questions ? "true" : "false");
    if (document.getElementById("adminTabImportExport")) {
      document.getElementById("adminTabImportExport").setAttribute("aria-selected", importExport ? "true" : "false");
    }
    if (adminTabInsightsEl) {
      adminTabInsightsEl.setAttribute("aria-selected", insights ? "true" : "false");
    }
    if (adminTabDisputesEl) {
      adminTabDisputesEl.setAttribute("aria-selected", disputes ? "true" : "false");
    }
    if (document.getElementById("adminTabChallenge")) {
      document.getElementById("adminTabChallenge").setAttribute("aria-selected", challenge ? "true" : "false");
    }
  }

  function fillQuestionFilterOptions(rows) {
    var topicSelectEl = document.getElementById("questionTopicFilter");
    var current = topicSelectEl.value || "all";
    var topics = [];
    var seen = {};
    var i;
    topicSelectEl.innerHTML = "";
    addOption(topicSelectEl, "all", "All topics");
    for (i = 0; i < rows.length; i++) {
      var topic = rows[i].topic || "";
      if (topic && !seen[topic]) {
        seen[topic] = true;
        topics.push(topic);
      }
    }
    topics.sort();
    for (i = 0; i < topics.length; i++) {
      addOption(topicSelectEl, topics[i], topics[i]);
    }
    topicSelectEl.value = seen[current] || current === "all" ? current : "all";
    fillAdminReferenceOptions(rows);
  }

  function adminRowsAsQuestions(rows) {
    return (rows || []).map(function (row) {
      return {
        referenceId: row.reference_id || row.referenceId || "",
        referenceDetail: row.reference_detail || row.referenceDetail || ""
      };
    });
  }

  function fillAdminReferenceOptions(rows) {
    var container = document.getElementById("adminReferenceOptions");
    var previous = selectedReferencesFrom(container, "adminReference");
    renderReferenceChoices(container, adminRowsAsQuestions(rows), "adminReference", previous);
    updateReferenceSummaryFor(document.getElementById("adminReferenceSummary"), selectedReferencesFrom(container, "adminReference"));
  }

  function adminSectionFilterText() {
    var input = document.getElementById("adminSectionFilter");
    return input ? String(input.value || "") : "";
  }

  function adminSectionNarrowsList() {
    return adminSectionFilterText().trim().length >= 2;
  }

  function selectedAdminReferences() {
    return selectedReferencesFrom(document.getElementById("adminReferenceOptions"), "adminReference");
  }

  function questionListNarrowed() {
    var search = document.getElementById("questionSearch").value || "";
    var topic = document.getElementById("questionTopicFilter").value || "all";
    var type = document.getElementById("questionTypeFilter").value || "all";
    var difficulty = document.getElementById("questionDifficultyFilter").value || "all";
    var status = document.getElementById("questionActiveFilter").value || "all";
    var qualification = (document.getElementById("questionQualificationFilter") || {}).value || "all";
    return searchInputNarrowsList(search) || topic !== "all" || type !== "all" || difficulty !== "all" ||
      status !== "all" || qualification !== "all" || selectedAdminReferences().length > 0 || adminSectionNarrowsList();
  }

  function filteredAdminQuestions() {
    var search = document.getElementById("questionSearch").value || "";
    var parsedSearch = parseQuestionSearch(search);
    var topic = document.getElementById("questionTopicFilter").value || "all";
    var type = document.getElementById("questionTypeFilter").value || "all";
    var difficulty = document.getElementById("questionDifficultyFilter").value || "all";
    var status = document.getElementById("questionActiveFilter").value || "all";
    var qualification = (document.getElementById("questionQualificationFilter") || {}).value || "all";
    var referenceIds = selectedAdminReferences();
    var sectionText = adminSectionFilterText();
    if (!questionListNarrowed()) {
      return [];
    }
    return adminQuestionRows.filter(function (row) {
      var quals = row.qualifications || [];
      var question = {
        referenceId: row.reference_id || "",
        referenceDetail: row.reference_detail || ""
      };
      if (searchInputNarrowsList(search) && !questionMatchesSearch(row, parsedSearch)) {
        return false;
      }
      if (referenceIds.length && referenceIds.indexOf(questionReferenceId(question)) === -1) {
        return false;
      }
      if (adminSectionNarrowsList() && !questionMatchesSection(question, sectionText)) {
        return false;
      }
      if (topic !== "all" && row.topic !== topic) {
        return false;
      }
      if (type !== "all" && row.type !== type) {
        return false;
      }
      if (difficulty !== "all" && row.difficulty !== difficulty) {
        return false;
      }
      if (!questionMatchesQualification(row, qualification)) {
        return false;
      }
      if (status === "active" && row.active === false) {
        return false;
      }
      if (status === "retired" && row.active !== false) {
        return false;
      }
      return true;
    });
  }

  function renderAdminQuestions() {
    var countEl = document.getElementById("adminQuestionsCount");
    var moreButton = document.getElementById("questionShowMoreButton");
    if (!isAdminMember(currentMember)) {
      adminQuestionsEl.hidden = true;
      return;
    }
    if (!questionListNarrowed()) {
      adminQuestionsTitleEl.textContent = questionsInDatabaseLabel(adminQuestionRows.length);
      adminQuestionsNoteEl.textContent = "";
      if (countEl) {
        countEl.textContent = "Showing 0 of " + formatCount(adminQuestionRows.length) +
          " questions. Use filters to narrow results.";
      }
      if (moreButton) {
        moreButton.hidden = true;
      }
      adminQuestionsListEl.innerHTML = "";
      return;
    }
    var rows = filteredAdminQuestions();
    var shown = Math.min(adminQuestionVisibleCount, rows.length);
    adminQuestionsTitleEl.textContent = questionsMatchFiltersLabel(rows.length, adminQuestionRows.length);
    adminQuestionsNoteEl.textContent = rows.length ? "" : "No questions match these filters.";
    if (countEl) {
      countEl.textContent = "Showing " + formatCount(shown) + " of " + formatCount(rows.length) +
        " matching questions.";
    }
    if (moreButton) {
      moreButton.hidden = shown >= rows.length;
    }
    var html = "";
    var i;
    for (i = 0; i < shown; i++) {
      var row = rows[i];
      html += '<article class="question-admin-item" data-question-id="' + escapeHtml(row.id) + '">';
      html += "<p><strong>" + escapeHtml(row.id) + "</strong> · " + escapeHtml(row.type) +
        " · " + escapeHtml(row.difficulty || "") + " · " + (row.active === false ? "Retired" : "Active") + "</p>";
      html += "<p>" + escapeHtml(row.prompt || "") + "</p>";
      html += "<p>" + escapeHtml(row.topic || "") + " · " +
        escapeHtml((row.qualifications || []).length ? (row.qualifications || []).join(", ") : "All Auxiliary") +
        "</p>";
      html += '<div class="admin-actions">';
      html += '<button type="button" class="restart-button" data-question-edit="' + escapeHtml(row.id) + '">Edit</button>';
      html += '<button type="button" class="restart-button" data-question-toggle="' + escapeHtml(row.id) + '">' +
        (row.active === false ? "Restore" : "Retire") + "</button>";
      html += "</div></article>";
    }
    adminQuestionsListEl.innerHTML = html;
  }

  function resetQuestionListWindow() {
    adminQuestionVisibleCount = 50;
    renderAdminQuestions();
  }

  function loadAdminQuestions() {
    if (!isAdminMember(currentMember)) {
      if (adminQuestionsEl) {
        adminQuestionsEl.hidden = true;
      }
      return Promise.resolve([]);
    }
    return fetchQuestionRows(true).then(function (rows) {
      adminQuestionRows = rows;
      fillQuestionFilterOptions(rows);
      renderAdminQuestions();
      return rows;
    }).catch(function (error) {
      adminQuestionsNoteEl.textContent = error.message || "Could not load questions.";
      return [];
    });
  }

  function setQuestionEditorError(message) {
    questionEditorErrorEl.hidden = !message;
    questionEditorErrorEl.textContent = message || "";
  }

  function fillReferenceOptions(currentId) {
    var select = document.getElementById("questionReference");
    select.innerHTML = "";
    addOption(select, "", "No reference");
    var grouped = referenceLibrary.slice().sort(function (a, b) {
      var groupDiff = referenceGroupRank(referenceGroupName(a)) - referenceGroupRank(referenceGroupName(b));
      if (groupDiff !== 0) {
        return groupDiff;
      }
      return String(a.title || a.id).localeCompare(String(b.title || b.id));
    });
    var currentGroup = "";
    var optgroup = null;
    grouped.forEach(function (ref) {
      var group = referenceGroupName(ref);
      if (group !== currentGroup) {
        currentGroup = group;
        optgroup = document.createElement("optgroup");
        optgroup.label = group;
        select.appendChild(optgroup);
      }
      var option = document.createElement("option");
      option.value = ref.id;
      option.textContent = ref.title || ref.id;
      optgroup.appendChild(option);
    });
    if (currentId && !findReference(currentId)) {
      addOption(select, currentId, currentId);
    }
  }

  function choiceRowHtml(value, text, correct) {
    return '<div class="question-choice-row">' +
      '<input class="filter-control" data-choice-value type="text" value="' + escapeHtml(value || "") + '" placeholder="value">' +
      '<input class="filter-control" data-choice-text type="text" value="' + escapeHtml(text || "") + '" placeholder="Choice text">' +
      '<label><input type="radio" name="questionCorrectChoice"' + (correct ? " checked" : "") + "> Correct</label>" +
      '<button type="button" class="restart-button" data-remove-choice>Remove</button>' +
      "</div>";
  }

  function matchRowHtml(leftValue, leftText, rightValue, rightText) {
    return '<div class="question-match-row">' +
      '<input class="filter-control" data-match-left-value type="hidden" value="' + escapeHtml(leftValue || "") + '">' +
      '<input class="filter-control" data-match-left-text type="text" value="' + escapeHtml(leftText || "") + '" placeholder="Left item">' +
      '<input class="filter-control" data-match-right-value type="hidden" value="' + escapeHtml(rightValue || "") + '">' +
      '<input class="filter-control" data-match-right-text type="text" value="' + escapeHtml(rightText || "") + '" placeholder="Matching answer">' +
      '<button type="button" class="restart-button" data-remove-match>Remove</button>' +
      "</div>";
  }

  function syncQuestionTypeFields() {
    var type = document.getElementById("questionType").value;
    document.getElementById("questionChoicesBlock").hidden = type !== "multiple-choice";
    document.getElementById("questionTrueFalseBlock").hidden = type !== "true-false";
    document.getElementById("questionFillBlock").hidden = type !== "fill-in";
    document.getElementById("questionMatchBlock").hidden = type !== "matching";
  }

  function openQuestionEditor(row) {
    editingQuestionId = row ? row.id : null;
    questionEditorEl.hidden = false;
    questionEditorTitleEl.textContent = row ? "Edit question" : "Add question";
    setQuestionEditorError("");
    document.getElementById("questionPreview").hidden = true;
    fillReferenceOptions(row ? (row.reference_id || "") : "");
    document.getElementById("questionId").value = row ? row.id : "";
    document.getElementById("questionId").readOnly = !!row;
    document.getElementById("questionType").value = row ? row.type : "multiple-choice";
    document.getElementById("questionDifficulty").value = row ? row.difficulty : "basic";
    document.getElementById("questionTopic").value = row ? (row.topic || "") : "";
    document.getElementById("questionPrompt").value = row ? (row.prompt || "") : "";
    document.getElementById("questionExplanation").value = row ? (row.explanation || "") : "";
    document.getElementById("questionReference").value = row ? (row.reference_id || "") : "";
    document.getElementById("questionReferenceDetail").value = row ? (row.reference_detail || "") : "";
    document.getElementById("questionImageSrc").value = row && row.image ? (row.image.src || "") : "";
    document.getElementById("questionImageAlt").value = row && row.image ? (row.image.alt || "") : "";
    document.getElementById("questionTrueFalse").value = row && row.correct_answer === false ? "false" : "true";
    var answers = row && row.type === "fill-in"
      ? (Array.isArray(row.correct_answer) ? row.correct_answer : [row.correct_answer])
      : [];
    document.getElementById("questionFillAnswers").value = answers.join("\n");

    var quals = row ? (row.qualifications || []) : [];
    document.querySelectorAll('input[name="questionQualification"]').forEach(function (box) {
      box.checked = quals.indexOf(box.value) !== -1;
    });

    var choicesHtml = "";
    var choices = row && row.type === "multiple-choice" ? (row.choices || []) : [
      { value: "", text: "" },
      { value: "", text: "" }
    ];
    choices.forEach(function (choice) {
      choicesHtml += choiceRowHtml(choice.value, choice.text, row && row.correct_answer === choice.value);
    });
    document.getElementById("questionChoicesList").innerHTML = choicesHtml;

    var matchHtml = "";
    if (row && row.type === "matching") {
      var columns = {};
      (row.match_columns || []).forEach(function (column) {
        columns[column.value] = column.text;
      });
      (row.choices || []).forEach(function (item) {
        var rightValue = (row.correct_answer || {})[item.value] || "";
        matchHtml += matchRowHtml(item.value, item.text, rightValue, columns[rightValue] || rightValue);
      });
    } else {
      matchHtml = matchRowHtml("", "", "", "") + matchRowHtml("", "", "", "");
    }
    document.getElementById("questionMatchList").innerHTML = matchHtml;
    syncQuestionTypeFields();
    questionEditorEl.scrollIntoView({ block: "nearest" });
  }

  function slugValue(text, fallback) {
    var slug = String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return slug || fallback;
  }

  function readQuestionForm() {
    var type = document.getElementById("questionType").value;
    var question = {
      id: document.getElementById("questionId").value.trim(),
      type: type,
      prompt: document.getElementById("questionPrompt").value.trim(),
      explanation: document.getElementById("questionExplanation").value.trim(),
      difficulty: document.getElementById("questionDifficulty").value,
      topic: document.getElementById("questionTopic").value.trim(),
      qualifications: [],
      referenceId: document.getElementById("questionReference").value,
      referenceDetail: document.getElementById("questionReferenceDetail").value.trim(),
      active: true
    };
    document.querySelectorAll('input[name="questionQualification"]:checked').forEach(function (box) {
      question.qualifications.push(box.value);
    });
    var imageSrc = document.getElementById("questionImageSrc").value;
    var imageAlt = document.getElementById("questionImageAlt").value.trim();
    if (imageSrc) {
      question.image = { src: imageSrc, alt: imageAlt };
    }
    if (type === "multiple-choice") {
      question.choices = [];
      document.querySelectorAll("#questionChoicesList .question-choice-row").forEach(function (rowEl, index) {
        var value = rowEl.querySelector("[data-choice-value]").value.trim() || slugValue(rowEl.querySelector("[data-choice-text]").value, "choice-" + (index + 1));
        var text = rowEl.querySelector("[data-choice-text]").value.trim();
        question.choices.push({ value: value, text: text });
        if (rowEl.querySelector('input[name="questionCorrectChoice"]').checked) {
          question.correctAnswer = value;
        }
      });
    } else if (type === "true-false") {
      question.correctAnswer = document.getElementById("questionTrueFalse").value === "true";
    } else if (type === "fill-in") {
      question.correctAnswer = document.getElementById("questionFillAnswers").value.split(/\n+/).map(function (line) {
        return line.trim();
      }).filter(Boolean);
      if (question.correctAnswer.length === 1) {
        question.correctAnswer = question.correctAnswer[0];
      }
    } else if (type === "matching") {
      var rows = [];
      var columns = [];
      var answers = {};
      document.querySelectorAll("#questionMatchList .question-match-row").forEach(function (rowEl, index) {
        var leftText = rowEl.querySelector("[data-match-left-text]").value.trim();
        var rightText = rowEl.querySelector("[data-match-right-text]").value.trim();
        var leftValue = rowEl.querySelector("[data-match-left-value]").value.trim() || slugValue(leftText, "row-" + (index + 1));
        var rightValue = rowEl.querySelector("[data-match-right-value]").value.trim() || slugValue(rightText, "col-" + (index + 1));
        rows.push({ value: leftValue, text: leftText });
        columns.push({ value: rightValue, text: rightText });
        answers[leftValue] = rightValue;
      });
      question.choices = { rows: rows, columns: columns };
      question.correctAnswer = answers;
    }
    if (editingQuestionId) {
      var existing = adminQuestionRows.filter(function (row) { return row.id === editingQuestionId; })[0];
      question.active = !existing || existing.active !== false;
      question.reference = existing ? existing.reference : null;
    }
    return question;
  }

  function validateQuestionForm(question) {
    var errors = [];
    if (!question.id) {
      errors.push("Id is required.");
    }
    if (!editingQuestionId && adminQuestionRows.some(function (row) { return row.id === question.id; })) {
      errors.push("That id is already used.");
    }
    if (!question.prompt) {
      errors.push("Prompt is required.");
    }
    if (!question.explanation) {
      errors.push("Explanation is required.");
    }
    if (!question.topic) {
      errors.push("Topic is required.");
    }
    if (question.qualifications.some(function (item) {
      return ALLOWED_QUALIFICATIONS.indexOf(item) === -1;
    })) {
      errors.push("Unknown qualification.");
    }
    if (["basic", "intermediate", "advanced"].indexOf(question.difficulty) === -1) {
      errors.push("Difficulty must be basic, intermediate, or advanced.");
    }
    if (question.type === "multiple-choice") {
      if (!question.choices || question.choices.length < 2) {
        errors.push("Multiple choice needs at least two choices.");
      }
      var values = (question.choices || []).map(function (choice) { return choice.value; });
      if ((question.choices || []).some(function (choice) { return !choice.text; })) {
        errors.push("Each choice needs text.");
      }
      if (!question.correctAnswer || values.indexOf(question.correctAnswer) === -1) {
        errors.push("Mark the correct choice.");
      }
    }
    if (question.type === "fill-in") {
      var answers = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];
      if (!answers.filter(Boolean).length) {
        errors.push("Fill-in needs at least one accepted answer.");
      }
    }
    if (question.type === "matching") {
      var matchRows = (question.choices && question.choices.rows) || [];
      if (matchRows.length < 2) {
        errors.push("Matching needs at least two pairs.");
      }
      if (matchRows.some(function (item) { return !item.text; }) ||
          ((question.choices && question.choices.columns) || []).some(function (item) { return !item.text; })) {
        errors.push("Each matching pair needs a left item and a matching answer.");
      }
    }
    if (question.image && !question.image.alt) {
      errors.push("Image alt text is required when an image is selected.");
    }
    return errors;
  }

  function renderQuestionPreview(question) {
    var preview = document.getElementById("questionPreview");
    var html = "<h4>Preview</h4><p>" + escapeHtml(question.prompt || "") + "</p>";
    if (question.image && question.image.src) {
      html += "<p><img src=\"" + escapeHtml(question.image.src) + "\" alt=\"" + escapeHtml(question.image.alt || "") + "\" style=\"max-width:220px\"></p>";
    }
    if (question.type === "multiple-choice") {
      html += "<ul>";
      (question.choices || []).forEach(function (choice) {
        html += "<li>" + escapeHtml(choice.text) + (choice.value === question.correctAnswer ? " (correct)" : "") + "</li>";
      });
      html += "</ul>";
    } else if (question.type === "true-false") {
      html += "<p>Correct answer: " + (question.correctAnswer ? "True" : "False") + "</p>";
    } else if (question.type === "fill-in") {
      var answers = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];
      html += "<p>Accepted answers: " + escapeHtml(answers.join(", ")) + "</p>";
    } else if (question.type === "matching") {
      html += "<ul>";
      ((question.choices && question.choices.rows) || []).forEach(function (item) {
        var columnValue = (question.correctAnswer || {})[item.value];
        var column = ((question.choices && question.choices.columns) || []).filter(function (entry) {
          return entry.value === columnValue;
        })[0];
        html += "<li>" + escapeHtml(item.text) + " → " + escapeHtml(column ? column.text : "") + "</li>";
      });
      html += "</ul>";
    }
    preview.innerHTML = html;
    preview.hidden = false;
  }

  function persistQuestion(question, isNew) {
    var row = questionToRow(question);
    if (authStubRequested()) {
      return seedStubQuestions().then(function (rows) {
        var next = rows.slice();
        var index = next.findIndex(function (item) { return item.id === row.id; });
        if (isNew && index !== -1) {
          throw new Error("That id is already used.");
        }
        if (!isNew && index === -1) {
          throw new Error("That question could not be found.");
        }
        if (isNew) {
          next.push(row);
        } else {
          next[index] = row;
        }
        writeStubQuestions(next);
        return row;
      });
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Supabase is not available."));
    }
    var query = isNew
      ? supabaseClient.from("questions").insert(row)
      : supabaseClient.from("questions").update(row).eq("id", row.id);
    return query.then(function (result) {
      if (result.error) {
        throw new Error(result.error.message || "Could not save the question.");
      }
      return row;
    });
  }

  function refreshQuestionsAfterSave() {
    return fetchQuestionRows(false).then(function (rows) {
      applyLoadedQuestions(rows);
      updateMatchSummary();
      return loadAdminQuestions();
    });
  }

  function csvApi() {
    return window.UscgaQuestionsCsv;
  }

  function pad2(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function todayStamp() {
    var now = new Date();
    return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
  }

  function downloadBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function setQuestionCsvError(message) {
    var errorEl = document.getElementById("questionCsvError");
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function setQuestionBulkResult(message) {
    var resultEl = document.getElementById("questionBulkResult");
    resultEl.hidden = !message;
    resultEl.textContent = message || "";
  }

  function knownReferenceId(id) {
    if (!id) {
      return true;
    }
    return referenceLibrary.some(function (ref) {
      return ref.id === id;
    });
  }

  function existingQuestionById(id) {
    var i;
    for (i = 0; i < adminQuestionRows.length; i++) {
      if (adminQuestionRows[i].id === id) {
        return adminQuestionRows[i];
      }
    }
    return null;
  }

  function csvRowPrefix(record) {
    return "Row " + record._row + ": ";
  }

  function validateCsvRecord(record, question, duplicateIds) {
    var errors = [];
    var prefix = csvRowPrefix(record);
    function add(message) {
      errors.push(prefix + message);
    }

    if (!record.id) {
      add("missing required field id.");
    } else if (duplicateIds[record.id]) {
      add("duplicate id within the file.");
    }
    if (!record.type) {
      add("missing required field type.");
    } else if (QUESTION_TYPES.indexOf(record.type) === -1) {
      add("unknown type.");
    }
    if (!record.prompt) {
      add("missing required field prompt.");
    }
    if (!record.correctAnswer) {
      add("missing required field correctAnswer.");
    }
    if (!record.explanation) {
      add("missing required field explanation.");
    }
    if (!record.difficulty) {
      add("missing required field difficulty.");
    } else if (DIFFICULTY_ORDER.indexOf(record.difficulty) === -1) {
      add("bad difficulty.");
    }
    if ((question.qualifications || []).some(function (item) {
      return ALLOWED_QUALIFICATIONS.indexOf(item) === -1;
    })) {
      add("unknown qualification.");
    }
    if (!record.topic) {
      add("missing required field topic.");
    }
    if (record.referenceId && !knownReferenceId(record.referenceId)) {
      add("unknown referenceId.");
    }
    if (record.imageSrc && !record.imageAlt) {
      add("image alt text is required when an image path is filled in.");
    }
    if (!record.imageSrc && (record.imageAlt || record.imageCaption || record.imageCredit)) {
      add("image path is required when image details are filled in.");
    }

    if (record.type === "multiple-choice") {
      if (!record.choices) {
        add("missing required field choices.");
      } else if (!question.choices || question.choices.length < 2) {
        add("multiple choice needs at least two choices.");
      } else if (question.choices.some(function (choice) {
        return !choice.value || !choice.text;
      })) {
        add("each choice needs a value and text.");
      } else {
        var values = question.choices.map(function (choice) {
          return choice.value;
        });
        if (values.indexOf(question.correctAnswer) === -1) {
          add("correct answer not among choices.");
        }
      }
    } else if (record.type === "true-false") {
      if (record.correctAnswer && question.correctAnswer !== true && question.correctAnswer !== false) {
        add("true/false correctAnswer must be true or false.");
      }
    } else if (record.type === "fill-in") {
      var answers = Array.isArray(question.correctAnswer) ? question.correctAnswer : [question.correctAnswer];
      if (!answers.filter(Boolean).length) {
        add("fill-in needs at least one accepted answer.");
      }
    } else if (record.type === "matching") {
      if (!record.choices) {
        add("missing required field choices.");
      }
      if (!record.matchColumns) {
        add("missing required field matchColumns.");
      }
      var matchRows = (question.choices && question.choices.rows) || [];
      var matchColumns = (question.choices && question.choices.columns) || [];
      if (matchRows.length < 2 || matchColumns.length < 2) {
        add("matching needs at least two pairs.");
      }
      var columnValues = matchColumns.map(function (column) {
        return column.value;
      });
      matchRows.forEach(function (item) {
        var mapped = (question.correctAnswer || {})[item.value];
        if (!mapped || columnValues.indexOf(mapped) === -1) {
          add("correct answer not among choices.");
        }
      });
    }
    return errors;
  }

  function duplicateIdsInRecords(records) {
    var counts = {};
    var duplicates = {};
    records.forEach(function (record) {
      if (!record.id) {
        return;
      }
      counts[record.id] = (counts[record.id] || 0) + 1;
    });
    Object.keys(counts).forEach(function (id) {
      if (counts[id] > 1) {
        duplicates[id] = true;
      }
    });
    return duplicates;
  }

  function buildCsvPreviewItems(records) {
    var api = csvApi();
    var duplicates = duplicateIdsInRecords(records);
    var updateExisting = document.getElementById("questionCsvUpdateExisting").checked;
    return records.map(function (record) {
      var question = api.questionFromRecord(record);
      var errors = validateCsvRecord(record, question, duplicates);
      var existing = record.id ? existingQuestionById(record.id) : null;
      var status = "New";
      var notes = "";
      if (errors.length) {
        status = "Error";
        notes = errors.join(" ");
      } else if (existing) {
        if (updateExisting) {
          status = "Update";
          notes = "This id is already in the question bank.";
        } else {
          status = "Skip";
          notes = "This id already exists. Turn on Update existing questions to replace it.";
        }
      }
      if (existing) {
        question.active = existing.active !== false;
        question.reference = existing.reference || "";
      } else {
        question.active = true;
      }
      return {
        record: record,
        question: question,
        status: status,
        notes: notes
      };
    });
  }

  function importableCsvItems() {
    return csvPreviewItems.filter(function (item) {
      return item.status === "New" || item.status === "Update";
    });
  }

  function csvPreviewHasErrors() {
    return csvPreviewItems.some(function (item) {
      return item.status === "Error";
    });
  }

  function csvPreviewErrorCount() {
    return csvPreviewItems.filter(function (item) {
      return item.status === "Error";
    }).length;
  }

  function setCsvPreviewTableVisible(visible) {
    var preview = document.getElementById("questionCsvPreview");
    var toggle = document.getElementById("questionCsvPreviewToggle");
    var hasFile = csvPreviewRecords.length > 0;
    csvPreviewTableVisible = !!(visible && hasFile);
    if (preview) {
      preview.hidden = !csvPreviewTableVisible;
    }
    if (toggle) {
      toggle.disabled = !hasFile;
      toggle.textContent = csvPreviewTableVisible ? "Hide preview" : "Show preview";
      toggle.setAttribute("aria-expanded", csvPreviewTableVisible ? "true" : "false");
    }
    if (csvPreviewTableVisible) {
      renderCsvPreviewTable();
    }
  }

  function renderCsvPreviewTable() {
    var body = document.getElementById("questionCsvTableBody");
    var html = "";
    if (!body) {
      return;
    }
    csvPreviewItems.forEach(function (item) {
      var statusClass = "question-csv-status-" + item.status.toLowerCase();
      html += "<tr>";
      html += "<td>" + escapeHtml(String(item.record._row)) + "</td>";
      html += "<td>" + escapeHtml(item.record.id || "") + "</td>";
      html += "<td>" + escapeHtml(item.record.type || "") + "</td>";
      html += '<td class="' + statusClass + '">' + escapeHtml(item.status) + "</td>";
      html += "<td>" + escapeHtml(item.notes || "") + "</td>";
      html += "</tr>";
    });
    body.innerHTML = html;
  }

  function renderCsvPreview() {
    var importButton = document.getElementById("questionCsvImportButton");
    var note = document.getElementById("questionCsvPreviewNote");
    var status = document.getElementById("questionCsvStatus");
    var ready;
    var errors;
    var skipped;
    var created;
    var updated;
    csvPreviewItems = buildCsvPreviewItems(csvPreviewRecords);
    ready = importableCsvItems().length;
    errors = csvPreviewErrorCount();
    skipped = csvPreviewItems.filter(function (item) {
      return item.status === "Skip";
    }).length;
    created = csvPreviewItems.filter(function (item) {
      return item.status === "New";
    }).length;
    updated = csvPreviewItems.filter(function (item) {
      return item.status === "Update";
    }).length;
    if (status) {
      status.hidden = false;
    }
    note.textContent = csvPreviewItems.length + " row" + (csvPreviewItems.length === 1 ? "" : "s") +
      ": " + created + " new, " + updated + " update, " + skipped + " skip, " + errors + " with errors.";
    if (errors) {
      note.textContent += " Click Show preview to see the errors.";
    }
    importButton.textContent = "Import " + ready + " question" + (ready === 1 ? "" : "s");
    importButton.disabled = csvPreviewHasErrors() || ready === 0;
    if (csvPreviewHasErrors()) {
      setQuestionCsvError(errors + " row" + (errors === 1 ? " has" : "s have") +
        " errors. Click Show preview to see them. Nothing has been saved.");
    } else {
      setQuestionCsvError("");
    }
    setCsvPreviewTableVisible(csvPreviewTableVisible);
  }

  function clearCsvPreview() {
    csvPreviewRecords = [];
    csvPreviewItems = [];
    csvPreviewTableVisible = false;
    document.getElementById("questionCsvPreview").hidden = true;
    document.getElementById("questionCsvTableBody").innerHTML = "";
    document.getElementById("questionCsvFile").value = "";
    setCsvFileName("");
    document.getElementById("questionCsvUpdateExisting").checked = false;
    document.getElementById("questionCsvPreviewNote").textContent = "";
    document.getElementById("questionCsvStatus").hidden = true;
    document.getElementById("questionCsvImportButton").disabled = true;
    document.getElementById("questionCsvImportButton").textContent = "Import 0 questions";
    setCsvPreviewTableVisible(false);
    setQuestionCsvError("");
  }

  function setCsvFileName(name) {
    var label = document.getElementById("questionCsvFileName");
    if (!label) {
      return;
    }
    label.hidden = !name;
    label.textContent = name || "";
  }

  function setCsvInstructionsVisible(visible) {
    var help = document.getElementById("questionCsvHelp");
    var button = document.getElementById("questionCsvInstructionsButton");
    if (!help || !button) {
      return;
    }
    help.hidden = !visible;
    button.textContent = visible ? "Hide instructions" : "Instructions";
    button.setAttribute("aria-expanded", visible ? "true" : "false");
  }

  function readCsvFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = function () {
        reject(new Error("Could not read the CSV file."));
      };
      reader.readAsText(file);
    });
  }

  function persistImportedRows(rows) {
    if (authStubRequested()) {
      return seedStubQuestions().then(function (existing) {
        var next = existing.slice();
        rows.forEach(function (row) {
          var index = next.findIndex(function (item) {
            return item.id === row.id;
          });
          if (index === -1) {
            next.push(row);
          } else {
            next[index] = row;
          }
        });
        writeStubQuestions(next);
        return rows.length;
      });
    }
    if (!supabaseClient) {
      return Promise.reject(new Error("Supabase is not available."));
    }
    var batches = [];
    var i;
    for (i = 0; i < rows.length; i += IMPORT_BATCH_SIZE) {
      batches.push(rows.slice(i, i + IMPORT_BATCH_SIZE));
    }
    return batches.reduce(function (chain, batch) {
      return chain.then(function () {
        return supabaseClient.from("questions").upsert(batch, { onConflict: "id" }).then(function (result) {
          if (result.error) {
            throw new Error(result.error.message || "Could not import the questions.");
          }
        });
      });
    }, Promise.resolve()).then(function () {
      return rows.length;
    });
  }

  function importCsvPreview() {
    if (!isAdminMember(currentMember)) {
      return;
    }
    if (csvPreviewHasErrors()) {
      setQuestionCsvError(csvPreviewErrorCount() + " row" + (csvPreviewErrorCount() === 1 ? " has" : "s have") +
        " errors. Click Show preview to see them. Nothing has been saved.");
      return;
    }
    var items = importableCsvItems();
    if (!items.length) {
      setQuestionCsvError("There are no new or updated questions to import.");
      return;
    }
    var newCount = items.filter(function (item) { return item.status === "New"; }).length;
    var updateCount = items.filter(function (item) { return item.status === "Update"; }).length;
    var skipCount = csvPreviewItems.filter(function (item) { return item.status === "Skip"; }).length;
    var rows = items.map(function (item) {
      return questionToRow(item.question);
    });
    var importButton = document.getElementById("questionCsvImportButton");
    importButton.disabled = true;
    persistImportedRows(rows).then(function () {
      clearCsvPreview();
      setQuestionBulkResult(
        "Imported " + items.length + " question" + (items.length === 1 ? "" : "s") +
        " (" + newCount + " new, " + updateCount + " updated, " + skipCount + " skipped)."
      );
      return refreshQuestionsAfterSave();
    }).catch(function (error) {
      importButton.disabled = false;
      setQuestionCsvError(error.message || "Could not import the questions.");
    });
  }

  function exportQuestionsJson() {
    if (!isAdminMember(currentMember)) {
      return;
    }
    fetchQuestionRows(true).then(function (rows) {
      adminQuestionRows = rows;
      var payload = {
        title: "USCGA Q&A Trainer",
        description: "USCGA Q&A Trainer questions.",
        questions: rows.map(function (row) {
          return rowToQuestion(row);
        })
      };
      downloadBlob(
        "uscga-questions-" + todayStamp() + ".json",
        new Blob([JSON.stringify(payload, null, 2) + "\n"], { type: "application/json" })
      );
      setQuestionBulkResult("Downloaded JSON export with " + rows.length + " questions, including retired questions.");
    }).catch(function (error) {
      setQuestionBulkResult(error.message || "Could not export JSON.");
    });
  }

  function exportQuestionsCsv() {
    if (!isAdminMember(currentMember)) {
      return;
    }
    var api = csvApi();
    fetchQuestionRows(true).then(function (rows) {
      adminQuestionRows = rows;
      var records = rows.map(function (row) {
        return api.recordFromQuestion(rowToQuestion(row));
      });
      downloadBlob(
        "uscga-questions-" + todayStamp() + ".csv",
        new Blob([api.serializeCsv(records)], { type: "text/csv;charset=utf-8" })
      );
      setQuestionBulkResult("Downloaded CSV export with " + rows.length + " questions. Re-upload it with Update existing questions turned on to round-trip edits.");
    }).catch(function (error) {
      setQuestionBulkResult(error.message || "Could not export CSV.");
    });
  }

  function handleCsvFileChosen() {
    if (!isAdminMember(currentMember)) {
      return;
    }
    var input = document.getElementById("questionCsvFile");
    var file = input.files && input.files[0];
    setQuestionBulkResult("");
    setCsvFileName(file ? file.name : "");
    if (!file) {
      return;
    }
    if (!csvApi()) {
      setQuestionCsvError("The CSV helper did not load. Reload the page.");
      document.getElementById("questionCsvStatus").hidden = false;
      return;
    }
    fetchQuestionRows(true).then(function (rows) {
      adminQuestionRows = rows;
      return readCsvFile(file);
    }).then(function (text) {
      csvPreviewRecords = csvApi().recordsFromCsv(text);
      if (!csvPreviewRecords.length) {
        throw new Error("The CSV file has a header but no question rows.");
      }
      document.getElementById("questionCsvUpdateExisting").checked = false;
      csvPreviewTableVisible = false;
      renderCsvPreview();
    }).catch(function (error) {
      csvPreviewRecords = [];
      csvPreviewItems = [];
      csvPreviewTableVisible = false;
      document.getElementById("questionCsvPreview").hidden = true;
      document.getElementById("questionCsvTableBody").innerHTML = "";
      document.getElementById("questionCsvImportButton").disabled = true;
      document.getElementById("questionCsvImportButton").textContent = "Import 0 questions";
      document.getElementById("questionCsvPreviewNote").textContent = "";
      document.getElementById("questionCsvStatus").hidden = false;
      setCsvPreviewTableVisible(false);
      setQuestionCsvError(error.message || "Could not read the CSV file.");
    });
  }

  if (externalTrainerLinksEl) {
    externalTrainerLinksEl.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest("a[data-link-key]") : null;
      if (!link) {
        return;
      }
      var trainer = trainerByKey(link.getAttribute("data-link-key"));
      if (!trainer) {
        return;
      }
      recordLinkClick(trainer).then(function () {
        loadMyLinkClicks();
        loadAdminLinkClicks();
      });
    });
  }

  adminTabRequestsEl.addEventListener("click", function () { showAdminSection("requests"); });
  adminTabProgressEl.addEventListener("click", function () {
    showAdminSection("progress");
    loadAdminLinkClicks();
  });
  adminTabQuestionsEl.addEventListener("click", function () {
    showAdminSection("questions");
    loadAdminQuestions();
  });
  if (adminTabInsightsEl) {
    adminTabInsightsEl.addEventListener("click", function () {
      showAdminSection("insights");
      loadAdminInsights();
    });
  }
  if (adminTabDisputesEl) {
    adminTabDisputesEl.addEventListener("click", function () {
      showAdminSection("disputes");
      loadAdminDisputes();
    });
  }
  if (disputeShowResolvedEl) {
    disputeShowResolvedEl.addEventListener("change", renderAdminDisputes);
  }
  if (reviewListEl) {
    reviewListEl.addEventListener("click", function (event) {
      var openId = event.target && event.target.getAttribute("data-dispute-open");
      var cancelId = event.target && event.target.getAttribute("data-dispute-cancel");
      var block;
      if (openId) {
        block = reviewListEl.querySelector('.dispute-block[data-question-id="' + openId + '"]');
        if (block) {
          block.querySelector(".dispute-button").hidden = true;
          block.querySelector(".dispute-form").hidden = false;
        }
      }
      if (cancelId) {
        block = reviewListEl.querySelector('.dispute-block[data-question-id="' + cancelId + '"]');
        if (block) {
          block.querySelector(".dispute-button").hidden = false;
          block.querySelector(".dispute-form").hidden = true;
        }
      }
    });
    reviewListEl.addEventListener("submit", function (event) {
      var form = event.target && event.target.closest ? event.target.closest("[data-dispute-form]") : null;
      if (!form) {
        return;
      }
      event.preventDefault();
      var questionId = form.getAttribute("data-dispute-form");
      var commentEl = form.querySelector("[data-dispute-comment]");
      var errorEl = form.querySelector("[data-dispute-error]");
      var comment = commentEl ? commentEl.value.trim() : "";
      if (comment.length > 1000) {
        if (errorEl) {
          errorEl.hidden = false;
          errorEl.textContent = "Comment must be 1000 characters or fewer.";
        }
        return;
      }
      submitQuestionDispute(questionId, comment).then(function () {
        renderReviewItems(lastQuizResult, resultsReviewMode);
      }).catch(function (error) {
        if (errorEl) {
          errorEl.hidden = false;
          errorEl.textContent = error.message || "Could not save the dispute.";
        }
      });
    });
  }
  if (adminDisputesListEl) {
    adminDisputesListEl.addEventListener("click", function (event) {
      var editId = event.target && event.target.getAttribute("data-dispute-edit");
      var resolveId = event.target && event.target.getAttribute("data-dispute-resolve-open");
      var cancelId = event.target && event.target.getAttribute("data-dispute-resolve-cancel");
      var form;
      if (editId) {
        fetchQuestionRows(true).then(function (rows) {
          adminQuestionRows = rows;
          var row = rows.filter(function (item) { return item.id === editId; })[0];
          if (!row) {
            if (adminDisputesNoteEl) {
              adminDisputesNoteEl.textContent = "That question is no longer in the question bank.";
            }
            return;
          }
          disputeEditorReturn = true;
          showAdminSection("questions");
          loadAdminQuestions();
          openQuestionEditor(row);
        });
      }
      if (resolveId) {
        form = adminDisputesListEl.querySelector('[data-dispute-resolve-form="' + resolveId + '"]');
        if (form) {
          form.hidden = false;
        }
      }
      if (cancelId) {
        form = adminDisputesListEl.querySelector('[data-dispute-resolve-form="' + cancelId + '"]');
        if (form) {
          form.hidden = true;
        }
      }
    });
    adminDisputesListEl.addEventListener("submit", function (event) {
      var form = event.target && event.target.closest ? event.target.closest("[data-dispute-resolve-form]") : null;
      if (!form) {
        return;
      }
      event.preventDefault();
      var questionId = form.getAttribute("data-dispute-resolve-form");
      var resolution = form.querySelector("[data-dispute-resolution]").value;
      var note = (form.querySelector("[data-dispute-resolution-note]").value || "").trim();
      resolveQuestionDisputes(questionId, resolution, note).then(function () {
        return loadAdminDisputes();
      }).catch(function (error) {
        if (adminDisputesNoteEl) {
          adminDisputesNoteEl.textContent = error.message || "Could not resolve disputes.";
        }
      });
    });
  }
  ["insightTopicFilter", "insightQualificationFilter"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", renderAdminInsights);
    }
  });
  var insightDaysEl = document.getElementById("insightInactiveDays");
  if (insightDaysEl) {
    insightDaysEl.addEventListener("input", renderInactiveMembers);
    insightDaysEl.addEventListener("change", renderInactiveMembers);
  }
  if (adminMissedQuestionsEl) {
    adminMissedQuestionsEl.addEventListener("click", function (event) {
      var sortKey = event.target && event.target.getAttribute("data-insight-sort");
      var editId = event.target && event.target.getAttribute("data-insight-edit");
      if (sortKey) {
        if (insightSortKey === sortKey) {
          insightSortDir = insightSortDir === "desc" ? "asc" : "desc";
        } else {
          insightSortKey = sortKey;
          insightSortDir = sortKey === "prompt" || sortKey === "topic" || sortKey === "difficulty" ? "asc" : "desc";
        }
        renderAdminInsights();
      }
      if (editId) {
        var row = adminQuestionRows.filter(function (item) { return item.id === editId; })[0];
        showAdminSection("questions");
        loadAdminQuestions();
        if (row) {
          openQuestionEditor(row);
        }
      }
    });
  }

  document.getElementById("questionSearch").addEventListener("input", resetQuestionListWindow);
  (function bindQuestionSearchHelp() {
    var button = document.getElementById("questionSearchHelpButton");
    var popover = document.getElementById("questionSearchHelp");
    var helpWrap = button.parentNode;
    var pinned = false;
    var hovered = false;
    var focused = false;
    var forceClosed = false;
    var ignoreFocusOpen = false;
    if (!button || !popover || !helpWrap) {
      return;
    }
    function placePopover() {
      popover.classList.remove("search-help-popover-above");
      if (popover.hidden) {
        return;
      }
      if (popover.getBoundingClientRect().bottom > window.innerHeight - 8) {
        popover.classList.add("search-help-popover-above");
      }
    }
    function sync() {
      var open = !forceClosed && (pinned || hovered || focused);
      popover.hidden = !open;
      button.setAttribute("aria-expanded", open ? "true" : "false");
      placePopover();
    }
    function closeHelp() {
      pinned = false;
      hovered = false;
      focused = false;
      forceClosed = true;
      sync();
    }
    button.addEventListener("mouseenter", function () {
      hovered = true;
      forceClosed = false;
      sync();
    });
    helpWrap.addEventListener("mouseleave", function () {
      hovered = false;
      if (!pinned) {
        forceClosed = false;
      }
      sync();
    });
    button.addEventListener("focus", function () {
      focused = true;
      if (!ignoreFocusOpen) {
        forceClosed = false;
      }
      ignoreFocusOpen = false;
      sync();
    });
    button.addEventListener("blur", function () {
      focused = false;
      if (!pinned) {
        forceClosed = false;
      }
      sync();
    });
    button.addEventListener("click", function (event) {
      event.preventDefault();
      if (pinned) {
        pinned = false;
        forceClosed = true;
      } else {
        pinned = true;
        forceClosed = false;
      }
      sync();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !popover.hidden) {
        closeHelp();
        ignoreFocusOpen = true;
        button.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (button.contains(event.target) || popover.contains(event.target)) {
        return;
      }
      closeHelp();
    });
  })();
  function bindSectionHelp(buttonId, popoverId) {
    var button = document.getElementById(buttonId);
    var popover = document.getElementById(popoverId);
    var helpWrap = button && button.parentNode;
    var pinned = false;
    var hovered = false;
    var focused = false;
    var forceClosed = false;
    var ignoreFocusOpen = false;
    if (!button || !popover || !helpWrap) {
      return;
    }
    function placePopover() {
      popover.classList.remove("search-help-popover-above");
      if (popover.hidden) {
        return;
      }
      if (popover.getBoundingClientRect().bottom > window.innerHeight - 8) {
        popover.classList.add("search-help-popover-above");
      }
    }
    function sync() {
      var open = !forceClosed && (pinned || hovered || focused);
      popover.hidden = !open;
      button.setAttribute("aria-expanded", open ? "true" : "false");
      placePopover();
    }
    function closeHelp() {
      pinned = false;
      hovered = false;
      focused = false;
      forceClosed = true;
      sync();
    }
    button.addEventListener("mouseenter", function () {
      hovered = true;
      forceClosed = false;
      sync();
    });
    helpWrap.addEventListener("mouseleave", function () {
      hovered = false;
      if (!pinned) {
        forceClosed = false;
      }
      sync();
    });
    button.addEventListener("focus", function () {
      focused = true;
      if (!ignoreFocusOpen) {
        forceClosed = false;
      }
      ignoreFocusOpen = false;
      sync();
    });
    button.addEventListener("blur", function () {
      focused = false;
      if (!pinned) {
        forceClosed = false;
      }
      sync();
    });
    button.addEventListener("click", function (event) {
      event.preventDefault();
      if (pinned) {
        pinned = false;
        forceClosed = true;
      } else {
        pinned = true;
        forceClosed = false;
      }
      sync();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !popover.hidden) {
        closeHelp();
        ignoreFocusOpen = true;
        button.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (button.contains(event.target) || popover.contains(event.target)) {
        return;
      }
      closeHelp();
    });
  }
  bindSectionHelp("sectionHelpButton", "sectionHelp");
  bindSectionHelp("adminSectionHelpButton", "adminSectionHelp");
  ["questionTopicFilter", "questionTypeFilter", "questionDifficultyFilter", "questionActiveFilter", "questionQualificationFilter"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", resetQuestionListWindow);
    }
  });
  if (document.getElementById("adminReferenceOptions")) {
    document.getElementById("adminReferenceOptions").addEventListener("change", function () {
      updateReferenceSummaryFor(
        document.getElementById("adminReferenceSummary"),
        selectedAdminReferences()
      );
      resetQuestionListWindow();
    });
  }
  if (document.getElementById("adminSectionFilter")) {
    document.getElementById("adminSectionFilter").addEventListener("input", resetQuestionListWindow);
  }
  if (document.getElementById("questionShowMoreButton")) {
    document.getElementById("questionShowMoreButton").addEventListener("click", function () {
      adminQuestionVisibleCount += 50;
      renderAdminQuestions();
    });
  }
  if (document.getElementById("adminTabImportExport")) {
    document.getElementById("adminTabImportExport").addEventListener("click", function () {
      showAdminSection("import");
    });
  }

  document.getElementById("questionAddButton").addEventListener("click", function () {
    openQuestionEditor(null);
  });
  document.getElementById("questionCsvFile").addEventListener("change", handleCsvFileChosen);
  document.getElementById("questionCsvUpdateExisting").addEventListener("change", function () {
    if (csvPreviewRecords.length) {
      renderCsvPreview();
    }
  });
  document.getElementById("questionCsvImportButton").addEventListener("click", importCsvPreview);
  document.getElementById("questionCsvPreviewToggle").addEventListener("click", function () {
    setCsvPreviewTableVisible(!csvPreviewTableVisible);
  });
  document.getElementById("questionCsvInstructionsButton").addEventListener("click", function () {
    var help = document.getElementById("questionCsvHelp");
    setCsvInstructionsVisible(help && help.hidden);
  });
  document.getElementById("questionExportJsonButton").addEventListener("click", exportQuestionsJson);
  document.getElementById("questionExportCsvButton").addEventListener("click", exportQuestionsCsv);
  document.getElementById("questionType").addEventListener("change", syncQuestionTypeFields);
  document.getElementById("questionAddChoice").addEventListener("click", function () {
    document.getElementById("questionChoicesList").insertAdjacentHTML("beforeend", choiceRowHtml("", "", false));
  });
  document.getElementById("questionAddMatch").addEventListener("click", function () {
    document.getElementById("questionMatchList").insertAdjacentHTML("beforeend", matchRowHtml("", "", "", ""));
  });
  document.getElementById("questionChoicesList").addEventListener("click", function (event) {
    if (event.target && event.target.getAttribute("data-remove-choice") !== null) {
      event.target.closest(".question-choice-row").remove();
    }
  });
  document.getElementById("questionMatchList").addEventListener("click", function (event) {
    if (event.target && event.target.getAttribute("data-remove-match") !== null) {
      event.target.closest(".question-match-row").remove();
    }
  });
  document.getElementById("questionPreviewButton").addEventListener("click", function () {
    renderQuestionPreview(readQuestionForm());
  });
  document.getElementById("questionCancelButton").addEventListener("click", function () {
    questionEditorEl.hidden = true;
    editingQuestionId = null;
    if (disputeEditorReturn) {
      disputeEditorReturn = false;
      showAdminSection("disputes");
      loadAdminDisputes();
    }
  });
  questionEditorEl.addEventListener("submit", function (event) {
    event.preventDefault();
    var question = readQuestionForm();
    var errors = validateQuestionForm(question);
    if (errors.length) {
      setQuestionEditorError(errors.join(" "));
      return;
    }
    persistQuestion(question, !editingQuestionId).then(function () {
      questionEditorEl.hidden = true;
      editingQuestionId = null;
      setQuestionEditorError("");
      return refreshQuestionsAfterSave().then(function () {
        if (disputeEditorReturn) {
          disputeEditorReturn = false;
          showAdminSection("disputes");
          return loadAdminDisputes();
        }
      });
    }).catch(function (error) {
      setQuestionEditorError(error.message || "Could not save the question.");
    });
  });
  adminQuestionsListEl.addEventListener("click", function (event) {
    var editId = event.target && event.target.getAttribute("data-question-edit");
    var toggleId = event.target && event.target.getAttribute("data-question-toggle");
    if (editId) {
      var row = adminQuestionRows.filter(function (item) { return item.id === editId; })[0];
      if (row) {
        openQuestionEditor(row);
      }
    }
    if (toggleId) {
      var target = adminQuestionRows.filter(function (item) { return item.id === toggleId; })[0];
      if (!target) {
        return;
      }
      var updated = rowToQuestion(target);
      updated.active = target.active === false;
      persistQuestion(updated, false).then(function () {
        return refreshQuestionsAfterSave();
      }).catch(function (error) {
        adminQuestionsNoteEl.textContent = error.message || "Could not update the question.";
      });
    }
  });

  setupTabsEl.addEventListener("click", function (event) {
    var tab = event.target.closest ? event.target.closest("button.setup-tab") : null;
    if (!tab || tab.hidden) {
      return;
    }
    if (tab === tabChallengesEl) {
      toggleSetupView("challenges");
    } else if (tab === tabProgressEl) {
      toggleSetupView("progress");
    } else if (tab === tabAdminEl) {
      toggleSetupView("admin");
    }
  });

  ["closeChallenges", "closeProgress", "closeAdmin"].forEach(function (id) {
    var button = document.getElementById(id);
    if (button) {
      button.addEventListener("click", closeSetupPanel);
    }
  });

  setupTabsEl.addEventListener("keydown", function (event) {
    var tabs = visibleSetupTabs();
    var current = document.activeElement;
    var index = tabs.indexOf(current);
    if (index === -1) {
      return;
    }
    var next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    tabs[next].focus();
    if (tabs[next] === tabChallengesEl) {
      applySetupTab("challenges");
    } else if (tabs[next] === tabProgressEl) {
      applySetupTab("progress");
    } else if (tabs[next] === tabAdminEl) {
      applySetupTab("admin");
    }
  });

  (function bindSarTrainerHelp() {
    var link = sarTrainerLinkEl;
    var popover = document.getElementById("sarTrainerHelp");
    var helpWrap = link && link.parentNode;
    var hovered = false;
    var focused = false;
    if (!link || !popover || !helpWrap) {
      return;
    }
    function placePopover() {
      popover.classList.remove("search-help-popover-above");
      if (popover.hidden) {
        return;
      }
      if (popover.getBoundingClientRect().bottom > window.innerHeight - 8) {
        popover.classList.add("search-help-popover-above");
      }
    }
    function sync() {
      popover.hidden = !(hovered || focused);
      placePopover();
    }
    link.addEventListener("mouseenter", function () {
      hovered = true;
      sync();
    });
    helpWrap.addEventListener("mouseleave", function () {
      hovered = false;
      sync();
    });
    link.addEventListener("focus", function () {
      focused = true;
      sync();
    });
    link.addEventListener("blur", function () {
      focused = false;
      sync();
    });
  })();

  attemptsMoreButton.addEventListener("click", function () {
    attemptsExpanded = !attemptsExpanded;
    renderRecentAttempts(recentAttemptsCache, recentAttemptsNoteEl.textContent);
  });

  signInButton.addEventListener("click", startGoogleSignIn);
  signOutButton.addEventListener("click", signOut);
  accessRequestForm.addEventListener("submit", submitAccessRequest);
  accessRequestForm.addEventListener("change", function (event) {
    var target = event.target;
    if (!target || (target.name !== "requested_qualifications" && target.name !== "requested_qualifications_none")) {
      return;
    }
    syncRequestedQualificationNone(target);
  });
  adminProgressListEl.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-progress-expand]") : null;
    if (!button) {
      return;
    }
    var card = button.closest(".member-progress");
    if (!card) {
      return;
    }
    var detail = card.querySelector(".member-progress-detail");
    var email = button.getAttribute("data-progress-expand");
    var attempts = attemptsForEmail(adminProgressListEl._attempts || [], email);
    var summary = summarizeProgress(attempts);
    if (detail.hidden) {
      detail.hidden = false;
      detail.innerHTML = progressTableHtml("By topic", summary.byTopic, weakestTopicNames(summary.byTopic));
      button.textContent = "Hide topic breakdown";
    } else {
      detail.hidden = true;
      detail.innerHTML = "";
      button.textContent = "Show topic breakdown";
    }
  });

  adminRequestsListEl.addEventListener("change", function (event) {
    var target = event.target;
    var card = target && target.closest ? target.closest(".admin-request") : null;
    if (!card || !target) {
      return;
    }
    if (!target.hasAttribute("data-admin-qualification") && !target.hasAttribute("data-admin-qualification-none")) {
      return;
    }
    syncAdminQualificationNone(card, target);
  });
  adminRequestsListEl.addEventListener("click", function (event) {
    var button = event.target.closest ? event.target.closest("[data-admin-action]") : null;
    if (!button) {
      return;
    }
    var card = button.closest(".admin-request");
    if (!card) {
      return;
    }
    reviewAccessRequest(card, button.getAttribute("data-admin-action"));
  });

  imageLightboxCloseEl.addEventListener("click", closeImageLightbox);
  imageLightboxEl.addEventListener("click", function (event) {
    if (event.target && event.target.getAttribute("data-lightbox-close") === "true") {
      closeImageLightbox();
    }
  });
  document.addEventListener("keydown", function (event) {
    if (imageLightboxEl.hidden) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeImageLightbox();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      imageLightboxCloseEl.focus();
    }
  });

  document.addEventListener("DOMContentLoaded", initAuth);
})();
