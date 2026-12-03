// Original console-style loading screen: full-bleed illustrated panels drawn on canvas, cross-fading.
const TIPS = [
  'Press J any time to grab a street job and earn quick cash.',
  'Sunset Motors sells everything on four wheels — even a tank.',
  'Neon Body Works will respray your ride and shake off the cops.',
  'Hold F to shoot with auto lock-on, or hold Q to aim down sights.',
  'Arrow keys swing the camera around.',
  'Burger Shack on Sunset Strip patches you up for $25.',
  'Tab opens the weapon wheel. C and X cycle weapons.',
  'Save at the Ocean View Apartment by the beach.',
  'Press T for the sandbox menu: spawn cars, weapons, change the time.',
];
function rnd(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function sky(g, w, h, top, mid, bot) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function sun(g, x, y, r) {
  const gr = g.createLinearGradient(0, y - r, 0, y + r); gr.addColorStop(0, '#fff3a8'); gr.addColorStop(0.5, '#ff9a4b'); gr.addColorStop(1, '#ff2d8f');
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.fillStyle = 'rgba(40,10,60,.55)'; for (let i = 0; i < 7; i++) { const yy = y + r * 0.1 + i * r * 0.13; g.fillRect(x - r, yy, r * 2, 2 + i * 1.6); }
  g.restore();
}
function palm(g, x, y, s, col) {
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.06; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * 0.25, y - s * 0.6, x + s * 0.12, y - s); g.stroke();
  const tx = x + s * 0.12, ty = y - s;
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI + i * Math.PI / 7 + (i % 2) * 0.1, L = s * (0.45 + (i % 3) * 0.08);
    g.beginPath(); g.moveTo(tx, ty);
    g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.4 - s * 0.1, tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.5 + s * 0.18);
    g.lineWidth = s * 0.05; g.stroke();
  }
}
function skyline(g, w, base, h, col, seed, neon) {
  const r = rnd(seed); let x = -20;
  while (x < w + 20) {
    const bw = 30 + r() * 80, bh = h * (0.3 + r() * 0.7);
    g.fillStyle = col; g.fillRect(x, base - bh, bw, bh);
    if (r() < 0.3) { g.fillRect(x + bw * 0.4, base - bh - 30, 3, 30); }
    if (neon) {
      for (let yy = base - bh + 10; yy < base - 8; yy += 12) for (let xx = x + 5; xx < x + bw - 6; xx += 10) if (r() < 0.35) { g.fillStyle = r() < 0.5 ? 'rgba(255,220,150,.75)' : 'rgba(120,230,255,.6)'; g.fillRect(xx, yy, 4, 5); }
      if (r() < 0.35) { g.save(); g.shadowBlur = 16; g.shadowColor = g.strokeStyle = r() < 0.5 ? '#ff2d8f' : '#2ef2ff'; g.lineWidth = 3; g.strokeRect(x + 4, base - bh + 6, bw - 8, 10); g.restore(); }
    }
    x += bw + 2 + r() * 6;
  }
}
function car(g, x, y, s, body, glow) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.shadowBlur = 30; g.shadowColor = glow;
  g.fillStyle = body;
  g.beginPath(); g.moveTo(-200, 0); g.lineTo(-195, -38); g.quadraticCurveTo(-150, -50, -90, -52); g.quadraticCurveTo(-40, -95, 30, -92);
  g.quadraticCurveTo(90, -88, 130, -55); g.quadraticCurveTo(190, -48, 205, -25); g.lineTo(205, 0); g.closePath(); g.fill();
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(160,230,255,.35)'; g.beginPath(); g.moveTo(-70, -54); g.quadraticCurveTo(-30, -85, 25, -84); g.lineTo(95, -56); g.closePath(); g.fill();
  g.strokeStyle = glow; g.lineWidth = 3; g.beginPath(); g.moveTo(-190, -18); g.lineTo(200, -18); g.stroke();
  g.fillStyle = '#05030a'; for (const wx of [-125, 125]) { g.beginPath(); g.arc(wx, 0, 30, 0, 7); g.fill(); g.strokeStyle = '#ccc'; g.lineWidth = 4; g.beginPath(); g.arc(wx, 0, 17, 0, 7); g.stroke(); }
  g.fillStyle = '#ff2d4f'; g.fillRect(-200, -34, 8, 10);
  g.fillStyle = '#fff6c0'; g.shadowBlur = 25; g.shadowColor = '#fff'; g.fillRect(196, -34, 9, 8);
  g.restore();
}
function grid(g, w, h, y0, col) {
  g.save(); g.strokeStyle = col; g.lineWidth = 2; g.shadowBlur = 10; g.shadowColor = col;
  for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(w / 2 + i * 30, y0); g.lineTo(w / 2 + i * w * 0.18, h); g.stroke(); }
  for (let k = 0; k < 12; k++) { const y = y0 + Math.pow(k / 12, 2) * (h - y0); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
}
function grain(g, w, h) { const r = rnd(7); g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < w * h / 500; i++) g.fillRect(r() * w, r() * h, 1.5, 1.5); }

