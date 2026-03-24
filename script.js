const GRID_ROWS = 10;
const GRID_COLS = 10;
const TRAP_PENALTY = 5;

const CellType = {
  EMPTY: "empty",
  OBSTACLE: "obstacle",
  TRAP: "trap",
  TREASURE: "treasure",
  START: "start"
};

const gridEl = document.getElementById("grid");
const algorithmSelect = document.getElementById("algorithmSelect");
const singleAlgorithmControl = document.getElementById("singleAlgorithmControl");
const raceControls = document.getElementById("raceControls");
const raceAlgorithmA = document.getElementById("raceAlgorithmA");
const raceAlgorithmB = document.getElementById("raceAlgorithmB");
const racePanel = document.getElementById("racePanel");
const raceAlgoAEl = document.getElementById("raceAlgoA");
const raceAlgoBEl = document.getElementById("raceAlgoB");
const raceStatsAEl = document.getElementById("raceStatsA");
const raceStatsBEl = document.getElementById("raceStatsB");
const raceTimeAEl = document.getElementById("raceTimeA");
const raceTimeBEl = document.getElementById("raceTimeB");
const raceWinnerEl = document.getElementById("raceWinner");

const toolSelect = document.getElementById("toolSelect");
const modeSelect = document.getElementById("modeSelect");
const speedRange = document.getElementById("speedRange");
const startBtn = document.getElementById("startBtn");
const randomBtn = document.getElementById("randomBtn");
const resetBtn = document.getElementById("resetBtn");
const themeBtn = document.getElementById("themeBtn");

const metricAlgorithm = document.getElementById("metricAlgorithm");
const metricSteps = document.getElementById("metricSteps");
const metricCost = document.getElementById("metricCost");
const metricTime = document.getElementById("metricTime");
const modeChip = document.getElementById("modeChip");
const statusText = document.getElementById("statusText");

let grid = [];
let startPos = { row: 0, col: 0 };
let treasurePos = { row: GRID_ROWS - 1, col: GRID_COLS - 1 };
let agentPos = { ...startPos };
let raceAgentPosA = { ...startPos };
let raceAgentPosB = { ...startPos };
let isAnimating = false;
let manualModeEnabled = false;

function makeCellData(type = CellType.EMPTY) {
  return {
    type,
    explored: false,
    inPath: false,
    arrow: "",
    raceExploredA: false,
    raceExploredB: false,
    racePathA: false,
    racePathB: false,
    raceArrowA: "",
    raceArrowB: ""
  };
}

function createGrid() {
  grid = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => makeCellData())
  );

  grid[startPos.row][startPos.col].type = CellType.START;
  grid[treasurePos.row][treasurePos.col].type = CellType.TREASURE;
  agentPos = { ...startPos };
  raceAgentPosA = { ...startPos };
  raceAgentPosB = { ...startPos };
  renderGrid();
}

function clearSearchPaint() {
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      grid[row][col].explored = false;
      grid[row][col].inPath = false;
      grid[row][col].arrow = "";
      grid[row][col].raceExploredA = false;
      grid[row][col].raceExploredB = false;
      grid[row][col].racePathA = false;
      grid[row][col].racePathB = false;
      grid[row][col].raceArrowA = "";
      grid[row][col].raceArrowB = "";
    }
  }
}

