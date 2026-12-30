/* Shuffle quiz choices while pinning catch-all and letter-reference answers. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.UscgaChoiceOrder = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function fisherYates(list, randomFn) {
    var copy = (list || []).slice();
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

  function normalizedChoiceText(text) {
    return String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function referencesOptionLetters(text) {
    var value = String(text || "").trim();
    var letters = value.match(/\b[A-H]\b/gi) || [];
    if (letters.length < 2) {
      return false;
    }
    return /\b[A-H]\b(?:\s*,\s*|\s+and\s+|\s+or\s+|\s*&\s*)\b[A-H]\b/i.test(value);
  }

  function choicePinsToEnd(text) {
    var value = normalizedChoiceText(text);
    if (!value) {
      return false;
    }
    if (
      value === "all of the above" ||
      value === "none of the above" ||
      value === "all of these" ||
      value === "none of these"
    ) {
      return true;
    }
    if (value.indexOf("both ") === 0 || value.indexOf("neither ") === 0) {
      return true;
    }
    return referencesOptionLetters(text);
  }

  function shuffleChoicesKeepingPinned(choices, randomFn) {
    var movable = [];
    var pinned = [];
    (choices || []).forEach(function (choice) {
      if (choicePinsToEnd(choice && choice.text)) {
        pinned.push(choice);
      } else {
        movable.push(choice);
      }
    });
    return fisherYates(movable, randomFn).concat(pinned);
  }

  return {
    fisherYates: fisherYates,
    choicePinsToEnd: choicePinsToEnd,
    shuffleChoicesKeepingPinned: shuffleChoicesKeepingPinned
  };
});
