/* Footer dates for every page.
 * App last updated comes from the latest commit on main, except on localhost
 * or when that lookup fails. Then the date in js/app-version.js is used.
 * The question date is filled in after the signed-in app loads questions.
 */
(function () {
  var CACHE_KEY = "uscga-qa-trainer-main-commit-date";
  var COMMITS_URL = "https://api.github.com/repos/joeego1-dotcom/uscga-qa-trainer/commits?sha=main&per_page=1";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function isLocalHost() {
    var host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1";
  }

  function fallbackDate() {
    return formatCalendarDate(window.USCGA_APP_LAST_UPDATED || "");
  }

  function formatCalendarDate(isoDate) {
    var parts = String(isoDate || "").split("-");
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    if (parts.length !== 3 || !MONTHS[month - 1] || !day) {
      return "";
    }
    return MONTHS[month - 1] + " " + day + ", " + parts[0];
  }

  function formatNewYorkDate(value) {
    var date = value ? new Date(value) : null;
    var parts;
    var map = {};
    if (!date || isNaN(date.getTime())) {
      return "";
    }
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "short",
      day: "numeric",
      year: "numeric"
    }).formatToParts(date);
    parts.forEach(function (part) {
      map[part.type] = part.value;
    });
    if (!map.month || !map.day || !map.year) {
      return "";
    }
    return map.month + " " + map.day + ", " + map.year;
  }

  function setAppDate(text) {
    var el = document.getElementById("footerAppUpdated");
    if (el && text) {
      el.textContent = text;
    }
  }

  function readCachedCommitDate() {
    try {
      return window.sessionStorage.getItem(CACHE_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  function writeCachedCommitDate(iso) {
    try {
      window.sessionStorage.setItem(CACHE_KEY, iso);
    } catch (error) {
      /* The footer still shows the fetched date for this page. */
    }
  }

  function showFallbackAppDate() {
    setAppDate(fallbackDate());
  }

  function loadAppDate() {
    var cached;
    if (isLocalHost()) {
      showFallbackAppDate();
      return;
    }
    cached = readCachedCommitDate();
    if (cached && formatNewYorkDate(cached)) {
      setAppDate(formatNewYorkDate(cached));
      return;
    }
    fetch(COMMITS_URL, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("GitHub commit lookup failed");
        }
        return response.json();
      })
      .then(function (rows) {
        var commit = rows && rows[0] && rows[0].commit;
        var iso = commit && ((commit.committer && commit.committer.date) || (commit.author && commit.author.date));
        var formatted = formatNewYorkDate(iso);
        if (!formatted) {
          throw new Error("GitHub commit date missing");
        }
        writeCachedCommitDate(iso);
        setAppDate(formatted);
      })
      .catch(function () {
        showFallbackAppDate();
      });
  }

  function newestQuestionStamp(rows) {
    var newest = "";
    var newestTime = 0;
    (rows || []).forEach(function (row) {
      var stamp = row && (row.updated_at || row.created_at);
      var time = stamp ? new Date(stamp).getTime() : NaN;
      if (!isNaN(time) && time >= newestTime) {
        newestTime = time;
        newest = stamp;
      }
    });
    return newest;
  }

  function setQuestionDateFromRows(rows) {
    var el = document.getElementById("footerQuestionUpdated");
    var formatted = formatNewYorkDate(newestQuestionStamp(rows));
    if (!el) {
      return;
    }
    el.textContent = formatted
      ? "Question database last updated " + formatted + "."
      : "Question database last updated after sign-in.";
  }

  function clearQuestionDate() {
    var el = document.getElementById("footerQuestionUpdated");
    if (el) {
      el.textContent = "Question database last updated after sign-in.";
    }
  }

  window.UscgaFooterDates = {
    setQuestionDateFromRows: setQuestionDateFromRows,
    clearQuestionDate: clearQuestionDate,
    formatNewYorkDate: formatNewYorkDate
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadAppDate);
  } else {
    loadAppDate();
  }
})();
