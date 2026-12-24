// Pathfinding algorithms on a grid, written as generator functions.
//
// A grid is { rows, cols, cells, start, finish }. `cells` is one flat array,
// so the cell at (row, col) has the index row * cols + col.
// Each algorithm yields the index of every cell it explores, and returns
// { path, cost } at the end, or null if the finish can't be reached.

const STEP_COST = { open: 1, mud: 5 }; // Walls can't be entered.

function neighbours(grid, cell) {
  const row = Math.floor(cell / grid.cols);
  const col = cell % grid.cols;
  const result = [];
  if (row > 0) result.push(cell - grid.cols);
  if (col < grid.cols - 1) result.push(cell + 1);
  if (row < grid.rows - 1) result.push(cell + grid.cols);
  if (col > 0) result.push(cell - 1);
  return result.filter((next) => grid.cells[next] !== "wall");
}

// Steps between two cells if nothing were in the way (Manhattan distance).
function distance(grid, a, b) {
  const rows = Math.abs(Math.floor(a / grid.cols) - Math.floor(b / grid.cols));
  const cols = Math.abs((a % grid.cols) - (b % grid.cols));
  return rows + cols;
}

// Walks backwards from the finish to the start, then adds up the cost.
function buildResult(grid, cameFrom) {
  const path = [grid.finish];
  while (path[0] !== grid.start) path.unshift(cameFrom.get(path[0]));
  const cost = path
    .slice(1)
    .reduce((total, cell) => total + STEP_COST[grid.cells[cell]], 0);
  return { path, cost };
}

// A binary min-heap: pop() always returns the item with the lowest priority.
class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(value, priority) {
    const items = this.items;
    items.push({ value, priority });
    let i = items.length - 1;
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (items[parent].priority <= items[i].priority) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  }

  pop() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        for (const child of [left, right]) {
          if (
            child < items.length &&
            items[child].priority < items[smallest].priority
          ) {
            smallest = child;
          }
        }
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top.value;
  }
}

// Breadth-first search: explore in the order cells were found. It finds the
// path with the fewest steps, but it doesn't notice that mud is slow.
function* breadthFirst(grid) {
  const queue = [grid.start];
  const cameFrom = new Map([[grid.start, null]]);
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    yield cell;
    if (cell === grid.finish) return buildResult(grid, cameFrom);
    for (const next of neighbours(grid, cell)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, cell);
      queue.push(next);
    }
  }
  return null;
}

// Dijkstra, A* and greedy search are the same loop. The only difference is
// how they decide which cell to explore next:
//   costSoFar = the cost of the best known path from the start to the cell
//   guess     = the distance from the cell to the finish, ignoring walls
function* lowestPriorityFirst(grid, priorityOf) {
  const heap = new MinHeap();
  const cameFrom = new Map();
  const costSoFar = new Map([[grid.start, 0]]);
  const explored = new Set();
  heap.push(grid.start, 0);

  while (heap.size > 0) {
    const cell = heap.pop();
    if (explored.has(cell)) continue; // A cheaper copy was handled already.
    explored.add(cell);
    yield cell;
    if (cell === grid.finish) return buildResult(grid, cameFrom);

    for (const next of neighbours(grid, cell)) {
      if (explored.has(next)) continue;
      const cost = costSoFar.get(cell) + STEP_COST[grid.cells[next]];
      if (costSoFar.has(next) && costSoFar.get(next) <= cost) continue;
      costSoFar.set(next, cost);
      cameFrom.set(next, cell);
      heap.push(next, priorityOf(cost, distance(grid, next, grid.finish)));
    }
  }
  return null;
}

const dijkstra = (grid) => lowestPriorityFirst(grid, (cost) => cost);
const aStar = (grid) => lowestPriorityFirst(grid, (cost, guess) => cost + guess);
const greedy = (grid) => lowestPriorityFirst(grid, (cost, guess) => guess);

const PATHFINDERS = {
  bfs: { name: "Breadth-first", run: breadthFirst, promise: "Fewest steps" },
  dijkstra: { name: "Dijkstra", run: dijkstra, promise: "Lowest cost" },
  astar: { name: "A*", run: aStar, promise: "Lowest cost" },
  greedy: { name: "Greedy", run: greedy, promise: "No guarantee" },
};

// Runs an algorithm to the end without drawing anything.
function solve(run, grid) {
  const search = run(grid);
  let explored = 0;
  let step = search.next();
  while (!step.done) {
    explored++;
    step = search.next();
  }
  return { explored, result: step.value };
}

// Makes a random map, trying again until the finish can be reached.
function makeGrid(rows, cols) {
  const middle = Math.floor(rows / 2) * cols;
  const grid = { rows, cols, start: middle + 1, finish: middle + cols - 2 };
  do {
    grid.cells = Array.from({ length: rows * cols }, () => {
      const roll = Math.random();
      if (roll < 0.25) return "wall";
      return roll < 0.4 ? "mud" : "open";
    });
    grid.cells[grid.start] = "open";
    grid.cells[grid.finish] = "open";
  } while (solve(breadthFirst, grid).result === null);
  return grid;
}

// Lets the tests load this file in Node. Browsers skip this line.
if (typeof module !== "undefined") {
  module.exports = { PATHFINDERS, MinHeap, makeGrid, solve };
}
