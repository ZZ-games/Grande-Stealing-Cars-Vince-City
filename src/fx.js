import { THREE, scene, rand, pick, camera, G } from './core.js';
import { W } from './world.js';

// GPU particle pools (one draw call each): additive (fire, sparks, flashes) and alpha (smoke, dust, blood)
function pool(n, additive) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), colr = new Float32Array(n * 4), size = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aCol', new THREE.BufferAttribute(colr, 4).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: W.T.puff }, scale: { value: 600 } },
    vertexShader: `attribute vec4 aCol; attribute float aSize; uniform float scale; varying vec4 vC;
      void main(){ vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize = aSize*scale/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; varying vec4 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC.rgb, vC.a*t.a); if(gl_FragColor.a<0.01) discard; }`,
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const P = []; for (let i = 0; i < n; i++) P.push({ life: 0, max: 1, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, r: 1, g: 1, b: 1, a: 1, grav: 0, drag: 0 });
  return { g, m, P, i: 0, pos, colr, size };
}
let ADD, SMK;
export function initFx() { ADD = pool(500, true); SMK = pool(400, false); }
export function emit(kind, x, y, z, o = {}) {
  const pl = kind === 'add' ? ADD : SMK;
  const p = pl.P[pl.i++ % pl.P.length];
  p.life = p.max = o.life ?? 1; p.x = x; p.y = y; p.z = z; p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.vz = o.vz ?? 0;
  p.s0 = o.s0 ?? 1; p.s1 = o.s1 ?? p.s0; const c = o.c ?? [1, 1, 1]; p.r = c[0]; p.g = c[1]; p.b = c[2]; p.a = o.a ?? 1; p.grav = o.grav ?? 0; p.drag = o.drag ?? 0;
}
export function updateFx(dt) {
  updateGunFx(dt);
  const scale = innerHeight * 0.9 / Math.tan(camera.fov * Math.PI / 360);
  for (const pl of [ADD, SMK]) {
    pl.m.uniforms.scale.value = scale * 0.5;
    for (let i = 0; i < pl.P.length; i++) {
      const p = pl.P[i];
      if (p.life > 0) {
        p.life -= dt; p.vy -= p.grav * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d;
        p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
      }
      const t = 1 - Math.max(0, p.life) / p.max, alive = p.life > 0;
      pl.pos[i * 3] = p.x; pl.pos[i * 3 + 1] = alive ? p.y : -999; pl.pos[i * 3 + 2] = p.z;
      pl.colr[i * 4] = p.r; pl.colr[i * 4 + 1] = p.g; pl.colr[i * 4 + 2] = p.b; pl.colr[i * 4 + 3] = alive ? p.a * (1 - t) * (t < 0.08 ? t / 0.08 : 1) : 0;
      pl.size[i] = p.s0 + (p.s1 - p.s0) * t;
    }
    pl.g.attributes.position.needsUpdate = pl.g.attributes.aCol.needsUpdate = pl.g.attributes.aSize.needsUpdate = true;
  }
  // tracers
  for (const t of tracers) { if (t.life > 0) { t.life -= dt; t.line.visible = t.life > 0; t.line.material.opacity = Math.max(0, t.life / 0.07); } }
  for (const l of lights) { l.intensity = Math.max(0, l.intensity - dt * l.userData.decay); l.visible = l.intensity > 0.05; }
}
// --- tracers & muzzle flash lights
const tracers = [];
const lights = [];
export function initTracers() {
  for (let i = 0; i < 24; i++) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 1, toneMapped: false }));
    line.visible = false; line.frustumCulled = false; scene.add(line); tracers.push({ line, life: 0 });
  }
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffb060, 0, 18, 2); l.userData.decay = 60; l.visible = false; scene.add(l); lights.push(l); }
}
let ti = 0, li = 0;
export function tracer(ax, ay, az, bx, by, bz) {
  const t = tracers[ti++ % tracers.length]; const p = t.line.geometry.attributes.position;
  p.setXYZ(0, ax, ay, az); p.setXYZ(1, bx, by, bz); p.needsUpdate = true; t.life = 0.07; t.line.visible = true;
}
export function flashLight(x, y, z, intensity = 6, color = 0xffb060, decay = 60, dist = 18) {
  const l = lights[li++ % lights.length]; l.position.set(x, y, z); l.intensity = intensity; l.color.set(color); l.distance = dist; l.userData.decay = decay; l.visible = true;
}
export function muzzle(x, y, z, big) {
  for (let i = 0; i < (big ? 4 : 2); i++) emit('add', x, y, z, { life: 0.06, s0: big ? 0.9 : 0.5, s1: 0.2, c: [1, 0.75, 0.35], vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1) });
  emit('smk', x, y, z, { life: 0.6, s0: 0.2, s1: 1.0, c: [0.7, 0.7, 0.7], a: 0.25, vy: 0.6 });
  flashLight(x, y, z, big ? 8 : 4);
}
export function sparks(x, y, z, n = 6) { for (let i = 0; i < n; i++) emit('add', x, y, z, { life: rand(0.15, 0.35), s0: 0.12, s1: 0.04, c: [1, 0.8, 0.4], vx: rand(-5, 5), vy: rand(1, 5), vz: rand(-5, 5), grav: 14 }); emit('smk', x, y, z, { life: 0.5, s0: 0.2, s1: 0.8, c: [0.6, 0.58, 0.55], a: 0.35, vy: 0.5 }); }
export function blood(x, y, z) { for (let i = 0; i < 5; i++) emit('smk', x, y, z, { life: 0.45, s0: 0.18, s1: 0.35, c: [0.45, 0.02, 0.03], a: 0.9, vx: rand(-2, 2), vy: rand(0, 3), vz: rand(-2, 2), grav: 9 }); }
export function explosion(x, y, z, big = 1) {
  for (let i = 0; i < 26 * big; i++) emit('add', x, y + 1, z, { life: rand(0.4, 0.9), s0: rand(2, 4) * big, s1: rand(5, 8) * big, c: pick([[1, 0.6, 0.2], [1, 0.4, 0.1], [1, 0.85, 0.5]]), vx: rand(-8, 8), vy: rand(2, 12), vz: rand(-8, 8), drag: 2.2 });
  for (let i = 0; i < 20 * big; i++) emit('smk', x, y + 1.5, z, { life: rand(1.8, 3.4), s0: 3 * big, s1: 9 * big, c: [0.16, 0.15, 0.15], a: 0.75, vx: rand(-3, 3), vy: rand(2, 6), vz: rand(-3, 3), drag: 0.8 });
  for (let i = 0; i < 14; i++) emit('add', x, y + 1, z, { life: rand(0.5, 1.2), s0: 0.25, s1: 0.1, c: [1, 0.7, 0.3], vx: rand(-16, 16), vy: rand(4, 16), vz: rand(-16, 16), grav: 18 });
  flashLight(x, y + 3, z, 40, 0xff8a3a, 30, 60);
}
export function smoke(x, y, z, dark, fire) {
  emit('smk', x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), { life: rand(1.2, 2.2), s0: 0.6, s1: 3, c: dark ? [0.12, 0.12, 0.12] : [0.55, 0.55, 0.55], a: dark ? 0.7 : 0.4, vy: rand(1.5, 3), vx: rand(-0.4, 0.4), vz: rand(-0.4, 0.4) });
  if (fire) emit('add', x + rand(-0.6, 0.6), y, z + rand(-0.6, 0.6), { life: rand(0.3, 0.6), s0: 1.2, s1: 0.3, c: [1, 0.5, 0.15], vy: rand(2, 4) });
}
export function dust(x, y, z) { emit('smk', x, y, z, { life: 0.9, s0: 0.5, s1: 2.2, c: [0.55, 0.52, 0.48], a: 0.35, vy: 0.4, vx: rand(-0.5, 0.5), vz: rand(-0.5, 0.5) }); }

