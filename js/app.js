/* USCGA Q&A Trainer — Step 7
 * Google sign-in, members allowlist, access requests, SurveyJS quiz,
 * saved attempts, and optional question images.
 */

(function () {
  var QUESTION_BANK_URL = "questions/sample.json";
  var DIFFICULTY_ORDER = ["basic", "intermediate", "advanced"];
  var STUB_STORAGE_KEY = "uscga-qa-trainer-auth-stub";
  var STUB_ATTEMPTS_KEY = "uscga-qa-trainer-stub-attempts";
  var STUB_REQUESTS_KEY = "uscga-qa-trainer-stub-requests";
  var INACTIVE_MESSAGE = "Your account isn't on the USCGA member allowlist. Contact your admin.";
  var ALLOWED_QUALIFICATIONS = ["Crew", "Coxswain", "Aircrew"];
  var bank = null;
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
    allowlistChecking = false;
    hideQuizScreens();
    if (adminRequestsEl) {
      adminRequestsEl.hidden = true;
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
    updateMatchSummary();
    loadRecentAttempts();
    loadAdminRequests();
    setStatus("");
    window.scrollTo(0, 0);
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
    var boxes = root.querySelectorAll('input[name="requested_qualifications"]:checked, input[name="admin_qualifications"]:checked');
    var values = [];
    var i;
    for (i = 0; i < boxes.length; i++) {
      if (ALLOWED_QUALIFICATIONS.indexOf(boxes[i].value) !== -1) {
        values.push(boxes[i].value);
      }
    }
    return values;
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
      .select("id, email, full_name, status, created_at, review_note")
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
        message: "Request pending since " + formatAttemptDate(latest.created_at) + ".",
        showForm: false
      });
      return;
    }
    if (latest && latest.status === "denied") {
      showAccessGate(user, {
        message: "Your access request was denied." +
          (latest.review_note ? " Review note: " + latest.review_note : "") +
          " You may submit a new request.",
        showForm: true
      });
      return;
    }
    showAccessGate(user, {
      message: "You are signed in, but this Google account is not an active USCGA member. Request access below.",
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

    adminRequestsEl.hidden = false;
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
      html += "<p>Requested: " + escapeHtml(quals.join(", ") || "(none)") + "</p>";
      html += "<p>Note: " + escapeHtml(req.note || "(none)") + "</p>";
      html += "<p>Submitted: " + escapeHtml(formatAttemptDate(req.created_at)) + "</p>";
      html += '<fieldset><legend>Qualifications to grant</legend><div class="option-list">';
      var q;
      for (q = 0; q < ALLOWED_QUALIFICATIONS.length; q++) {
        var value = ALLOWED_QUALIFICATIONS[q];
        html += '<label><input type="checkbox" name="admin_qualifications" value="' + value + '"' +
          (quals.indexOf(value) !== -1 ? " checked" : "") + "> " + value + "</label>";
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

    supabaseClient
      .from("access_requests")
      .select("id, email, full_name, member_id, flotilla, requested_qualifications, note, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .then(function (result) {
        if (result.error) {
          renderAdminRequests([], result.error.message || "Could not load pending requests.");
          return;
        }
        renderAdminRequests(result.data || [], "");
      })
      .catch(function () {
        renderAdminRequests([], "Could not load pending requests.");
      });
  }

  function reviewAccessRequest(card, action) {
    var requestId = card.getAttribute("data-request-id");
    var qualifications = selectedQualifications(card);
    var roleSelect = card.querySelector('select[name="admin_role"]');
    var noteInput = card.querySelector('input[name="admin_review_note"]');
    var role = roleSelect ? roleSelect.value : "member";
    var reviewNote = noteInput ? noteInput.value : "";
    var confirmText = action === "approve"
      ? "Approve this access request and add the member to the allowlist?"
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
        }
      }
      writeStubRequests(requests);
      work = Promise.resolve();
    } else if (!supabaseClient) {
      work = Promise.reject(new Error("Sign-in is not available. Reload the page and try again."));
    } else if (action === "approve") {
      work = supabaseClient.rpc("approve_access_request", {
        request_id: requestId,
        qualifications: qualifications,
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

  function currentFilterSnapshot() {
    return {
      qualification: selectedQualification(),
      difficulty: selectedDifficulties(),
      topic: topicSelect.value || "All",
      limit: limitSelect.value || "all"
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
    return (data.qualification || "All") + " · " + difficulty + " · " + (data.topic || "All") + " · limit " + limit;
  }

  function buildAttemptPayload(result) {
    var answers = [];
    for (var i = 0; i < result.review.length; i++) {
      var item = result.review[i];
      answers.push({
        id: item.question.id,
        correct: item.correct,
        given: item.given == null ? null : item.given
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
      answers: answers
    };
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
    window.sessionStorage.setItem(STUB_ATTEMPTS_KEY, JSON.stringify(attempts.slice(0, 10)));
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
      stubAttempts.unshift(payload);
      writeStubAttempts(stubAttempts);
      setSaveStatus("Stub attempt saved locally. This is not written to Supabase.", "saved");
      return;
    }

    if (!supabaseClient) {
      setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
      return;
    }

    supabaseClient
      .from("quiz_attempts")
      .insert(payload)
      .then(function (insertResult) {
        if (insertResult.error) {
          setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
          return;
        }
        setSaveStatus("Attempt saved.", "saved");
      })
      .catch(function () {
        setSaveStatus("Could not save this attempt. Your score is still shown below.", "failed");
      });
  }

  function renderRecentAttempts(attempts, note) {
    recentAttemptsNoteEl.textContent = note || "";
    if (!attempts.length) {
      recentAttemptsListEl.innerHTML = "<p class=\"setup-help\">No saved attempts yet.</p>";
      return;
    }

    var html = "";
    for (var i = 0; i < attempts.length; i++) {
      var attempt = attempts[i];
      html += '<article class="attempt-item">';
      html += "<p><strong>" + escapeHtml(formatAttemptDate(attempt.completed_at)) + "</strong></p>";
      html += "<p>" + escapeHtml(formatAttemptFilters(attempt.filters)) + "</p>";
      html += "<p>Score: " + escapeHtml(String(attempt.correct_count)) + " out of " +
        escapeHtml(String(attempt.question_count)) + " (" + escapeHtml(String(attempt.score_pct)) + "%)</p>";
      html += "</article>";
    }
    recentAttemptsListEl.innerHTML = html;
  }

  function loadRecentAttempts() {
    if (authStubRequested()) {
      renderRecentAttempts(
        readStubAttempts(),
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
      var reviewImages = questionImageList(q);
      for (var imageIndex = 0; imageIndex < reviewImages.length; imageIndex++) {
        html += imageFigureHtml(reviewImages[imageIndex]);
      }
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
    bindReviewImageControls();
    setupEl.hidden = true;
    surveyEl.hidden = true;
    resultsEl.hidden = false;
    setStatus("");
    saveAttempt(result);
    window.scrollTo(0, 0);
  }

  function startQuiz() {
    if (!currentUser || !isActiveMember(currentMember)) {
      showSignedOut("Sign in with Google to open the quiz.");
      return;
    }
    var matches = matchingQuestions();
    if (matches.length === 0) {
      updateMatchSummary();
      return;
    }

    activeQuestions = applyLimit(matches);
    activeFilters = currentFilterSnapshot();
    quizStartedAt = new Date().toISOString();
    resultsEl.hidden = true;
    setupEl.hidden = true;
    surveyEl.hidden = false;
    reviewListEl.innerHTML = "";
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

  function loadBank() {
    if (typeof Survey === "undefined") {
      setStatus("SurveyJS did not load. Check the network connection and reload the page.", true);
      return;
    }

    bankLoading = true;
    setStatus("Loading the sample question bank…");
    fetch(QUESTION_BANK_URL)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Could not load " + QUESTION_BANK_URL + " (HTTP " + response.status + ")");
        }
        return response.json();
      })
      .then(function (data) {
        bank = data;
        bankLoaded = true;
        bankLoading = false;
        validateQuestionImages(bank.questions || []);
        buildFilterControls();
        showSetup();
      })
      .catch(function (error) {
        bankLoading = false;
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

  signInButton.addEventListener("click", startGoogleSignIn);
  signOutButton.addEventListener("click", signOut);
  accessRequestForm.addEventListener("submit", submitAccessRequest);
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