function renderGrid() {
  gridEl.innerHTML = "";
  const isRaceMode = modeSelect.value === "race";

  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const cellData = grid[row][col];
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.row = row;
      cell.dataset.col = col;

      if (cellData.type !== CellType.EMPTY) {
        cell.classList.add(cellData.type);
      }

      if (cellData.explored) {
        cell.classList.add("explored");
      }
      if (cellData.inPath) {
        cell.classList.add("path");
      }

      if (cellData.raceExploredA) {
        cell.classList.add("race-explored-a");
      }
      if (cellData.raceExploredB) {
        cell.classList.add("race-explored-b");
      }
      if (cellData.racePathA) {
        cell.classList.add("race-path-a");
      }
      if (cellData.racePathB) {
        cell.classList.add("race-path-b");
      }

      if (!isRaceMode && agentPos.row === row && agentPos.col === col) {
        cell.classList.add("agent");
      }

      if (isRaceMode && raceAgentPosA.row === row && raceAgentPosA.col === col) {
        cell.classList.add("agent-a");
      }

      if (isRaceMode && raceAgentPosB.row === row && raceAgentPosB.col === col) {
        cell.classList.add("agent-b");
      }

      if (cellData.arrow) {
        const arrowEl = document.createElement("span");
        arrowEl.className = "arrow";
        arrowEl.textContent = cellData.arrow;
        cell.appendChild(arrowEl);
      }

      if (cellData.raceArrowA) {
        const raceArrowAEl = document.createElement("span");
        raceArrowAEl.className = "arrow race-a-arrow";
        raceArrowAEl.textContent = cellData.raceArrowA;
        cell.appendChild(raceArrowAEl);
      }

      if (cellData.raceArrowB) {
        const raceArrowBEl = document.createElement("span");
        raceArrowBEl.className = "arrow race-b-arrow";
        raceArrowBEl.textContent = cellData.raceArrowB;
        cell.appendChild(raceArrowBEl);
      }

      cell.addEventListener("click", onCellClick);
      gridEl.appendChild(cell);
    }
  }
}

function onCellClick(event) {
  if (isAnimating) {
    return;
  }

  const row = Number(event.currentTarget.dataset.row);
  const col = Number(event.currentTarget.dataset.col);
  const tool = toolSelect.value;

  clearSearchPaint();
  raceAgentPosA = { ...startPos };
  raceAgentPosB = { ...startPos };

  if (tool === "obstacle") {
    if (isSpecialCell(row, col)) {
      return;
    }
    grid[row][col].type = CellType.OBSTACLE;
  } else if (tool === "trap") {
    if (isSpecialCell(row, col)) {
      return;
    }
    grid[row][col].type = CellType.TRAP;
  } else if (tool === "treasure") {
    if (row === startPos.row && col === startPos.col) {
      return;
    }
    grid[treasurePos.row][treasurePos.col].type = CellType.EMPTY;
    treasurePos = { row, col };
    grid[row][col].type = CellType.TREASURE;
  } else if (tool === "start") {
    if (row === treasurePos.row && col === treasurePos.col) {
      return;
    }
    grid[startPos.row][startPos.col].type = CellType.EMPTY;
    startPos = { row, col };
    agentPos = { row, col };
    raceAgentPosA = { row, col };
    raceAgentPosB = { row, col };
    grid[row][col].type = CellType.START;
  } else if (tool === "erase") {
    if (isSpecialCell(row, col)) {
      return;
    }
    grid[row][col].type = CellType.EMPTY;
  }

  setStatus("Grid updated. Ready to simulate.");
  renderGrid();
}

function isSpecialCell(row, col) {
  return (
    (row === startPos.row && col === startPos.col) ||
    (row === treasurePos.row && col === treasurePos.col)
  );
}

function setStatus(text) {
  statusText.textContent = text;
}

function updateModeChip() {
  const mode = modeSelect.value;
  if (mode === "manual") {
    modeChip.textContent = "Mode: Manual";
  } else if (mode === "race") {
    modeChip.textContent = "Mode: Race";
  } else {
    modeChip.textContent = "Mode: AI";
  }
}

function syncModeUI() {
  const isRaceMode = modeSelect.value === "race";
  singleAlgorithmControl.classList.toggle("hidden", isRaceMode);
  raceControls.classList.toggle("hidden", !isRaceMode);
  racePanel.classList.toggle("hidden", !isRaceMode);
}

function resetMetrics() {
  metricAlgorithm.textContent = "-";
  metricSteps.textContent = "0";
  metricCost.textContent = "0";
  metricTime.textContent = "0 ms";
}

function resetRaceMetrics() {
  raceAlgoAEl.textContent = "-";
  raceAlgoBEl.textContent = "-";
  raceStatsAEl.textContent = "0 / 0";
  raceStatsBEl.textContent = "0 / 0";
  raceTimeAEl.textContent = "0 ms";
  raceTimeBEl.textContent = "0 ms";
  raceWinnerEl.textContent = "-";
}

function updateMetrics({ algorithmName, steps, pathCost, timeMs }) {
  metricAlgorithm.textContent = algorithmName;
  metricSteps.textContent = String(steps);
  metricCost.textContent = String(pathCost);
  metricTime.textContent = `${timeMs} ms`;
}

