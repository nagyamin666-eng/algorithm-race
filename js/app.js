// Connects the algorithms to the page. The same race code runs both modes:
// a mode only has to know how to make input, draw it and describe a result.

const ARRAY_SIZE = 48;
const GRID_ROWS = 15;
const GRID_COLS = 25;

const $ = (selector) => document.querySelector(selector);
const plural = (n, word) => `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`;

// ---------- Sorting mode ----------

const sortingMode = {
  algorithms: SORTS,
  defaults: ["merge", "insertion"],
  note: (algorithm) => `${algorithm.average} on average`,

  makeInput: () => makeArray($("#shape").value, ARRAY_SIZE),

  // Each lane sorts its own copy, so both start from the same input.
  startLane(lane, input) {
    lane.array = [...input];
    lane.steps = lane.algorithm.run(lane.array);
    lane.compares = 0;
    lane.writes = 0;
    lane.board.className = "board bars";
    lane.board.replaceChildren(
      ...lane.array.map(() => document.createElement("div"))
    );
  },

  onStep(lane, step) {
    lane.active = step;
    if (step.type === "compare") lane.compares++;
    else lane.writes++;
  },

  onFinish(lane) {
    lane.active = null;
  },

  draw(lane) {
    lane.array.forEach((value, i) => {
      const bar = lane.board.children[i];
      bar.style.height = `${(value / ARRAY_SIZE) * 100}%`;
      bar.className = lane.active?.indices.includes(i) ? lane.active.type : "";
    });
    lane.board.classList.toggle("done", lane.done);
    lane.stats.textContent =
      `${plural(lane.compares, "comparison")}, ${plural(lane.writes, "write")}`;
  },

  verdict([a, b]) {
    if (a.count === b.count) return `A tie at ${plural(a.count, "step")} each.`;
    const [winner, loser] = a.count < b.count ? [a, b] : [b, a];
    return `${winner.algorithm.name} wins with ${plural(winner.count, "step")}. ` +
      `${loser.algorithm.name} needed ${loser.count.toLocaleString("en")}.`;
  },
};

// ---------- Pathfinding mode ----------

const pathMode = {
  algorithms: PATHFINDERS,
  defaults: ["astar", "dijkstra"],
  note: (algorithm) => algorithm.promise,

  makeInput: () => makeGrid(GRID_ROWS, GRID_COLS),

  // Both lanes share one grid, because the algorithms never change it.
  startLane(lane, grid) {
    lane.steps = lane.algorithm.run(grid);
    lane.explored = new Set();
    lane.result = null;
    lane.board.className = "board grid";
    lane.board.style.setProperty("--cols", grid.cols);
    lane.board.replaceChildren(
      ...grid.cells.map((_, i) => {
        const cell = document.createElement("div");
        cell.dataset.cell = i;
        return cell;
      })
    );
  },

  onStep(lane, cell) {
    lane.explored.add(cell);
  },

  onFinish(lane, result) {
    lane.result = result;
  },

  draw(lane, grid) {
    const path = new Set(lane.result?.path);
    grid.cells.forEach((type, i) => {
      const classes = [type];
      if (lane.explored.has(i)) classes.push("explored");
      if (path.has(i)) classes.push("path");
      if (i === grid.start) classes.push("start");
      if (i === grid.finish) classes.push("finish");
      lane.board.children[i].className = classes.join(" ");
    });
    let text = `${plural(lane.explored.size, "cell")} explored`;
    if (lane.done) {
      text += lane.result ? `, path cost ${lane.result.cost}` : ", no path";
    }
    lane.stats.textContent = text;
  },

  verdict([a, b]) {
    if (!a.result) return "There is no way through. Erase some walls and try again.";
    const names = [a.algorithm.name, b.algorithm.name];
    const work =
      a.count === b.count
        ? `Both explored ${plural(a.count, "cell")}.`
        : `${a.count < b.count ? names[0] : names[1]} explored fewer cells ` +
          `(${Math.min(a.count, b.count)} against ${Math.max(a.count, b.count)}).`;
    const costs = [a.result.cost, b.result.cost];
    const quality =
      costs[0] === costs[1]
        ? `Both paths cost ${costs[0]}.`
        : `${costs[0] < costs[1] ? names[0] : names[1]} found the cheaper path ` +
          `(${Math.min(...costs)} against ${Math.max(...costs)}).`;
    return `${work} ${quality}`;
  },
};

