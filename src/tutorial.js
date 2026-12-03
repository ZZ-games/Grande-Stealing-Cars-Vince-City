// Learn-as-you-play: each hint pops up once, right when you're about to need that button.
import { G, hypot } from './core.js';
import { I } from './input.js';
import { WEAPONS } from './weapons.js';
import { cars } from './vehicles.js';
import { peds } from './actors.js';
import { FR } from './freeroam.js';

let seen = {}; try { seen = JSON.parse(localStorage.getItem('nc_tips') || '{}'); } catch (e) { }
const queue = []; let cur = null, curT = 0, gap = 0, el = null, walked = 0, inCarT = 0, playT = 0;
const k = s => s.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ');
const TIPS = {
  move: () => `${k('W A S D')} to walk around`,
  sprint: () => `Hold ${k('SHIFT')} to sprint · ${k('SPACE')} to jump`,
  camera: () => `${k('← →')} ${k('↑ ↓')} swing the camera`,
  car: () => `Press ${k('E')} to get in the car`,
  drive: () => `${k('W')} gas · ${k('S')} brake / reverse · ${k('A D')} steer`,
  handbrake: () => `Hold ${k('SPACE')} for the handbrake to whip around corners`,
  exitcar: () => `Press ${k('E')} to get out`,
  shoot: () => `Hold ${k('F')} to shoot — it locks on to the closest target`,
  ads: () => `Hold ${k('Q')} to aim down sights — ${k('← →')} ${k('↑ ↓')} to fine-aim, ${k('F')} to fire`,
  reload: () => `Press ${k('V')} to reload`,
  weapons: () => `${k('C')} ${k('X')} or ${k('1')}–${k('9')} switch guns · ${k('TAB')} weapon wheel`,
  grenade: () => `Press ${k('G')} to throw a grenade`,
  wanted: () => `Cops are on you! Get out of sight, or respray at Neon Body Works (B on the map)`,
  job: () => `Need cash? Press ${k('J')} to start a job`,
  map: () => `Press ${k('M')} for the map · ${k('ESC')} to pause`,
  radio: () => `Press ${k('R')} to change the radio station`,
  sandbox: () => `Press ${k('T')} for the sandbox menu: cheats, cars, tanks`,
  controls: () => `Forgot a button? Press ${k('/')} or ${k('ESC')} → Controls`,
  shop: () => `Press ${k('E')} to shop`,
};
export function tip(id, force) {
  if (!force && (seen[id] || queue.includes(id) || cur === id)) return;
  queue.push(id);
}
function show(id) {
  el = el || document.getElementById('tutor'); if (!el) return;
  cur = id; curT = id === 'wanted' ? 6 : 5.5; el.innerHTML = TIPS[id](); el.classList.add('show');
  seen[id] = 1; try { localStorage.setItem('nc_tips', JSON.stringify(seen)); } catch (e) { }
}
export function resetTips() { seen = {}; try { localStorage.removeItem('nc_tips'); } catch (e) { } }
export function updateTutorial(dt) {
  const P = G.player; if (!P || P.dead || G.paused || G.menu) return;
  playT += dt;
  // what is the player about to do?
  if (playT > 1.5) tip('move');
  if (!P.car) {
    if (I.mx || I.my) walked += dt;
    if (walked > 2) tip('sprint');
    if (walked > 6) tip('camera');
    if (cars.some(c => !c.wreck && !c.display && hypot(c.x - P.x, c.z - P.z) < 6)) tip('car');
    const w = WEAPONS[P.cur];
    if (w && !w.melee && (playT > 12 || peds.some(a => !a.dead && (a.hostile || a.angryAtPlayer || a.kind === 'cop') && hypot(a.x - P.x, a.z - P.z) < 40))) tip('shoot');
    if (seen.shoot && P.weapons[P.cur] && P.weapons[P.cur].clip < (w.clip || 0) * 0.5) tip('reload');
    if (seen.shoot && playT > 22) tip('ads');
    if (seen.shoot && playT > 40) tip('weapons');
    if (seen.weapons && P.weapons.grenade && playT > 70) tip('grenade');
  } else {
    inCarT += dt; tip('drive'); if (inCarT > 12) tip('exitcar');
    if (inCarT > 5 && Math.abs(P.car.vF) > 12) tip('handbrake');
    if (inCarT > 25) tip('radio');
  }
  if (G.wanted > 0) tip('wanted');
  if (playT > 50 && !FR.job) tip('job');
  if (playT > 30) tip('controls');
  if (playT > 90) tip('map');
  if (playT > 150) tip('sandbox');
  // drop a hint early once you've done the thing
  if (cur && ((cur === 'car' && P.car) || (cur === 'exitcar' && !P.car) || (cur === 'drive' && !P.car) || (cur === 'shop' && G.menu))) curT = Math.min(curT, 0.01);
  queue.splice(0, queue.length, ...queue.filter(id => !(id === 'car' && P.car)));
  // show one at a time
  if (cur) { curT -= dt; if (curT <= 0) { el.classList.remove('show'); cur = null; gap = 0.8; } }
  else if (gap > 0) gap -= dt;
  else if (queue.length) show(queue.shift());
}