function updateRaceMetrics(dataA, dataB, winner) {
  raceAlgoAEl.textContent = algorithmLabel(dataA.algorithm);
  raceAlgoBEl.textContent = algorithmLabel(dataB.algorithm);
  raceStatsAEl.textContent = `${dataA.steps} / ${dataA.pathCost}`;
  raceStatsBEl.textContent = `${dataB.steps} / ${dataB.pathCost}`;
  raceTimeAEl.textContent = `${dataA.timeMs} ms`;
  raceTimeBEl.textContent = `${dataB.timeMs} ms`;
  raceWinnerEl.textContent = winner;
}

function heuristic(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function getNeighbors(node) {
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 }
  ];

  const neighbors = [];
  for (const d of dirs) {
    const nr = node.row + d.dr;
    const nc = node.col + d.dc;
    if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) {
      continue;
    }
    if (grid[nr][nc].type === CellType.OBSTACLE) {
      continue;
    }
    neighbors.push({ row: nr, col: nc });
  }

  return neighbors;
}

function nodeKey(node) {
  return `${node.row},${node.col}`;
}

function movementCost(row, col) {
  return grid[row][col].type === CellType.TRAP ? 1 + TRAP_PENALTY : 1;
}

function reconstructPath(cameFrom, start, goal) {
  const path = [];
  let currentKey = nodeKey(goal);
  const startKey = nodeKey(start);

  if (!cameFrom.has(currentKey) && currentKey !== startKey) {
    return path;
  }

  while (currentKey !== startKey) {
    const [row, col] = currentKey.split(",").map(Number);
    path.push({ row, col });
    const parent = cameFrom.get(currentKey);
    if (!parent) {
      break;
    }
    currentKey = nodeKey(parent);
  }

  path.push({ row: start.row, col: start.col });
  path.reverse();
  return path;
}

function runAStar(start, goal) {
  const open = [{ ...start, g: 0, f: heuristic(start, goal) }];
  const openSet = new Set([nodeKey(start)]);
  const cameFrom = new Map();
  const gScore = new Map([[nodeKey(start), 0]]);
  const exploredOrder = [];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const current = open.shift();
    const currentKey = nodeKey(current);
    openSet.delete(currentKey);

    exploredOrder.push({ row: current.row, col: current.col });

    if (current.row === goal.row && current.col === goal.col) {
      const path = reconstructPath(cameFrom, start, goal);
      return {
        found: true,
        path,
        exploredOrder,
        pathCost: gScore.get(currentKey) ?? 0
      };
    }

    for (const neighbor of getNeighbors(current)) {
      const nKey = nodeKey(neighbor);
      const tentativeG = (gScore.get(currentKey) ?? Infinity) + movementCost(neighbor.row, neighbor.col);

      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, { row: current.row, col: current.col });
        gScore.set(nKey, tentativeG);
        const fScore = tentativeG + heuristic(neighbor, goal);

        if (!openSet.has(nKey)) {
          open.push({ row: neighbor.row, col: neighbor.col, g: tentativeG, f: fScore });
          openSet.add(nKey);
        }
      }
    }
  }

  return { found: false, path: [], exploredOrder, pathCost: 0 };
}

function runBFS(start, goal) {
  const queue = [{ ...start }];
  const visited = new Set([nodeKey(start)]);
  const cameFrom = new Map();
  const exploredOrder = [];

  while (queue.length > 0) {
    const current = queue.shift();
    exploredOrder.push({ row: current.row, col: current.col });

    if (current.row === goal.row && current.col === goal.col) {
      const path = reconstructPath(cameFrom, start, goal);
      let pathCost = 0;
      for (let i = 1; i < path.length; i += 1) {
        pathCost += movementCost(path[i].row, path[i].col);
      }
      return {
        found: true,
        path,
        exploredOrder,
        pathCost
      };
    }

    for (const neighbor of getNeighbors(current)) {
      const nKey = nodeKey(neighbor);
      if (visited.has(nKey)) {
        continue;
      }
      visited.add(nKey);
      cameFrom.set(nKey, { row: current.row, col: current.col });
      queue.push({ row: neighbor.row, col: neighbor.col });
    }
  }

  return { found: false, path: [], exploredOrder, pathCost: 0 };
}

