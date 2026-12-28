const ROWS = 7, COLS = 5;
const COLORS = ['#22c55e','#3b82f6','#ec4899','#f97316','#eab308','#a855f7','#ef4444','#06b6d4','#10b981','#6366f1','#f43f5e','#14b8a6'];
let grid = [], chain = [], dragging = false, score = 0, best = Number(localStorage.getItem('nmm_best') || 0);
let hammers = 2, swaps = 2, mode = 'play', swapFirst = null;

const boardEl = document.getElementById('board');
const svgEl = document.getElementById('lineSvg');
const scoreEl = document.getElementById('scoreVal');
const bestEl = document.getElementById('bestVal');
const previewEl = document.getElementById('previewPill');

function fmt(n) {
  if (n < 10000) return String(n);
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'];
  const t = Math.floor(Math.log10(n) / 3);
  if (t >= u.length) return n.toExponential(1);
  const s = n / Math.pow(10, t * 3);
  return (s >= 100 ? Math.round(s) : parseFloat(s.toFixed(1))) + u[t];
}

function tileColor(v) {
  const exp = Math.max(1, Math.round(Math.log2(v)));
  return COLORS[(exp - 1) % COLORS.length];
}

function getMaxTile() {
  let m = 8;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r] && grid[r][c] > m) m = grid[r][c];
  return m;
}

function spawnVal() {
  const maxE = Math.max(4, Math.round(Math.log2(getMaxTile())));
  const minE = Math.max(1, maxE - 5);
  const topE = Math.max(3, maxE - 2);
  return Math.pow(2, Math.floor(Math.random() * (topE - minE + 1)) + minE);
}

function calcResult(vals) {
  let sum = vals.reduce((a, b) => a + b, 0);
  let p = Math.pow(2, Math.floor(Math.log2(sum)));
  const last = vals[vals.length - 1];
  return p <= last ? last * 2 : p;
}

function initGame() {
  grid = Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => Math.pow(2, Math.floor(Math.random() * 4) + 1)));
  score = 0; hammers = 2; swaps = 2; chain = []; mode = 'play'; swapFirst = null;
  document.getElementById('gameOverModal').classList.add('hidden');
  updateUI(); render();
}

function updateUI() {
  scoreEl.textContent = fmt(score);
  if (score > best) { best = score; localStorage.setItem('nmm_best', best); }
  bestEl.textContent = fmt(best);
  document.getElementById('hammerCount').textContent = hammers;
  document.getElementById('swapCount').textContent = swaps;
  document.getElementById('hammerBtn').classList.toggle('active', mode === 'hammer');
  document.getElementById('swapBtn').classList.toggle('active', mode === 'swap');
  if (chain.length >= 2) {
    const res = calcResult(chain.map(p => grid[p.r][p.c]));
    previewEl.textContent = fmt(res);
    previewEl.style.background = tileColor(res);
  } else {
    previewEl.textContent = '2248';
    previewEl.style.background = 'linear-gradient(135deg, #2563eb, #7c3aed)';
  }
}

function render() {
  boardEl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = grid[r][c];
      const div = document.createElement('div');
      div.className = 'tile';
      if (chain.some(p => p.r === r && p.c === c)) div.classList.add('selected');
      if (swapFirst && swapFirst.r === r && swapFirst.c === c) div.classList.add('swap-pick');
      div.style.background = tileColor(v);
      div.textContent = fmt(v);
      div.dataset.r = r; div.dataset.c = c;
      boardEl.appendChild(div);
    }
  }
  drawLine();
}

