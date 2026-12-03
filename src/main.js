import { THREE, G, $, scene, camera, renderer, render, updateSky, setQuality, setDynScale, resize, checkResize, IS_TOUCH, IS_TOUCH_DEVICE, QUALITY, rand, rint, pick, clamp, hypot, grade } from './core.js';
// tiny event bus used by every module
const _ev = {}; G.events = { on(n, f) { (_ev[n] = _ev[n] || []).push(f); }, off(n, f) { _ev[n] = (_ev[n] || []).filter(x => x !== f); }, emit(n, d) { for (const f of _ev[n] || []) f(d); } };

import { W, buildWorld, updateWorld, groundY } from './world.js';
import { loadAssets } from './assets.js';
import { initFx, initTracers, updateFx, initGunFx } from './fx.js';
import { tickHumans } from './human.js';
import { cars, Car, SPECS, carCollisions, manageTraffic, spawnParked, buildTrain, updateTrain } from './vehicles.js';
import { peds, managePeds, scareAround } from './actors.js';
import { castShot, WEAPONS, ORDER, updateProjectiles, updatePickups, handleExplosion, spawnPickup } from './weapons.js';
import { Player } from './player.js';
import { POL, crime, setWanted, updatePolice, arrestTick, clearPolice, damageHeli } from './police.js';
import { I, initInput, readKeys, endFrame, took } from './input.js';
import { HUD, buildMapCanvas, initHUD, updateHUD, toast, help, banner, bigText, radioText, drawFullMap, prompt, noteFired, mapToWorld, showKbHelp, hitMarker } from './hud.js';
import { FR, quickJob, updateFreeRoam, failJob, setWaypoint, carValue, noteSold, save, load, applySave, addServiceBlips } from './freeroam.js';
import { initAudio, sfx, cycleRadio, setEngine, setRadio } from './audio.js';
import { toggleSandbox, toggleWheel, ui } from './ui.js';
import { startLoadScreen, stopLoadScreen, MIN_LOAD_MS } from './loadscreen.js';
import { menuNav } from './menunav.js';
import { updateTutorial, tip } from './tutorial.js';

const canvas = $('c');
let player;