function runGreedyBestFirst(start, goal) {
  const open = [{ ...start, h: heuristic(start, goal) }];
  const visited = new Set([nodeKey(start)]);
  const cameFrom = new Map();
  const exploredOrder = [];

  while (open.length > 0) {
    open.sort((a, b) => a.h - b.h);
    const current = open.shift();
    exploredOrder.push({ row: current.row, col: current.col });

    if (current.row === goal.row && current.col === goal.col) {
      const path = reconstructPath(cameFrom, start, goal);
      let pathCost = 0;
      for (let i = 1; i < path.length; i += 1) {
        pathCost += movementCost(path[i].row, path[i].col);
      }
      return { found: true, path, exploredOrder, pathCost };
    }

    for (const neighbor of getNeighbors(current)) {
      const nKey = nodeKey(neighbor);
      if (visited.has(nKey)) {
        continue;
      }
      visited.add(nKey);
      cameFrom.set(nKey, { row: current.row, col: current.col });
      open.push({ row: neighbor.row, col: neighbor.col, h: heuristic(neighbor, goal) });
    }
  }

  return { found: false, path: [], exploredOrder, pathCost: 0 };
}

function algorithmRunner(name, start, goal) {
  if (name === "bfs") {
    return runBFS(start, goal);
  }
  if (name === "greedy") {
    return runGreedyBestFirst(start, goal);
  }
  return runAStar(start, goal);
}

