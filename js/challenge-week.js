/* Weekly challenge calendar and question picking.
 * A challenge week starts Friday 12:00 AM America/New_York.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.UscgaChallengeWeek = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var SURFACE_QUALS = ["Crew", "Coxswain"];
  var AVIATION_QUALS = [
    "Aircrew",
    "Air Observer",
    "Copilot",
    "First Pilot",
    "Aircraft Commander",
    "Instructor Pilot",
    "Flight Examiner"
  ];

  function nyParts(date) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date || new Date());
    var map = {};
    parts.forEach(function (part) {
      map[part.type] = part.value;
    });
    return {
      weekday: map.weekday,
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day)
    };
  }

  function isoDate(year, month, day) {
    return String(year).padStart(4, "0") + "-" +
      String(month).padStart(2, "0") + "-" +
      String(day).padStart(2, "0");
  }

  function addDays(iso, days) {
    var parts = String(iso).split("-");
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + days));
    return isoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  function weekdayIndex(name) {
    return { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[name];
  }

  function challengeWeekStart(date) {
    var parts = nyParts(date || new Date());
    var dow = weekdayIndex(parts.weekday);
    var daysSinceFriday = (dow + 2) % 7;
    return addDays(isoDate(parts.year, parts.month, parts.day), -daysSinceFriday);
  }

  function challengeWeekEnd(weekStart) {
    return addDays(weekStart, 6);
  }

  function nextChallengeWeek(weekStart) {
    return addDays(weekStart, 7);
  }

  function formatChallengeDay(iso) {
    var parts = String(iso).split("-");
    var date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12));
    var weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
    var month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
    return weekday + " " + month + " " + date.getUTCDate();
  }

  function formatChallengeWeekRange(weekStart) {
    return formatChallengeDay(weekStart) + " – " + formatChallengeDay(challengeWeekEnd(weekStart));
  }

  function trackQualifications(track) {
    if (track === "aviation") {
      return AVIATION_QUALS.slice();
    }
    if (track === "general") {
      return [];
    }
    return SURFACE_QUALS.slice();
  }

  function questionMatchesTrack(question, track) {
    var quals = (question && question.qualifications) || [];
    var wanted;
    var i;
    if (track === "general") {
      return quals.length === 0;
    }
    wanted = trackQualifications(track);
    for (i = 0; i < wanted.length; i++) {
      if (quals.indexOf(wanted[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function shuffleIds(ids, randomFn) {
    var copy = (ids || []).slice();
    var random = randomFn || Math.random;
    var i;
    for (i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function pickChallengeQuestionIds(eligibleIds, usedIds, count, randomFn) {
    var used = {};
    var fresh = [];
    var reuse = [];
    var picked;
    (usedIds || []).forEach(function (id) {
      used[id] = true;
    });
    (eligibleIds || []).forEach(function (id) {
      if (used[id]) {
        reuse.push(id);
      } else {
        fresh.push(id);
      }
    });
    picked = shuffleIds(fresh, randomFn).slice(0, count);
    if (picked.length < count) {
      picked = picked.concat(shuffleIds(reuse, randomFn).slice(0, count - picked.length));
    }
    return picked;
  }

  return {
    SURFACE_QUALS: SURFACE_QUALS,
    AVIATION_QUALS: AVIATION_QUALS,
    challengeWeekStart: challengeWeekStart,
    challengeWeekEnd: challengeWeekEnd,
    nextChallengeWeek: nextChallengeWeek,
    formatChallengeDay: formatChallengeDay,
    formatChallengeWeekRange: formatChallengeWeekRange,
    trackQualifications: trackQualifications,
    questionMatchesTrack: questionMatchesTrack,
    pickChallengeQuestionIds: pickChallengeQuestionIds
  };
});