// ---------- gun feel: star muzzle flash billboards, ejected brass, bullet holes ----------
function starTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,210,120,.9)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = gr; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 18 : (i % 4 ? 46 : 64); g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function holeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.25, 'rgba(10,10,10,.95)'); gr.addColorStop(0.5, 'rgba(40,35,30,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const flashes = [], shells = [], holes = [];
let flashMat, shellGeo, shellMat, holeMat, holeGeo, fi = 0, si = 0, hi = 0;
export function initGunFx() {
  flashMat = new THREE.SpriteMaterial({ map: starTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(flashMat.clone()); s.visible = false; s.renderOrder = 5; scene.add(s); flashes.push({ s, life: 0 }); }
  shellGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.045, 6).rotateZ(Math.PI / 2);
  shellMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.3 });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(shellGeo, shellMat); m.visible = false; scene.add(m); shells.push({ m, life: 0, v: new THREE.Vector3(), spin: 0 }); }
  holeMat = new THREE.MeshBasicMaterial({ map: holeTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  holeGeo = new THREE.PlaneGeometry(0.22, 0.22);
  for (let i = 0; i < 80; i++) { const m = new THREE.Mesh(holeGeo, holeMat); m.visible = false; scene.add(m); holes.push(m); }
}
export function starFlash(x, y, z, big) {
  if (!flashes.length) return; const f = flashes[fi++ % flashes.length];
  f.s.position.set(x, y, z); const sc = (big ? 1.4 : 0.75) * rand(0.8, 1.2); f.s.scale.set(sc, sc, 1); f.s.material.rotation = rand(0, 6.28); f.life = 0.05; f.s.visible = true; f.s.material.opacity = 1;
}
export function ejectShell(x, y, z, h, big) {
  if (!shells.length) return; const s = shells[si++ % shells.length];
  s.m.position.set(x, y, z); s.m.scale.setScalar(big ? 1.8 : 1); s.m.visible = true; s.life = 2.5;
  const rx = Math.cos(h), rz = -Math.sin(h); s.v.set(rx * rand(1.8, 2.8) + rand(-0.4, 0.4), rand(2, 3.2), rz * rand(1.8, 2.8) + rand(-0.4, 0.4)); s.spin = rand(10, 20);
}
export function bulletHole(x, y, z, dx, dy, dz) {
  if (!holes.length) return; const m = holes[hi++ % holes.length];
  m.position.set(x - dx * 0.03, y - dy * 0.03, z - dz * 0.03); m.lookAt(x - dx, y - dy, z - dz); m.rotateZ(rand(0, 6)); m.scale.setScalar(rand(0.7, 1.2)); m.visible = true;
}
export function updateGunFx(dt) {
  for (const f of flashes) if (f.life > 0) { f.life -= dt; f.s.material.opacity = Math.max(0, f.life / 0.05); if (f.life <= 0) f.s.visible = false; }
  for (const s of shells) if (s.life > 0) {
    s.life -= dt; s.v.y -= 14 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.spin * dt; s.m.rotation.y += s.spin * 0.6 * dt;
    if (s.m.position.y < 0.2 && s.v.y < 0) { s.m.position.y = 0.2; s.v.y *= -0.35; s.v.x *= 0.5; s.v.z *= 0.5; s.spin *= 0.5; }
    if (s.life <= 0) s.m.visible = false;
  }
}