// ---------- The race ----------

const MODES = { sorting: sortingMode, paths: pathMode };
let mode = sortingMode;
let input;
let playing = false;

const lanes = [...document.querySelectorAll(".lane")].map((element) => ({
  select: element.querySelector("select"),
  note: element.querySelector(".note"),
  board: element.querySelector(".board"),
  stats: element.querySelector(".stats"),
}));

const raceOver = () => lanes.every((lane) => lane.done);

function draw() {
  for (const lane of lanes) mode.draw(lane, input);
  $("#play").textContent = playing ? "Pause" : raceOver() ? "Race again" : "Start race";
  $("#step").disabled = playing || raceOver();
}

// Puts both lanes back at the starting line with the same input.
function reset() {
  playing = false;
  for (const lane of lanes) {
    lane.algorithm = mode.algorithms[lane.select.value];
    lane.note.textContent = mode.note(lane.algorithm);
    lane.count = 0;
    lane.done = false;
    lane.active = null;
    mode.startLane(lane, input);
  }
  $("#verdict").textContent = "Both lanes get the same input and take one step at a time.";
  draw();
}

function newInput() {
  input = mode.makeInput();
  reset();
}

// Moves every unfinished lane forward by one step.
function advance() {
  for (const lane of lanes) {
    if (lane.done) continue;
    const step = lane.steps.next();
    if (step.done) {
      lane.done = true;
      mode.onFinish(lane, step.value);
    } else {
      lane.count++;
      mode.onStep(lane, step.value);
    }
  }
  if (raceOver()) {
    playing = false;
    $("#verdict").textContent = mode.verdict(lanes);
  }
}

// The slider sets steps per second. Fast speeds need several steps per frame,
// so we save up time and spend it on whole steps.
let lastTime = 0;
let savedSteps = 0;

function frame(time) {
  if (!playing) return;
  const stepsPerSecond = 2 ** Number($("#speed").value);
  const seconds = Math.min(time - lastTime, 100) / 1000;
  savedSteps += Math.max(seconds, 0) * stepsPerSecond;
  lastTime = time;
  while (savedSteps >= 1 && playing) {
    advance();
    savedSteps--;
  }
  draw();
  requestAnimationFrame(frame);
}

function togglePlay() {
  if (raceOver()) reset();
  playing = !playing;
  if (playing) {
    lastTime = performance.now();
    savedSteps = 0;
    requestAnimationFrame(frame);
  }
  draw();
}

function setMode(name) {
  mode = MODES[name];
  document.body.dataset.mode = name;
  for (const tab of document.querySelectorAll("[data-tab]")) {
    tab.setAttribute("aria-pressed", tab.dataset.tab === name);
  }
  lanes.forEach((lane, i) => {
    lane.select.replaceChildren(
      ...Object.entries(mode.algorithms).map(
        ([key, algorithm]) => new Option(algorithm.name, key)
      )
    );
    lane.select.value = mode.defaults[i];
  });
  newInput();
}

// ---------- Drawing on the map ----------

function paint(cell) {
  const brush = $("#brush").value;
  if (cell === input.start || cell === input.finish) return;
  if (brush === "start" || brush === "finish") {
    input[brush] = cell;
    input.cells[cell] = "open";
  } else {
    input.cells[cell] = brush;
  }
}

function paintAt(event) {
  // elementFromPoint also works for touch, where the event target never changes.
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const cell = target?.dataset.cell;
  if (mode !== pathMode || cell === undefined) return;
  // Editing the map mid-race would be unfair, so go back to the start first.
  if (playing || lanes.some((lane) => lane.count > 0)) reset();
  paint(Number(cell));
  draw();
}

for (const lane of lanes) {
  lane.board.addEventListener("pointerdown", paintAt);
  lane.board.addEventListener("pointermove", (event) => {
    if (event.buttons === 1) paintAt(event);
  });
  lane.select.addEventListener("change", reset);
}

for (const tab of document.querySelectorAll("[data-tab]")) {
  tab.addEventListener("click", () => setMode(tab.dataset.tab));
}
$("#play").addEventListener("click", togglePlay);
$("#step").addEventListener("click", () => {
  advance();
  draw();
});
$("#reset").addEventListener("click", reset);
$("#new-input").addEventListener("click", newInput);
$("#shape").addEventListener("change", newInput);

setMode("sorting");
