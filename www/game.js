
function formatTileNum(num) {
  if (num < 10000) return String(num);
  const units = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp"];
  const tier = Math.floor(Math.log10(num) / 3);
  if (tier >= units.length) return num.toExponential(1);
  const scale = Math.pow(10, tier * 3);
  const scaled = num / scale;
  return (scaled >= 100 ? Math.round(scaled) : parseFloat(scaled.toFixed(1))) + units[tier];
}

function getMaxBoardTile() {
  let maxVal = 4;
  if (typeof grid !== "undefined" && Array.isArray(grid)) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] > maxVal) maxVal = grid[r][c];
      }
    }
  }
  return maxVal;
}

const GRID_SIZE = 5;
const SPAWN_POOL = new Array(2, 2, 2, 4, 4, 8, 16);
const SAVE_KEY = 'nmm_save_v1';
const BEST_KEY = 'nmm_best_v1';

let grid = new Array();
let currentTileValue = 2;
let nextTileValue = 4;
let score = 0;
let bestScore = 0;
let comboCount = 0;
let isBusy = false;

const menuScreenEl = document.getElementById('menu-screen');
const gameScreenEl = document.getElementById('game-screen');
const gameoverModalEl = document.getElementById('gameover-modal');

const menuBestValEl = document.getElementById('menu-best-val');
const btnResume = document.getElementById('btn-resume');
const btnPlay = document.getElementById('btn-play');
const btnMenu = document.getElementById('btn-menu');
const btnRestart = document.getElementById('btn-restart');
const btnPlayAgain = document.getElementById('btn-play-again');
const btnGameoverMenu = document.getElementById('btn-gameover-menu');

const boardEl = document.getElementById('game-board');
const currentTileEl = document.getElementById('current-tile');
const nextTileEl = document.getElementById('next-tile');
const scoreValEl = document.getElementById('score-val');
const bestValEl = document.getElementById('best-val');
const comboBannerEl = document.getElementById('combo-banner');
const finalScoreValEl = document.getElementById('final-score-val');
const finalBestValEl = document.getElementById('final-best-val');

function getCellVal(r, c) {
  return grid.slice(r, r + 1).pop().slice(c, c + 1).pop();
}

function setCellVal(r, c, val) {
  grid.slice(r, r + 1).pop().splice(c, 1, val);
}

function getRandomTile() {
  const maxTile = getMaxBoardTile();
  const maxExp = Math.max(3, Math.floor(Math.log2(maxTile)));
  const minExp = Math.max(1, maxExp - 5);
  const highExp = Math.max(2, maxExp - 2);
  const exp = Math.floor(Math.random() * (highExp - minExp + 1)) + minExp;
  return Math.pow(2, exp);
}

function getTileColorClass(val) {
  if (val <= 2048) return "tile-" + val;
  const palette = new Array(16, 32, 64, 128, 256, 512, 1024, 2048);
  const exp = Math.floor(Math.log2(val));
  return "tile-" + palette[exp % palette.length];
}

function updateScoreUI() {
  scoreValEl.textContent = score;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_KEY, String(bestScore));
  }
  bestValEl.textContent = bestScore;
  menuBestValEl.textContent = bestScore;
}

function showCombo(combo) {
  if (combo >= 2) {
    comboBannerEl.textContent = combo + 'x COMBO!';
    comboBannerEl.classList.remove('hidden');
  } else {
    comboBannerEl.classList.add('hidden');
  }
}

function saveGameState() {
  const state = {
    grid: grid,
    currentTileValue: currentTileValue,
    nextTileValue: nextTileValue,
    score: score
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function hasSavedGame() {
  const rawSave = localStorage.getItem(SAVE_KEY);
  if (!rawSave) return false;
  try {
    const parsed = JSON.parse(rawSave);
    return Boolean(parsed && parsed.grid && parsed.grid.length === GRID_SIZE);
  } catch (e) {
    return false;
  }
}

function loadGameState() {
  const savedBest = localStorage.getItem(BEST_KEY);
  if (savedBest) {
    bestScore = parseInt(savedBest, 10) || 0;
  }

  const rawSave = localStorage.getItem(SAVE_KEY);
  if (rawSave) {
    try {
      const parsed = JSON.parse(rawSave);
      if (parsed && parsed.grid && parsed.grid.length === GRID_SIZE) {
        grid = parsed.grid;
        currentTileValue = parsed.currentTileValue || getRandomTile();
        nextTileValue = parsed.nextTileValue || getRandomTile();
        score = parsed.score || 0;
        return true;
      }
    } catch (e) {
      localStorage.removeItem(SAVE_KEY);
    }
  }
  return false;
}

function updatePreviewDeck() {
  currentTileEl.textContent = formatTileNum(currentTileValue);
  currentTileEl.className = 'tile ' + getTileColorClass(currentTileValue) + ' tile-pop';

  nextTileEl.textContent = formatTileNum(nextTileValue);
  nextTileEl.className = 'tile ' + getTileColorClass(nextTileValue) + ' small';
}

function renderBoard(animRow, animCol, animType) {
  boardEl.innerHTML = '';

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement('div');
      cell.className = 'cell';

      const val = getCellVal(row, col);
      if (val > 0) {
        const tile = document.createElement('div');
        let animClass = '';
        if (row === animRow && col === animCol && animType) {
          animClass = ' ' + animType;
        }
        tile.className = 'tile ' + getTileColorClass(val) + animClass;
        tile.textContent = formatTileNum(val);
        cell.appendChild(tile);
      } else {
        cell.onclick = function() {
          handleCellClick(row, col);
        };
      }

      boardEl.appendChild(cell);
    }
  }
}