// ---------------- boot ----------------
async function boot() {
  const bar = $('loadbar'), msg = $('loadmsg'), t0 = performance.now(); startLoadScreen();
  const step = (t, p) => new Promise(r => { msg.textContent = t; bar.style.width = (p * 100) + '%'; setTimeout(r, 30); });
  let q = 'medium'; try { q = localStorage.getItem('nc_quality') || (IS_TOUCH_DEVICE ? 'low' : 'high'); } catch (e) { }
  setQuality(q);
  await step('Loading vehicles & weapons', 0.05);
  await loadAssets(p => { bar.style.width = (5 + p * 30) + '%'; });
  await step('Building Neon Coast', 0.4);
  buildWorld(); G.T = W.T;
  await step('Planting palms', 0.7);
  initFx(); initTracers(); initGunFx(); buildMapCanvas(); initHUD(); buildTrain();
  await step('Turning on the neon', 0.85);
  const sp = W.pois.strip;
  player = new Player(sp.x, sp.z);
  for (let i = 0; i < 40; i++) spawnParked();
  initInput(canvas);
  updateSky(player.pos()); resize();
  // warm up: compile every shader and draw the spawn area from all sides behind the loading screen,
  // so the first seconds of play don't stutter (big win on iPad Safari)
  await step('Warming up', 0.9);
  try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); } catch (e) { }
  { const p = player.pos(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; camera.position.set(p.x + Math.sin(a) * 8, 4, p.z + Math.cos(a) * 8); camera.lookAt(p.x, 2, p.z); updateWorld(0); render(); await new Promise(r => setTimeout(r, 16)); } }
  await step('', 1);
  const wait = MIN_LOAD_MS - (performance.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  stopLoadScreen(); $('loading').style.display = 'none'; $('title').classList.add('show');
  const saved = load();
  $('btnContinue').style.display = saved ? 'block' : 'none';
  $('btnContinue').onclick = () => startGame(saved);
  $('btnNew').onclick = () => startGame(null);
  // settings in title and pause menus
  for (const b of document.querySelectorAll('[data-q]')) b.onclick = () => { setQuality(b.dataset.q); markQ(); };
  markQ();
  const mkTitleNav = () => menuNav([saved ? $('btnContinue') : null, $('btnNew'), $('btnTCtl')].filter(Boolean), { left: () => cycleQ(-1), right: () => cycleQ(1), start: saved ? 0 : 0 });
  titleNav = mkTitleNav();
  $('btnTCtl').onclick = () => { if (titleNav) titleNav.stop(); openControls({ resume: () => { titleNav = mkTitleNav(); } }); };
  requestAnimationFrame(frame);
}
let titleNav = null;
function cycleQ(d) { const L = ['low', 'medium', 'high']; const i = clamp(L.indexOf(G.qualityName) + d, 0, 2); setQuality(L[i]); markQ(); }
function markQ() { for (const b of document.querySelectorAll('[data-q]')) b.classList.toggle('sel', b.dataset.q === G.qualityName); }
function startGame(saved) {
  if (titleNav) { titleNav.stop(); titleNav = null; }
  initAudio(); $('title').classList.remove('show'); document.body.classList.add('ingame'); G.started = true; G.paused = false;
  addServiceBlips();
  if (saved) { applySave(saved); player.respawn(W.pois.safehouse.door); toast('Welcome back to Neon Coast', 3); }
  else {
    try { localStorage.removeItem('nc_free'); } catch (e) { }
    // generous start kit: cash, three guns, armor and a sports car at the curb
    player.money = 20000; player.armor = 100;
    player.give('pistol', 120); player.give('smg', 300); player.give('rifle', 240); player.give('grenade', 5); player.select('rifle');
    const at = { x: 12, z: 77.5 }; player.respawn(at); player.h = -1.03; player.cam.yaw = 2.11; player.cam.pitch = 0.1;
    const gt = new Car('coupe', 9, 79, Math.PI); gt.mat.userData.u.uPaint.value.set(0xff2d8f); gt.mat.userData.u.uPaint2.value.set(0xff2d8f);
    HUD.blips.push({ x: 9, z: 79, color: '#ff4fa3', icon: '▲', label: 'Your Vortex GT' });
    banner('NEON COAST', 'Sunset Strip & Neon Blvd · $20,000 to spend', '#ff4fa3', 5);
  }
  spawnDealerCars();
}
// ---------------- crime & event wiring ----------------
const witnesses = (x, z, r) => peds.some(p => !p.dead && p.kind === 'ped' && hypot(p.x - x, p.z - z) < r);
const copNear = (x, z, r) => peds.some(p => p.copUnit && !p.dead && hypot(p.x - x, p.z - z) < r) || cars.some(c => c.type === 'police' && c.driver && hypot(c.x - x, c.z - z) < r);
let lastShotCrime = -99;
G.events.on('gunfire', e => {
  scareAround(e.x, e.z, 45);
  if (e.src !== player) return;
  noteFired();
  if (copNear(e.x, e.z, 60)) crime(3);
  else if (G.time - lastShotCrime > 8 && witnesses(e.x, e.z, 35)) { lastShotCrime = G.time; crime(1); }
});
G.events.on('loud', e => scareAround(e.x, e.z, 60));
G.events.on('explosion', e => { handleExplosion(e); if (e.src === player && (witnesses(e.x, e.z, 50) || copNear(e.x, e.z, 80))) crime(4); });
G.events.on('death', ({ a, src }) => {
  if (src !== player && !(src && src.driver === 'player')) return;
  if (a.kind === 'cop') crime(4);
  else if (a.kind === 'ped' && (witnesses(a.x, a.z, 40) || copNear(a.x, a.z, 70))) crime(3);
  else if (a.kind === 'enemy' && copNear(a.x, a.z, 50)) crime(2);
});
G.events.on('pedHurt', a => { if (a.kind === 'cop') crime(1.5); });
G.events.on('carjack', c => { if (witnesses(c.x, c.z, 25) || copNear(c.x, c.z, 50)) crime(1.5); });
G.events.on('crime', e => crime(e.heat));
G.events.on('carHit', ({ a, b, rv }) => { const o = a.driver === 'player' ? b : a; if (o.type === 'police' && o.driver && rv > 6) crime(3); });
G.events.on('arrestAttempt', () => arrestTick(1 / 60));
G.events.on('wanted', n => { if (n > 0) sfx('blip'); });
G.events.on('evaded', () => { toast('You lost the cops.'); });
G.events.on('toast', t => toast(t));