function algorithmLabel(name) {
  if (name === "bfs") {
    return "BFS";
  }
  if (name === "greedy") {
    return "Greedy Best-First";
  }
  return "A* Search";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function arrowForStep(cur, next) {
  if (next.row < cur.row) return "^";
  if (next.row > cur.row) return "v";
  if (next.col < cur.col) return "<";
  if (next.col > cur.col) return ">";
  return "";
}

function setPathArrows(path) {
  for (let i = 0; i < path.length - 1; i += 1) {
    grid[path[i].row][path[i].col].arrow = arrowForStep(path[i], path[i + 1]);
  }
}

function setRacePathArrows(path, lane) {
  for (let i = 0; i < path.length - 1; i += 1) {
    const arrow = arrowForStep(path[i], path[i + 1]);
    if (lane === "a") {
      grid[path[i].row][path[i].col].raceArrowA = arrow;
    } else {
      grid[path[i].row][path[i].col].raceArrowB = arrow;
    }
  }
}

async function animateSearchAndPath(result) {
  const speed = Number(speedRange.value);

  for (const node of result.exploredOrder) {
    if (isSpecialCell(node.row, node.col)) {
      continue;
    }
    grid[node.row][node.col].explored = true;
    renderGrid();
    await sleep(Math.max(15, speed * 0.33));
  }

  setPathArrows(result.path);

  for (let i = 0; i < result.path.length; i += 1) {
    const node = result.path[i];
    agentPos = { row: node.row, col: node.col };

    if (!isSpecialCell(node.row, node.col)) {
      grid[node.row][node.col].inPath = true;
    }

    renderGrid();
    await sleep(speed);
  }
}

async function animateRace(dataA, dataB) {
  const speed = Number(speedRange.value);
  const exploreDelay = Math.max(14, speed * 0.25);

  const maxExplore = Math.max(dataA.result.exploredOrder.length, dataB.result.exploredOrder.length);
  for (let i = 0; i < maxExplore; i += 1) {
    const nodeA = dataA.result.exploredOrder[i];
    const nodeB = dataB.result.exploredOrder[i];

    if (nodeA && !isSpecialCell(nodeA.row, nodeA.col)) {
      grid[nodeA.row][nodeA.col].raceExploredA = true;
    }
    if (nodeB && !isSpecialCell(nodeB.row, nodeB.col)) {
      grid[nodeB.row][nodeB.col].raceExploredB = true;
    }

    renderGrid();
    await sleep(exploreDelay);
  }

  if (dataA.result.found) {
    setRacePathArrows(dataA.result.path, "a");
  }
  if (dataB.result.found) {
    setRacePathArrows(dataB.result.path, "b");
  }

  const maxPath = Math.max(dataA.result.path.length, dataB.result.path.length);
  for (let i = 0; i < maxPath; i += 1) {
    const nodeA = dataA.result.path[i];
    const nodeB = dataB.result.path[i];

    if (nodeA) {
      raceAgentPosA = { row: nodeA.row, col: nodeA.col };
      if (!isSpecialCell(nodeA.row, nodeA.col)) {
        grid[nodeA.row][nodeA.col].racePathA = true;
      }
    }

    if (nodeB) {
      raceAgentPosB = { row: nodeB.row, col: nodeB.col };
      if (!isSpecialCell(nodeB.row, nodeB.col)) {
        grid[nodeB.row][nodeB.col].racePathB = true;
      }
    }

    renderGrid();
    await sleep(speed);
  }
}

function getRaceWinner(dataA, dataB) {
  if (dataA.result.found && !dataB.result.found) {
    return `${algorithmLabel(dataA.algorithm)} wins`;
  }
  if (dataB.result.found && !dataA.result.found) {
    return `${algorithmLabel(dataB.algorithm)} wins`;
  }
  if (!dataA.result.found && !dataB.result.found) {
    return "No winner";
  }

  if (dataA.timeMs !== dataB.timeMs) {
    return dataA.timeMs < dataB.timeMs
      ? `${algorithmLabel(dataA.algorithm)} wins`
      : `${algorithmLabel(dataB.algorithm)} wins`;
  }

  if (dataA.steps !== dataB.steps) {
    return dataA.steps < dataB.steps
      ? `${algorithmLabel(dataA.algorithm)} wins`
      : `${algorithmLabel(dataB.algorithm)} wins`;
  }

  if (dataA.pathCost !== dataB.pathCost) {
    return dataA.pathCost < dataB.pathCost
      ? `${algorithmLabel(dataA.algorithm)} wins`
      : `${algorithmLabel(dataB.algorithm)} wins`;
  }

  return "Draw";
}

async function startRaceSimulation() {
  const algorithmA = raceAlgorithmA.value;
  const algorithmB = raceAlgorithmB.value;

  const startA = performance.now();
  const resultA = algorithmRunner(algorithmA, startPos, treasurePos);
  const timeA = Math.round(performance.now() - startA);

  const startB = performance.now();
  const resultB = algorithmRunner(algorithmB, startPos, treasurePos);
  const timeB = Math.round(performance.now() - startB);

  const dataA = {
    algorithm: algorithmA,
    result: resultA,
    steps: resultA.found ? Math.max(resultA.path.length - 1, 0) : 0,
    pathCost: resultA.pathCost,
    timeMs: timeA
  };

  const dataB = {
    algorithm: algorithmB,
    result: resultB,
    steps: resultB.found ? Math.max(resultB.path.length - 1, 0) : 0,
    pathCost: resultB.pathCost,
    timeMs: timeB
  };

  const winner = getRaceWinner(dataA, dataB);

  updateMetrics({
    algorithmName: `${algorithmLabel(algorithmA)} vs ${algorithmLabel(algorithmB)}`,
    steps: Math.min(dataA.steps || Infinity, dataB.steps || Infinity) === Infinity ? 0 : Math.min(dataA.steps || Infinity, dataB.steps || Infinity),
    pathCost: Math.min(dataA.pathCost || Infinity, dataB.pathCost || Infinity) === Infinity ? 0 : Math.min(dataA.pathCost || Infinity, dataB.pathCost || Infinity),
    timeMs: Math.min(timeA, timeB)
  });

  updateRaceMetrics(dataA, dataB, winner);

  if (!resultA.found && !resultB.found) {
    setStatus("Race complete: no path found by either algorithm.");
    return;
  }

  await animateRace(dataA, dataB);
  setStatus(`Race complete: ${winner}.`);
}

async function startSimulation() {
  if (isAnimating) {
    return;
  }

  manualModeEnabled = false;
  clearSearchPaint();
  agentPos = { ...startPos };
  raceAgentPosA = { ...startPos };
  raceAgentPosB = { ...startPos };
  renderGrid();

  if (modeSelect.value === "manual") {
    manualModeEnabled = true;
    resetMetrics();
    resetRaceMetrics();
    metricAlgorithm.textContent = "Manual Play";
    setStatus("Manual mode active. Use arrow keys or WASD to reach treasure.");
    return;
  }

  isAnimating = true;

  if (modeSelect.value === "race") {
    await startRaceSimulation();
    isAnimating = false;
    return;
  }

  const algorithm = algorithmSelect.value;
  const begin = performance.now();
  const result = algorithmRunner(algorithm, startPos, treasurePos);
  const elapsed = Math.round(performance.now() - begin);

  if (!result.found) {
    updateMetrics({
      algorithmName: algorithmLabel(algorithm),
      steps: 0,
      pathCost: 0,
      timeMs: elapsed
    });
    resetRaceMetrics();
    setStatus("No path found. Try removing obstacles or traps.");
    isAnimating = false;
    return;
  }

  await animateSearchAndPath(result);

  updateMetrics({
    algorithmName: algorithmLabel(algorithm),
    steps: Math.max(result.path.length - 1, 0),
    pathCost: result.pathCost,
    timeMs: elapsed
  });
  resetRaceMetrics();
  setStatus("Simulation complete. Agent reached treasure.");
  isAnimating = false;
}

function randomMap() {
  if (isAnimating) {
    return;
  }

  startPos = { row: 0, col: 0 };
  treasurePos = { row: GRID_ROWS - 1, col: GRID_COLS - 1 };
  createGrid();

  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      if (isSpecialCell(row, col)) {
        continue;
      }
      const roll = Math.random();
      if (roll < 0.18) {
        grid[row][col].type = CellType.OBSTACLE;
      } else if (roll < 0.27) {
        grid[row][col].type = CellType.TRAP;
      }
    }
  }

  clearSearchPaint();
  agentPos = { ...startPos };
  raceAgentPosA = { ...startPos };
  raceAgentPosB = { ...startPos };
  resetMetrics();
  resetRaceMetrics();
  setStatus("Random map generated.");
  renderGrid();
}

