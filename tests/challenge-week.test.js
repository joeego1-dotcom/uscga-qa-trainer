const assert = require("assert");
const week = require("../js/challenge-week.js");

function atNy(isoLocal) {
  // isoLocal is a wall time in America/New_York, without offset.
  // Build the UTC instant by probing the zone offset for that civil time.
  const guess = new Date(isoLocal + "Z");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(guess);
  const map = {};
  parts.forEach(function (part) {
    map[part.type] = part.value;
  });
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second)
  );
  const offset = asUtc - guess.getTime();
  return new Date(guess.getTime() - offset);
}

assert.strictEqual(week.challengeWeekStart(atNy("2026-01-01T00:00:00")), "2025-12-26");
assert.strictEqual(week.challengeWeekStart(atNy("2026-01-02T00:00:00")), "2026-01-02");
assert.strictEqual(week.challengeWeekStart(atNy("2026-01-01T23:59:59")), "2025-12-26");
assert.strictEqual(week.challengeWeekStart(atNy("2026-01-08T11:59:00")), "2026-01-02");

// Friday boundary: Thursday night stays in the week that began the previous Friday.
assert.strictEqual(week.challengeWeekStart(atNy("2026-12-31T23:59:59")), "2026-12-25");
assert.strictEqual(week.challengeWeekStart(atNy("2027-01-01T00:00:00")), "2027-01-01");
assert.strictEqual(week.challengeWeekEnd("2027-01-01"), "2027-01-07");
assert.strictEqual(week.formatChallengeWeekRange("2027-01-01"), "Fri Jan 1 – Thu Jan 7");

// DST spring forward: 2026-03-08 is a Sunday. Friday before is 2026-03-06.
assert.strictEqual(week.challengeWeekStart(atNy("2026-03-06T00:00:00")), "2026-03-06");
assert.strictEqual(week.challengeWeekStart(atNy("2026-03-08T01:30:00")), "2026-03-06");
assert.strictEqual(week.challengeWeekStart(atNy("2026-03-08T03:30:00")), "2026-03-06");
assert.strictEqual(week.challengeWeekStart(atNy("2026-03-12T23:59:59")), "2026-03-06");
assert.strictEqual(week.challengeWeekStart(atNy("2026-03-13T00:00:00")), "2026-03-13");

// DST fall back: 2026-11-01 is a Sunday. Friday before is 2026-10-30.
assert.strictEqual(week.challengeWeekStart(atNy("2026-10-30T00:00:00")), "2026-10-30");
assert.strictEqual(week.challengeWeekStart(atNy("2026-11-01T01:30:00")), "2026-10-30");
assert.strictEqual(week.challengeWeekStart(atNy("2026-11-05T23:59:59")), "2026-10-30");
assert.strictEqual(week.challengeWeekStart(atNy("2026-11-06T00:00:00")), "2026-11-06");

assert.strictEqual(week.questionMatchesTrack({ qualifications: ["Crew"] }, "surface"), true);
assert.strictEqual(week.questionMatchesTrack({ qualifications: ["Aircrew"] }, "surface"), false);
assert.strictEqual(week.questionMatchesTrack({ qualifications: ["Crew", "Aircrew"] }, "aviation"), true);
assert.strictEqual(week.questionMatchesTrack({ qualifications: ["Flight Examiner"] }, "aviation"), true);
assert.strictEqual(week.questionMatchesTrack({ qualifications: [] }, "general"), true);
assert.strictEqual(week.questionMatchesTrack({}, "general"), true);
assert.strictEqual(week.questionMatchesTrack({ qualifications: ["Crew"] }, "general"), false);
assert.strictEqual(week.questionMatchesTrack({ qualifications: [] }, "surface"), false);
assert.strictEqual(week.questionMatchesTrack({ qualifications: [] }, "aviation"), false);
assert.deepStrictEqual(week.trackQualifications("general"), []);

const picked = week.pickChallengeQuestionIds(
  ["a", "b", "c", "d"],
  ["a", "b"],
  3,
  function () { return 0; }
);
assert.strictEqual(picked.length, 3);
assert.ok(picked.indexOf("c") !== -1 || picked.indexOf("d") !== -1);
assert.strictEqual(picked.filter(function (id) { return id === "a" || id === "b"; }).length, 1);

console.log("challenge-week tests passed");
