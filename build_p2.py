js = """const ROWS = 7, COLS = 5;
let grid = [], chain = [], dragging = false;
let score = 0, best = Number(localStorage.getItem('nmm_best') || 0);
let hammerCount = 2, swapCount = 2, activeBooster = null, swapFirst = null, gameOvers = 0;

const boardEl = document.getElementById('board');
const lineSvg = document.getElementById('lineSvg');
const scoreEl = document.getElementById('scoreVal');
const bestEl = document.getElementById('bestVal');
const pillEl = document.getElementById('previewPill');
const hammerBtn = document.getElementById('hammerBtn');
const swapBtn = document.getElementById('swapBtn');
const newBtn = document.getElementById('newBtn');

let audioCtx = null;
function playTone(freq, dur = 0.07) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.14, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}

const COLORS = {
  2:'#ff4757', 4:'#1e90ff', 8:'#2ed573', 16:'#ff7f50',
  32:'#a55eea', 64:'#ffa502', 128:'#00d2d3', 256:'#ff6b81',
  512:'#5352ed', 1024:'#eccc68', 2048:'#ff9ff3'
};

function tileColor(n) {
  if (COLORS[n]) return COLORS[n];
  return `hsl(${(Math.log2(n) * 37) % 360}, 78%, 54%)`;
}

function fmt(n) {
  if (n >= 1e15) return (n/1e15).toFixed(1).replace(/\\.0$/,'') + 'Qa';
  if (n >= 1e12) return (n/1e12).toFixed(1).replace(/\\.0$/,'') + 'T';
  if (n >= 1e9)  return (n/1e9).toFixed(1).replace(/\\.0$/,'') + 'B';
  if (n >= 1e6)  return (n/1e6).toFixed(1).replace(/\\.0$/,'') + 'M';
  if (n >= 1e4)  return (n/1e3).toFixed(1).replace(/\\.0$/,'') + 'K';
  return String(n);
}

function randVal() {
  const pool =;
  return pool[Math.floor(Math.random() * pool.length)];
}

function initGame() {
  grid = Array.from({length: ROWS}, () => Array.from({length: COLS}, randVal));
  score = 0; chain = []; dragging = false; activeBooster = null; swapFirst = null;
  hammerCount = 2; swapCount = 2;
  render();
}

function render() {
  boardEl.innerHTML = '';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const val = grid[r][c];
      const div = document.createElement('div');
      div.className = 'tile';
      div.dataset.r = r;
      div.dataset.c = c;
      div.textContent = fmt(val);
      div.style.background = tileColor(val);
      if (chain.some(p => p.r === r && p.c === c)) {
        div.style.transform = 'scale(1.08)';
        div.style.boxShadow = '0 0 16px #fff';
        div.style.border = '3px solid #fff';
      }
      if (swapFirst && swapFirst.r === r && swapFirst.c === c) {
        div.style.border = '3px dashed #ffd32a';
      }
      boardEl.appendChild(div);
    }
  }
  scoreEl.textContent = fmt(score);
  bestEl.textContent = fmt(best);
  document.getElementById('hammerCount').textContent = hammerCount;
  document.getElementById('swapCount').textContent = swapCount;
  hammerBtn.style.outline = activeBooster === 'hammer' ? '2px solid #ffd32a' : 'none';
  swapBtn.style.outline = activeBooster === 'swap' ? '2px solid #ffd32a' : 'none';
  drawLine();
}

function drawLine() {
  lineSvg.innerHTML = '';
  if (chain.length === 0) { pillEl.textContent = '2248'; return; }
  if (chain.length === 1) { pillEl.textContent = fmt(grid[chain[0].r][chain[0].c]); return; }

  const rect = boardEl.getBoundingClientRect();
  const pts = chain.map(p => {
    const el = boardEl.querySelector(`.tile[data-r="${p.r}"][data-c="${p.c}"]`);
    if (!el) return '';
    const er = el.getBoundingClientRect();
    return `${er.left - rect.left + er.width / 2},${er.top - rect.top + er.height / 2}`;
  }).filter(Boolean).join(' ');

  const poly = document.createElementNS('http://w3.org', 'polyline');
  poly.setAttribute('points', pts);
  poly.setAttribute('fill', 'none');
  poly.setAttribute('stroke', '#ffffff');
  poly.setAttribute('stroke-width', '10');
  poly.setAttribute('stroke-linecap', 'round');
  poly.setAttribute('stroke-linejoin', 'round');
  lineSvg.appendChild(poly);

  const sum = chain.reduce((a, p) => a + grid[p.r][p.c], 0);
  let res = 2;
  while (res < sum) res *= 2;
  pillEl.textContent = fmt(res);
}

function cellFromPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  const tile = el && el.closest('.tile');
  if (!tile) return null;
  return { r: Number(tile.dataset.r), c: Number(tile.dataset.c) };
}

function isAdjacent(a, b) {
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 && !(a.r === b.r && a.c === b.c);
}

function tryAdd(cell) {
  if (!cell) return;
  if (chain.length === 0) {
    chain.push(cell);
    playTone(300, 0.05);
    render();
    return;
  }
  const prev = chain[chain.length - 1];
  if (chain.length >= 2 && chain[chain.length - 2].r === cell.r && chain[chain.length - 2].c === cell.c) {
    chain.pop();
    playTone(260, 0.04);
    render();
    return;
  }
  if (chain.some(p => p.r === cell.r && p.c === cell.c)) return;
  if (!isAdjacent(prev, cell)) return;

  const prevVal = grid[prev.r][prev.c];
  const curVal = grid[cell.r][cell.c];
  if (curVal === prevVal || (chain.length >= 2 && curVal === prevVal * 2)) {
    chain.push(cell);
    playTone(320 + chain.length * 45, 0.06);
    render();
  }
}

function finishChain() {
  if (!dragging) return;
  dragging = false;
  if (chain.length >= 2) {
    const sum = chain.reduce((a, p) => a + grid[p.r][p.c], 0);
    let merged = 2;
    while (merged < sum) merged *= 2;
    const last = chain[chain.length - 1];
    for (let i = 0; i < chain.length - 1; i++) grid[chain[i].r][chain[i].c] = 0;
    grid[last.r][last.c] = merged;
    score += merged;
    if (score > best) { best = score; localStorage.setItem('nmm_best', best); }
    playTone(540, 0.14);
    collapseBoard();
  }
  chain = [];
  render();
  checkGameOver();
}

function collapseBoard() {
  for (let c = 0; c < COLS; c++) {
    let col = [];
    for (let r = ROWS - 1; r >= 0; r--) if (grid[r][c] !== 0) col.push(grid[r][c]);
    while (col.length < ROWS) col.push(randVal());
    for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) grid[r][c] = col[i];
  }
}

function checkGameOver() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[r][c] === grid[nr][nc]) return;
        }
      }
    }
  }
  gameOvers++;
  if (window.showInterstitialAd && gameOvers % 3 === 0) window.showInterstitialAd();
  setTimeout(() => { alert('No more moves! Score: ' + fmt(score)); initGame(); }, 200);
}

function handleTapBooster(cell) {
  if (!cell) return;
  if (activeBooster === 'hammer' && hammerCount > 0) {
    grid[cell.r][cell.c] = 0; hammerCount--; activeBooster = null;
    playTone(200, 0.15); collapseBoard(); render();
  } else if (activeBooster === 'swap' && swapCount > 0) {
    if (!swapFirst) { swapFirst = cell; render(); }
    else {
      const tmp = grid[swapFirst.r][swapFirst.c];
      grid[swapFirst.r][swapFirst.c] = grid[cell.r][cell.c];
      grid[cell.r][cell.c] = tmp;
      swapCount--; swapFirst = null; activeBooster = null;
      playTone(440, 0.12); render();
    }
  }
}

boardEl.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  const cell = cellFromPoint(t.clientX, t.clientY);
  if (activeBooster) { handleTapBooster(cell); return; }
  dragging = true; chain = []; tryAdd(cell);
}, { passive: false });

boardEl.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!dragging) return;
  const t = e.touches[0];
  tryAdd(cellFromPoint(t.clientX, t.clientY));
}, { passive: false });

window.addEventListener('touchend', finishChain);

boardEl.addEventListener('mousedown', e => {
  const cell = cellFromPoint(e.clientX, e.clientY);
  if (activeBooster) { handleTapBooster(cell); return; }
  dragging = true; chain = []; tryAdd(cell);
});
window.addEventListener('mousemove', e => { if (dragging) tryAdd(cellFromPoint(e.clientX, e.clientY)); });
window.addEventListener('mouseup', finishChain);

hammerBtn.onclick = () => { activeBooster = activeBooster === 'hammer' ? null : 'hammer'; swapFirst = null; render(); };
swapBtn.onclick = () => { activeBooster = activeBooster === 'swap' ? null : 'swap'; swapFirst = null; render(); };
newBtn.onclick = initGame;

initGame();
"""
open("www/game.js","w").write(js)
print("Part 2 OK")