const PANELS = [
  // 1: sunset ocean + palms + car on the coast road
  (g, w, h) => {
    sky(g, w, h, '#1d1050', '#d94a8c', '#ff9a6b'); sun(g, w * 0.62, h * 0.5, h * 0.22);
    g.fillStyle = '#2a1650'; g.fillRect(0, h * 0.62, w, h * 0.38);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,${150 + i * 3},120,${0.5 - i * 0.017})`; g.fillRect(w * 0.62 - (60 - i * 1.5) * 2, h * 0.63 + i * 7, (60 - i * 1.5) * 4, 2); }
    skyline(g, w, h * 0.62, h * 0.18, '#3a1d63', 3, false);
    g.fillStyle = '#120720'; g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = '#ff2d8f'; g.fillRect(0, h * 0.8, w, 3);
    car(g, w * 0.36, h * 0.86, Math.min(w, h * 1.6) / 1100, '#120720', '#ff2d8f');
    palm(g, w * 0.08, h, h * 0.75, '#0a0414'); palm(g, w * 0.9, h, h * 0.85, '#0a0414'); palm(g, w * 0.78, h, h * 0.55, '#0a0414');
  },
  // 2: neon downtown at night
  (g, w, h) => {
    sky(g, w, h, '#05030f', '#1a0b3a', '#3d1258');
    const r = rnd(11); g.fillStyle = '#fff'; for (let i = 0; i < 120; i++) g.fillRect(r() * w, r() * h * 0.5, 1.4, 1.4);
    skyline(g, w, h * 0.78, h * 0.55, '#1c0f33', 21, true);
    skyline(g, w, h * 0.92, h * 0.4, '#0d0619', 5, true);
    g.fillStyle = '#05020a'; g.fillRect(0, h * 0.92, w, h);
    g.save(); g.font = `400 ${h * 0.07}px Monoton, Impact`; g.textAlign = 'center'; g.shadowBlur = 25;
    g.shadowColor = g.fillStyle = '#ff2d8f'; g.fillText('HOTEL', w * 0.2, h * 0.38);
    g.shadowColor = g.fillStyle = '#2ef2ff'; g.fillText('CLUB', w * 0.82, h * 0.3); g.restore();
    palm(g, w * 0.5, h, h * 0.5, '#000');
  },
  // 3: synthwave grid and the tank silhouette
  (g, w, h) => {
    sky(g, w, h, '#10062b', '#5b1d7a', '#ff6a5b'); sun(g, w * 0.5, h * 0.55, h * 0.26);
    g.fillStyle = '#12052a'; g.fillRect(0, h * 0.58, w, h); grid(g, w, h, h * 0.58, '#ff2d8f');
    g.save(); g.translate(w * 0.5, h * 0.82); const s = h / 700; g.scale(s, s); g.fillStyle = '#05020c'; g.shadowBlur = 30; g.shadowColor = '#2ef2ff';
    g.beginPath(); g.moveTo(-230, 0); g.lineTo(-250, -40); g.lineTo(250, -40); g.lineTo(230, 0); g.closePath(); g.fill();
    g.fillRect(-190, -95, 380, 58); g.beginPath(); g.moveTo(-90, -95); g.lineTo(-70, -150); g.lineTo(90, -150); g.lineTo(110, -95); g.fill(); g.fillRect(100, -135, 260, 16);
    g.restore();
    palm(g, w * 0.06, h, h * 0.65, '#05020c'); palm(g, w * 0.95, h, h * 0.7, '#05020c');
  },
  // 4: beach daytime boardwalk
  (g, w, h) => {
    sky(g, w, h, '#2b8fd6', '#7cc8f0', '#ffe2b0');
    g.fillStyle = '#1aa3b8'; g.fillRect(0, h * 0.55, w, h * 0.15);
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, h * 0.57 + (i % 5) * 12, 40, 2);
    g.fillStyle = '#f2d59a'; g.fillRect(0, h * 0.7, w, h * 0.3);
    const cols = ['#ff4fa3', '#2ef2ff', '#ffd23f', '#7dffb0'];
    for (let i = 0; i < 5; i++) { const x = w * (0.15 + i * 0.18), y = h * 0.8; g.fillStyle = '#ddd'; g.fillRect(x - 2, y - h * 0.15, 4, h * 0.15); g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(x - h * 0.09, y - h * 0.13); g.quadraticCurveTo(x, y - h * 0.22, x + h * 0.09, y - h * 0.13); g.fill(); }
    g.fillStyle = '#c9895a'; g.fillRect(0, h * 0.9, w, h * 0.1);
    palm(g, w * 0.92, h, h * 0.9, '#1d3a2a'); palm(g, w * 0.04, h, h * 0.7, '#1d3a2a');
  },
];

let timer = 0, tipT = 0;
export function startLoadScreen() {
  const A = document.getElementById('lsA'), B = document.getElementById('lsB'), tip = document.getElementById('lsTip');
  if (!A) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const paint = (cv, i) => { const w = cv.width = innerWidth * dpr, h = cv.height = innerHeight * dpr; const g = cv.getContext('2d'); PANELS[i % PANELS.length](g, w, h); grain(g, w, h); };
  let idx = Math.floor(Math.random() * PANELS.length), front = A, back = B;
  paint(front, idx); front.style.opacity = 1; back.style.opacity = 0;
  let ti = Math.floor(Math.random() * TIPS.length); tip.textContent = TIPS[ti];
  // slow ken-burns drift
  let z = 0; const drift = () => { z += 0.0004; front.style.transform = `scale(${1.04 + Math.sin(z * 6) * 0.03}) translateX(${Math.sin(z * 4) * 1.2}%)`; if (timer) requestAnimationFrame(drift); };
  timer = setInterval(() => {
    idx++; paint(back, idx); back.style.opacity = 1; front.style.opacity = 0; [front, back] = [back, front];
    ti = (ti + 1) % TIPS.length; tip.style.opacity = 0; setTimeout(() => { tip.textContent = TIPS[ti]; tip.style.opacity = 1; }, 500);
  }, 4200);
  requestAnimationFrame(drift);
}
export function stopLoadScreen() { clearInterval(timer); timer = 0; }
// keep the screen up for at least this long so the art is seen
export const MIN_LOAD_MS = 3500;