function drawLine() {
  svgEl.innerHTML = '';
  if (chain.length < 2) return;
  const rect = boardEl.getBoundingClientRect();
  const pts = chain.map(p => {
    const el = boardEl.children[p.r * COLS + p.c];
    const er = el.getBoundingClientRect();
    return `${er.left - rect.left + er.width / 2},${er.top - rect.top + er.height / 2}`;
  }).join(' ');
  const poly = document.createElementNS('http://www.w3.org/2000/svg'', 'polyline');
  poly.setAttribute('points', pts);
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', tileColor(grid[chain[chain.length - 1].r][chain[chain.length - 1].c]));
  poly.setAttribute('stroke-width', '12');
  poly.setAttribute('stroke-linecap', 'round');
  poly.setAttribute('stroke-linejoin', 'round');
  svgEl.appendChild(poly);
}

function getCellFromEvent(e) {
  const t = e.touches ? e.touches[0] : e;
  const el = document.elementFromPoint(t.clientX, t.clientY);
  if (!el || !el.classList.contains('tile')) return null;
  return { r: Number(el.dataset.r), c: Number(el.dataset.c) };
}

function handleTapBooster(cell) {
  if (mode === 'hammer' && hammers > 0) {
    hammers--; mode = 'play';
    if (window.SFX) SFX.merge(2);
    for (let r = cell.r; r > 0; r--) grid[r][cell.c] = grid[r - 1][cell.c];
    grid[0][cell.c] = spawnVal();
    updateUI(); render(); checkOver();
  } else if (mode === 'swap' && swaps > 0) {
    if (!swapFirst) { swapFirst = cell; render(); }
    else if (swapFirst.r !== cell.r || swapFirst.c !== cell.c) {
      const tmp = grid[swapFirst.r][swapFirst.c];
      grid[swapFirst.r][swapFirst.c] = grid[cell.r][cell.c];
      grid[cell.r][cell.c] = tmp;
      swaps--; swapFirst = null; mode = 'play';
      if (window.SFX) SFX.place();
      updateUI(); render();
    }
  }
}

function onStart(e) {
  const cell = getCellFromEvent(e);
  if (!cell) return;
  if (mode !== 'play') { handleTapBooster(cell); return; }
  dragging = true; chain = [cell];
  if (window.SFX) SFX.place();
  updateUI(); render();
}

function onMove(e) {
  if (!dragging) return;
  const cell = getCellFromEvent(e);
  if (!cell) return;
  const last = chain[chain.length - 1];
  if (cell.r === last.r && cell.c === last.c) return;
  if (chain.length >= 2) {
    const prev = chain[chain.length - 2];
    if (cell.r === prev.r && cell.c === prev.c) {
      chain.pop(); updateUI(); render(); return;
    }
  }
  if (chain.some(p => p.r === cell.r && p.c === cell.c)) return;
  if (Math.abs(cell.r - last.r) > 1 || Math.abs(cell.c - last.c) > 1) return;
  const lastVal = grid[last.r][last.c], curVal = grid[cell.r][cell.c];
  if (curVal === lastVal || (chain.length >= 2 && curVal === lastVal * 2)) {
    chain.push(cell);
    if (window.SFX) SFX.place();
    updateUI(); render();
  }
}

function onEnd() {
  if (!dragging) return;
  dragging = false;
  if (chain.length >= 2) {
    const target = chain[chain.length - 1];
    const newVal = calcResult(chain.map(p => grid[p.r][p.c]));
    score += newVal;
    for (let i = 0; i < chain.length - 1; i++) grid[chain[i].r][chain[i].c] = 0;
    grid[target.r][target.c] = newVal;
    for (let c = 0; c < COLS; c++) {
      let colVals = [];
      for (let r = ROWS - 1; r >= 0; r--) if (grid[r][c] > 0) colVals.push(grid[r][c]);
      while (colVals.length < ROWS) colVals.push(spawnVal());
      for (let r = ROWS - 1, idx = 0; r >= 0; r--, idx++) grid[r][c] = colVals[idx];
    }
    if (window.SFX) SFX.merge(chain.length);
  }
  chain = []; updateUI(); render(); checkOver();
}

function checkOver() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = grid[r][c];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc] === v) return;
      }
    }
  }
  document.getElementById('finalScore').textContent = fmt(score);
  document.getElementById('gameOverModal').classList.remove('hidden');
  if (window.SFX) SFX.over();
  if (window.showGameOverAd) window.showGameOverAd();
}

boardEl.addEventListener('mousedown', onStart);
window.addEventListener('mousemove', onMove);
window.addEventListener('mouseup', onEnd);
boardEl.addEventListener('touchstart', onStart, { passive: true });
window.addEventListener('touchmove', onMove, { passive: true });
window.addEventListener('touchend', onEnd);

document.getElementById('hammerBtn').onclick = () => { if (hammers > 0) { mode = mode === 'hammer' ? 'play' : 'hammer'; swapFirst = null; updateUI(); render(); } };
document.getElementById('swapBtn').onclick = () => { if (swaps > 0) { mode = mode === 'swap' ? 'play' : 'swap'; swapFirst = null; updateUI(); render(); } };
document.getElementById('restartBtn').onclick = initGame;
document.getElementById('playAgainBtn').onclick = initGame;

initGame();