G.events.on('cash', a => toast('+$' + a, 1.2));
G.events.on('hitmark', e => { hitMarker(e); sfx(e.kill ? 'kill' : 'hit'); });
// cop car destroyed by the player
const origExplode = Car.prototype.explode;
Car.prototype.explode = function () { const was = this.wreck; origExplode.call(this); if (!was && this.type === 'police' && this.lastAttacker === player) crime(5); };
// heli can be shot: register as extra target for hitscan
G.extraTargets = G.extraTargets || [];

let deadT = 0, deathKind = '';
G.events.on('playerDied', () => { if (player.dead) return; player.dead = true; deathKind = 'WASTED'; deadT = 4.5; sfx('wasted'); if (player.car) { player.car.driver = null; player.car = null; player.root.visible = true; } setEngine(false, 0, 0); });
G.events.on('busted', () => { if (player.dead) return; player.dead = true; deathKind = 'BUSTED'; deadT = 4; sfx('fail'); player.human.pose(0, { hands: true }); });
function finishDeath() {
  bigText('');
  const fee = Math.min(player.money, deathKind === 'WASTED' ? 100 + Math.round(player.money * 0.04) : 250 + Math.round(player.money * 0.06));
  player.money -= fee;
  const at = deathKind === 'WASTED' ? W.pois.hospital.door : W.pois.police.door;
  failJob(null);
  setWanted(0); clearPolice(true);
  player.respawn(at);
  if (deathKind === 'BUSTED') { for (const w of ORDER) if (player.weapons[w] && w !== 'fists') player.weapons[w].ammo = Math.floor(player.weapons[w].ammo * 0.5); }
  toast(deathKind === 'WASTED' ? `Hospital bill: $${fee}` : `Bail & fines: $${fee}`, 4);
  grade.flash = 0;
}