function resetGrid() {
  if (isAnimating) {
    return;
  }

  startPos = { row: 0, col: 0 };
  treasurePos = { row: GRID_ROWS - 1, col: GRID_COLS - 1 };
  manualModeEnabled = false;
  createGrid();
  resetMetrics();
  resetRaceMetrics();
  setStatus("Grid reset.");
}

function tryMoveAgent(dr, dc) {
  if (!manualModeEnabled || isAnimating) {
    return;
  }

  const nr = agentPos.row + dr;
  const nc = agentPos.col + dc;

  if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) {
    return;
  }

  if (grid[nr][nc].type === CellType.OBSTACLE) {
    setStatus("Blocked by obstacle.");
    return;
  }

  agentPos = { row: nr, col: nc };

  const steps = Number(metricSteps.textContent) + 1;
  const cost = Number(metricCost.textContent) + movementCost(nr, nc);
  metricSteps.textContent = String(steps);
  metricCost.textContent = String(cost);

  if (nr === treasurePos.row && nc === treasurePos.col) {
    manualModeEnabled = false;
    setStatus("You reached the treasure. Manual run complete.");
  } else if (grid[nr][nc].type === CellType.TRAP) {
    setStatus("Trap entered. Cost increased.");
  } else {
    setStatus("Moving...");
  }

  renderGrid();
}

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowup" || key === "w") {
    tryMoveAgent(-1, 0);
  } else if (key === "arrowdown" || key === "s") {
    tryMoveAgent(1, 0);
  } else if (key === "arrowleft" || key === "a") {
    tryMoveAgent(0, -1);
  } else if (key === "arrowright" || key === "d") {
    tryMoveAgent(0, 1);
  }
});

modeSelect.addEventListener("change", () => {
  manualModeEnabled = false;
  clearSearchPaint();
  agentPos = { ...startPos };
  raceAgentPosA = { ...startPos };
  raceAgentPosB = { ...startPos };
  updateModeChip();
  syncModeUI();
  renderGrid();

  if (modeSelect.value === "manual") {
    setStatus("Manual mode selected. Press Start to begin manual play.");
  } else if (modeSelect.value === "race") {
    setStatus("Race mode selected. Choose two algorithms and press Start.");
  } else {
    setStatus("AI mode selected. Press Start to run selected algorithm.");
  }
});

startBtn.addEventListener("click", startSimulation);
randomBtn.addEventListener("click", randomMap);
resetBtn.addEventListener("click", resetGrid);

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

function initializeGame() {
  updateModeChip();
  syncModeUI();
  resetMetrics();
  resetRaceMetrics();
  createGrid();
}

initializeGame();