function findConnectedGroup(startRow, startCol) {
  const targetVal = getCellVal(startRow, startCol);
  if (targetVal === 0) return new Array();

  const visited = new Set();
  const group = new Array();
  const queue = new Array({ r: startRow, c: startCol });
  visited.add(startRow + ',' + startCol);

  const dirs = new Array(
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 }
  );

  while (queue.length > 0) {
    const curr = queue.shift();
    group.push(curr);

    for (let i = 0; i < dirs.length; i++) {
      const d = dirs.slice(i, i + 1).pop();
      const nr = curr.r + d.dr;
      const nc = curr.c + d.dc;
      const key = nr + ',' + nc;

      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && !visited.has(key)) {
        if (getCellVal(nr, nc) === targetVal) {
          visited.add(key);
          queue.push({ r: nr, c: nc });
        }
      }
    }
  }

  return group;
}

function isBoardFull() {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (getCellVal(r, c) === 0) {
        return false;
      }
    }
  }
  return true;
}

function triggerGameOver() {
  localStorage.removeItem(SAVE_KEY);
  finalScoreValEl.textContent = score;
  finalBestValEl.textContent = bestScore;
  gameoverModalEl.classList.remove('hidden');
}

function processMerges(row, col) {
  const group = findConnectedGroup(row, col);

  if (group.length >= 2) {
    comboCount += 1;
    const currentVal = getCellVal(row, col);
    const newVal = currentVal * 2;
    const earnedPoints = newVal * comboCount;

    score += earnedPoints;
    updateScoreUI();
    showCombo(comboCount);

    for (let i = 0; i < group.length; i++) {
      const cellPos = group.slice(i, i + 1).pop();
      setCellVal(cellPos.r, cellPos.c, 0);
    }

    setCellVal(row, col, newVal);
    if(window.SFX) SFX.merge(comboCount || 1); renderBoard(row, col, 'tile-merge');

    setTimeout(function() {
      processMerges(row, col);
    }, 240);
  } else {
    isBusy = false;
    setTimeout(function() {
      showCombo(0);
    }, 650);

    if (isBoardFull()) {
      { if(window.SFX) SFX.over(); { if(window.showGameOverAd) window.showGameOverAd(); triggerGameOver(); } }
    } else {
      saveGameState();
    }
  }
}

function handleCellClick(row, col) {
  if (isBusy || getCellVal(row, col) !== 0) return;

  isBusy = true;
  comboCount = 0;
  setCellVal(row, col, currentTileValue);
  currentTileValue = nextTileValue;
  nextTileValue = getRandomTile();

  if(window.SFX) SFX.place(); renderBoard(row, col, 'tile-pop');
  updatePreviewDeck();

  setTimeout(function() {
    processMerges(row, col);
  }, 150);
}

function startNewGame() {
  localStorage.removeItem(SAVE_KEY);
  grid = new Array();
  for (let r = 0; r < GRID_SIZE; r++) {
    grid.push(new Array(0, 0, 0, 0, 0));
  }
  currentTileValue = getRandomTile();
  nextTileValue = getRandomTile();
  score = 0;
  comboCount = 0;
  isBusy = false;

  gameoverModalEl.classList.add('hidden');
  showCombo(0);
  updateScoreUI();
  renderBoard(-1, -1, '');
  updatePreviewDeck();
  saveGameState();

  menuScreenEl.classList.add('hidden');
  gameScreenEl.classList.remove('hidden');
}

function resumeSavedGame() {
  loadGameState();
  gameoverModalEl.classList.add('hidden');
  showCombo(0);
  updateScoreUI();
  renderBoard(-1, -1, '');
  updatePreviewDeck();

  menuScreenEl.classList.add('hidden');
  gameScreenEl.classList.remove('hidden');
}

function showMainMenu() {
  const savedBest = localStorage.getItem(BEST_KEY);
  bestScore = savedBest ? (parseInt(savedBest, 10) || 0) : 0;
  menuBestValEl.textContent = bestScore;

  if (hasSavedGame()) {
    btnResume.classList.remove('hidden');
    btnPlay.className = 'btn btn-secondary';
    btnPlay.textContent = 'NEW GAME';
  } else {
    btnResume.classList.add('hidden');
    btnPlay.className = 'btn btn-primary';
    btnPlay.textContent = 'PLAY GAME';
  }

  gameoverModalEl.classList.add('hidden');
  gameScreenEl.classList.add('hidden');
  menuScreenEl.classList.remove('hidden');
}

btnResume.onclick = resumeSavedGame;
btnPlay.onclick = startNewGame;
btnMenu.onclick = showMainMenu;
btnRestart.onclick = startNewGame;
btnPlayAgain.onclick = startNewGame;
btnGameoverMenu.onclick = showMainMenu;

showMainMenu();
