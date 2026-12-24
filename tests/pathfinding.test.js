const test = require("node:test");
const assert = require("node:assert");
const { PATHFINDERS, MinHeap, makeGrid, solve } = require("../js/pathfinding.js");

// Turns a drawing into a grid: S start, F finish, # wall, ~ mud, . open.
function parse(...lines) {
  const text = lines.join("");
  const types = { "#": "wall", "~": "mud" };
  return {
    rows: lines.length,
    cols: lines[0].length,
    cells: [...text].map((c) => types[c] ?? "open"),
    start: text.indexOf("S"),
    finish: text.indexOf("F"),
  };
}

test("the heap returns values from lowest to highest priority", () => {
  const heap = new MinHeap();
  for (const n of [5, 3, 8, 1, 9, 2, 3]) heap.push(n, n);
  const out = [];
  while (heap.size > 0) out.push(heap.pop());
  assert.deepStrictEqual(out, [1, 2, 3, 3, 5, 8, 9]);
});

for (const { name, run } of Object.values(PATHFINDERS)) {
  test(`${name} finds a way around a wall`, () => {
    const grid = parse("S#F", ".#.", "...");
    assert.deepStrictEqual(solve(run, grid).result, {
      path: [0, 3, 6, 7, 8, 5, 2],
      cost: 6,
    });
  });

  test(`${name} reports when there is no path`, () => {
    assert.strictEqual(solve(run, parse("S#F", ".#.")).result, null);
  });
}

test("Dijkstra and A* walk around mud, breadth-first goes through it", () => {
  const grid = parse("S~F", "...");
  assert.strictEqual(solve(PATHFINDERS.bfs.run, grid).result.cost, 6);
  assert.strictEqual(solve(PATHFINDERS.dijkstra.run, grid).result.cost, 4);
  assert.strictEqual(solve(PATHFINDERS.astar.run, grid).result.cost, 4);
});

test("on random maps, A* and Dijkstra agree and nothing beats them", () => {
  for (let i = 0; i < 200; i++) {
    const grid = makeGrid(15, 25);
    const cost = (key) => solve(PATHFINDERS[key].run, grid).result.cost;
    const best = cost("dijkstra");
    assert.strictEqual(cost("astar"), best);
    assert.ok(cost("bfs") >= best);
    assert.ok(cost("greedy") >= best);
  }
});
