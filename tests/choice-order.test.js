const assert = require("assert");
const order = require("../js/choice-order.js");

assert.strictEqual(order.choicePinsToEnd("All of the above"), true);
assert.strictEqual(order.choicePinsToEnd(" none of the above "), true);
assert.strictEqual(order.choicePinsToEnd("Both A and C"), true);
assert.strictEqual(order.choicePinsToEnd("Neither answer"), true);
assert.strictEqual(order.choicePinsToEnd("All of these"), true);
assert.strictEqual(order.choicePinsToEnd("None of these"), true);
assert.strictEqual(order.choicePinsToEnd("A and B"), true);
assert.strictEqual(order.choicePinsToEnd("A, B, and C"), true);
assert.strictEqual(order.choicePinsToEnd("A properly fitted life jacket"), false);
assert.strictEqual(order.choicePinsToEnd("Answer A"), false);

const choices = [
  { value: "a", text: "First" },
  { value: "b", text: "Second" },
  { value: "both", text: "Both A and B" },
  { value: "all", text: "All of the above" },
  { value: "c", text: "Third" },
];
const shuffled = order.shuffleChoicesKeepingPinned(choices, function () { return 0; });
assert.deepStrictEqual(shuffled.slice(-2).map(function (choice) { return choice.value; }), ["both", "all"]);
assert.deepStrictEqual(shuffled.slice(0, 3).map(function (choice) { return choice.value; }).sort(), ["a", "b", "c"]);

console.log("choice-order tests passed");