// ---------------- free-roam services: gun shop, body shop, safehouse ----------------
let svcCool = 0;
function services(dt) {
  svcCool -= dt; if (svcCool > 0 || G.cutscene || player.dead) return;
  const p = player.pos();
  const near = (id, r) => { const d = W.pois[id]?.door || W.pois[id]; return d && hypot(p.x - d.x, p.z - d.z) < r; };
  if (!player.car && near('guns', 3)) { tip('shop'); prompt('E', 'Shop at Coast Guns'); if (took('enter')) { openShop(); svcCool = 1; } }
  else if (!player.car && near('dealer', 4)) { prompt('E', 'Browse Sunset Motors'); if (took('enter')) { openDealer(); svcCool = 1; } }
  else if (!player.car && near('food', 3)) { prompt('E', 'Eat at Burger Shack — $25'); if (took('enter')) { if (player.money >= 25) { player.money -= 25; player.hp = 100; sfx('cash'); toast('Full health. Tasty.', 2); } else toast('Not enough cash.'); svcCool = 1.5; } }
  else if (player.car && near('shop', 8)) {
    const c = player.car, damaged = c.hp < c.spec.hp * 0.95 || G.wanted > 0, v = carValue(c);
    if (damaged || c.type === 'police' || !v) { prompt('H', G.wanted > 0 ? 'Respray & lose the cops — $200' : 'Repair & respray — $200'); if (took('horn')) { respray(); svcCool = 2; } }
    else { prompt('H', `Sell this ${c.spec.name} — $${v.toLocaleString()}`); if (took('horn')) { sellCar(c, v); svcCool = 2; } }
  }
  else if (!player.car && near('safehouse', 3)) { prompt('E', 'Save game'); if (took('enter')) { save(); player.hp = 100; toast('Game saved', 2.5); svcCool = 2; } }
}
function sellCar(c, v) {
  player.getOut(); player.money += v; noteSold(v); c.remove(); banner('CAR SOLD', '+$' + v.toLocaleString(), '#3fd17a', 3); sfx('cash'); save();
}
function respray() {
  const c = player.car;
  if (player.money < 200) { toast('Body work costs $200.'); return; }
  player.money -= 200; c.hp = c.spec.hp; c.burn = 0; c.mat.userData.u.uDirt.value = 0;
  const col = new THREE.Color().setHSL(Math.random(), rand(0.4, 0.8), rand(0.25, 0.55)); c.mat.userData.u.uPaint.value.copy(col); c.mat.userData.u.uPaint2.value.copy(col);
  if (G.wanted > 0 && !copNear(c.x, c.z, 70)) { setWanted(0); toast('Fresh paint. The cops lost your description.', 3.5); } else toast('Repaired & resprayed: -$200', 3);
  sfx('cash');
}
let shopNav = null, shopSel = 0;
function shopUI(title, build) {
  G.menu = true; $('shopbox').querySelector('h2').textContent = title;
  const list = $('shoplist'); list.innerHTML = ''; const rows = [];
  const row = (label, price, fn, dis) => { const b = document.createElement('button'); b.className = 'shoprow'; b.innerHTML = `<span>${label}</span><b>${price ? '$' + price.toLocaleString() : 'OWNED'}</b>`; b.disabled = !!dis; b.onclick = () => { if (b.disabled) return; if (player.money < price) { toast('Not enough cash.'); sfx('fail'); return; } player.money -= price; fn(); sfx('cash'); shopSel = rows.indexOf(b); build(); }; list.appendChild(b); rows.push(b); };
  build.body(row);
  rows.push($('shopclose'));
  if (shopNav) shopNav.stop();
  shopNav = menuNav(rows, { back: closeShop, start: Math.min(shopSel, rows.length - 1) });
  $('shop').classList.add('show');
}
function closeShop() { $('shop').classList.remove('show'); G.menu = false; if (shopNav) { shopNav.stop(); shopNav = null; } shopSel = 0; }
function openShop() { const b = () => shopUI('COAST GUNS', b); b.body = shopBody; b(); }
function openDealer() { const b = () => shopUI('SUNSET MOTORS', b); b.body = dealerBody; b(); }
const DEALER = [['sedan', 4000], ['suv', 7000], ['pickup', 6500], ['van', 5000], ['coupe', 15000], ['police', 25000], ['tank', 60000]];
function dealerBody(row) {
  for (const [t, price] of DEALER) row(SPECS[t].name, price, () => {
    const d = W.pois.dealer.door, c = new Car(t, d.x, d.z + 9, Math.PI / 2); c.owned = true; closeShop();
    player.getIn(c); banner('SOLD', `Your new ${SPECS[t].name} is out front`, '#7dffb0', 3);
  });
}
function spawnDealerCars() {
  const D = W.pois.dealer?.display; if (!D) return; const types = ['coupe', 'suv', 'sedan', 'pickup', 'coupe', 'van', 'tank'];
  D.forEach((p, i) => { if (i >= types.length) return; const c = new Car(types[i % types.length], p.x, p.z, 0); c.parked = true; c.display = true; });
}
function shopBody(row) {
  row('Body Armor', 500, () => { player.armor = 100; }, player.armor >= 100);
  for (const w of ORDER) {
    const d = WEAPONS[w]; if (w === 'fists') continue;
    if (!player.weapons[w]) row(d.name, d.price, () => player.give(w, d.ammoPack));
    else if (!d.melee) row(`${d.name} ammo ×${d.ammoPack}`, d.ammoPrice, () => player.give(w, d.ammoPack));
  }
}
$('shopclose').onclick = closeShop;

