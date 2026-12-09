import {
  applyDistrictVaccination,
  createSimulation,
  stepSeirSimulation,
  summarizeSim,
} from './seirModel.js';

const canvas = document.getElementById('net-canvas');
const ctx = canvas.getContext('2d');
const curveSvg = document.getElementById('curve-svg');

let sim = createSimulation('urban_flu');
let selectedId = 4;
let running = true;

function render() {
  const totals = summarizeSim(sim);
  document.getElementById('k-day').textContent = String(totals.day);
  document.getElementById('k-inf').textContent = String(totals.I);
  document.getElementById('k-rt').textContent = String(totals.rt);
  document.getElementById('k-res').textContent = `${Math.round(sim.budget)} · ${Math.round(sim.trust)}%`;

  const sel = sim.districts.find((d) => d.id === selectedId);
  if (sel) {
    document.getElementById('sel-info').textContent = `${sel.name} — S:${Math.round(sel.S)} E:${Math.round(sel.E)} I:${Math.round(sel.I)} R:${Math.round(sel.R)} ${sel.lockedDown ? '[LOCKED]' : ''}`;
  }

  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Mobility edges
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  for (const d of sim.districts) {
    for (const nId of d.neighbors) {
      if (nId < d.id) continue;
      const nb = sim.districts[nId];
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(nb.x, nb.y);
      ctx.stroke();
    }
  }

  // District nodes
  for (const d of sim.districts) {
    const infRatio = d.I / d.pop;
    const radius = 16 + Math.sqrt(d.pop) * 0.08;
    ctx.fillStyle = infRatio > 0.12 ? '#f43f5e' : infRatio > 0.02 ? '#f97316' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (d.lockedDown) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (d.id === selectedId) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.name, d.x, d.y - radius - 8);
  }

  // SEIR SVG Curve
  const hist = sim.history.slice(-60);
  if (hist.length >= 2) {
    const maxPop = sim.districts.reduce((a, b) => a + b.pop, 0);
    const sx = (i) => 12 + (i / (hist.length - 1)) * 336;
    const sy = (v) => 168 - (v / maxPop) * 150;
    const mkPath = (key, color) => {
      const dStr = hist.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(i).toFixed(1)} ${sy(pt[key]).toFixed(1)}`).join(' ');
      return `<path d="${dStr}" fill="none" stroke="${color}" stroke-width="2.2"/>`;
    };
    curveSvg.innerHTML = mkPath('S', '#38bdf8') + mkPath('I', '#f43f5e') + mkPath('R', '#22c55e');
  }
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
  for (const d of sim.districts) {
    if (Math.hypot(mx - d.x, my - d.y) < 32) {
      selectedId = d.id;
      render();
      break;
    }
  }
});

document.getElementById('vax-btn').addEventListener('click', () => {
  applyDistrictVaccination(sim, selectedId);
  render();
});

document.getElementById('lock-btn').addEventListener('click', () => {
  const d = sim.districts.find((x) => x.id === selectedId);
  if (d) d.lockedDown = !d.lockedDown;
  render();
});

document.getElementById('pol-masks').addEventListener('change', (e) => {
  sim.policies.masks = e.target.checked;
});

document.getElementById('pol-trace').addEventListener('change', (e) => {
  sim.policies.tracing = e.target.checked;
});

document.getElementById('play-btn').addEventListener('click', (e) => {
  running = !running;
  e.target.textContent = running ? 'Pause' : 'Resume';
});

document.getElementById('reset-btn').addEventListener('click', () => {
  sim = createSimulation(document.getElementById('scenario-select').value);
  render();
});

document.getElementById('scenario-select').addEventListener('change', (e) => {
  sim = createSimulation(e.target.value);
  render();
});

setInterval(() => {
  if (running && sim.day < 180) {
    stepSeirSimulation(sim, 1);
    render();
  }
}, 420);

render();
