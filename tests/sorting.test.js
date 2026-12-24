const test = require("node:test");
const assert = require("node:assert");
const { SORTS, makeArray } = require("../js/sorting.js");

const inputs = {
  empty: [],
  "one value": [7],
  duplicates: [3, 1, 3, 2, 1, 3],
  random: makeArray("random", 60),
  "nearly sorted": makeArray("nearly", 60),
  reversed: makeArray("reversed", 60),
  "few unique": makeArray("few", 60),
};

function countSteps(run, array) {
  return [...run([...array])].length;
}

for (const { name, run } of Object.values(SORTS)) {
  for (const [label, input] of Object.entries(inputs)) {
    test(`${name} sorts: ${label}`, () => {
      const actual = [...input];
      for (const _ of run(actual)); // Run to the end.
      assert.deepStrictEqual(actual, [...input].sort((a, b) => a - b));
    });
  }
}

test("insertion sort beats merge sort on sorted input", () => {
  const sorted = Array.from({ length: 50 }, (_, i) => i);
  assert.strictEqual(countSteps(SORTS.insertion.run, sorted), 49);
  assert.ok(countSteps(SORTS.merge.run, sorted) > 49);
});