// ---------------- pause menu ----------------
function pause() {
  if (G.paused || !G.started) return;
  G.paused = true; $('pause').classList.add('show'); drawFullMap($('fullmap'));
  const st = FR.stats;
  $('brief').innerHTML = `<h3>Neon Coast</h3><p>Cash <b>$${player.money.toLocaleString()}</b> · Jobs done <b>${st.jobs}</b> · Cars sold <b>${st.sold}</b> · Earned <b>$${st.earned.toLocaleString()}</b></p>
    <p class="dim">Press <b>J</b> for a street job. Sell clean cars or respray at Neon Body Works (B), guns at Coast Guns (G), cars and tanks at Sunset Motors (D), food at Burger Shack (F), save at the apartment (S). Press <b>Esc</b> to resume.</p>`;
  setEngine(false, 0, 0);
  if (pauseNav) pauseNav.stop(); pauseNav = menuNav([$('btnResume'), $('btnCtl'), $('btnSave')], { back: resume, left: () => cycleTab(-1), right: () => cycleTab(1) });
}
let pauseNav = null;
function cycleTab(d) { const t = [...document.querySelectorAll('[data-tab]')]; const i = t.findIndex(x => x.classList.contains('sel')); t[(i + d + t.length) % t.length].click(); }
function resume() { G.paused = false; $('pause').classList.remove('show'); if (pauseNav) { pauseNav.stop(); pauseNav = null; } }
$('btnResume').onclick = resume;
$('btnCtl').onclick = () => { if (pauseNav) pauseNav.stop(); openControls({ resume: () => { pauseNav = menuNav([$('btnResume'), $('btnCtl'), $('btnSave')], { back: resume, left: () => cycleTab(-1), right: () => cycleTab(1), start: 1 }); } }); };
$('btnSave').onclick = () => { save(); toast('Game saved.'); };
// controls menu (title + pause)
$('ctlgrid').innerHTML = document.querySelector('#tab-controls .ctl').innerHTML;
let ctlNav = null, ctlBack = null;
function openControls(back) { ctlBack = back; $('ctlmenu').classList.add('show'); if (back && back.pause) back.pause(); ctlNav = menuNav([$('ctlclose')], { back: closeControls }); }
function closeControls() { $('ctlmenu').classList.remove('show'); if (ctlNav) { ctlNav.stop(); ctlNav = null; } if (ctlBack && ctlBack.resume) ctlBack.resume(); ctlBack = null; }
$('ctlclose').onclick = closeControls;
const navHold = nav => ({ pause: () => nav && nav.stop(), resume: null });
for (const t of document.querySelectorAll('[data-tab]')) t.onclick = () => { for (const x of document.querySelectorAll('[data-tab]')) x.classList.toggle('sel', x === t); for (const p of document.querySelectorAll('.tabpane')) p.style.display = p.id === 'tab-' + t.dataset.tab ? 'block' : 'none'; if (t.dataset.tab === 'map') drawFullMap($('fullmap')); };
$('touchPause') && ($('touchPause').onclick = () => pause());
$('touchMenu') && ($('touchMenu').onclick = (e) => { e.stopPropagation(); toggleSandbox(); });
$('fullmap').addEventListener('pointerdown', e => { const cv = $('fullmap'), r = cv.getBoundingClientRect(); const w = mapToWorld((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); if (!w) return; if (FR.waypoint && hypot(FR.waypoint.x - w.x, FR.waypoint.z - w.z) < 40) setWaypoint(null); else setWaypoint(w.x, w.z); drawFullMap(cv); });

// ---------------- main loop ----------------
let last = performance.now(), fpsAcc = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  checkResize();
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
    if (G.started && !G.paused && !G.cutscene) { G.slow = G.fps < 24 ? (G.slow || 0) + 1 : 0;
      // dynamic resolution first: shave pixels before dropping a whole quality level
      if (G.fps < 28 && (G.dynScale || 1) > 0.62) { setDynScale(Math.max(0.6, (G.dynScale || 1) - 0.08)); }
      else if (G.fps > 52 && (G.dynScale || 1) < 1) { setDynScale(Math.min(1, (G.dynScale || 1) + 0.04)); }
      if (G.slow >= 6 && G.qualityName !== 'low' && (G.dynScale || 1) <= 0.62) { const nq = G.qualityName === 'high' ? 'medium' : 'low'; setQuality(nq); markQ(); toast('Graphics lowered to ' + nq.toUpperCase() + ' for smoother play', 3); G.slow = 0; } } }
  if (G.started && !G.paused) {
    if (took('wheel') || took('weapon')) toggleWheel();
    if (took('sandbox')) toggleSandbox();
  }
  if (G.cheats && G.cheats.slowmo) dt *= 0.4;
  if (G.started && !G.paused && !G.menu) {
    if (took('pause')) { if (!G.cutscene) { pause(); endFrame(); render(); return; } else I.pressed.add('skip'); }
    if (took('map')) { pause(); document.querySelector('[data-tab=map]').click(); }
    if (player.dead) { dt *= 0.35; deadT -= dt / 0.35; bigText(deathKind, deathKind === 'WASTED' ? '#d93a3a' : '#e8e8e8'); grade.flash = Math.min(0.35, (4.5 - deadT) * 0.12); grade.flashCol.setRGB(0.15, 0.15, 0.15); if (deadT <= 0) finishDeath(); }
    G.time += dt; G.dt = dt; if (!G.cheats.freezeTime) G.hour = (G.hour + dt * G.daySpeed) % 24;
    readKeys(); tickHumans(dt);
    if (took('radio')) radioText(cycleRadio());
    if (took('job')) quickJob();
    if (took('help')) { pause(); $('btnCtl').click(); }
    player.update(dt);
    for (const c of cars.slice()) c.update(dt);
    carCollisions();
    for (const a of peds.slice()) a.update(dt);
    updatePolice(dt);
    updateProjectiles(dt); updatePickups(dt, G.time);
    if (G.cutscene) G.cutscene.tick(dt);
    updateFreeRoam(dt); services(dt); updateTutorial(dt);
    updateTrain(dt);
    const p = player.pos();
    manageTraffic(dt, p.x, p.z); managePeds(dt, p.x, p.z);
    if (!player.car && G.radioWasOn !== undefined) { }
    if (!player.car && I.pressed) { }
  }
  if (W.ready) {
    updateWorld(G.dt || 0); updateFx(G.paused ? 0 : (G.dt || 0));
    updateSky(player ? player.pos() : { x: 0, z: 0 });
    if (!G.started && player) { // title screen orbit around the skyline
      const t = now / 1000 * 0.05, c = W.pois.crown; camera.position.set(c.x + Math.cos(t) * 520, 140, c.z + Math.sin(t) * 520); camera.lookAt(c.x, 110, c.z);
    }
    if (G.started && player && !player.car && !G.paused && G.radioOff !== true && false) { }
    if (G.started) updateHUD(G.dt || 0);
    render();
  }
  endFrame();
}
// expose for debugging/tests
window.__nc = { castShot: (o,d,r,e)=>castShot(o,d,r,e), camera, THREE, G, W, cars, peds, FR, get player() { return player; }, setWanted, setQuality };
boot().catch(e => { $('loadmsg').textContent = 'Error: ' + e.message; console.error(e); });
