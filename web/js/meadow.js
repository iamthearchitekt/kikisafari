// A meadow to stand in (premium 3D, part 2): the backdrop for battles and for catches with AR off. A sky dome with soft
// clouds (stars at night), a lit grass ground, a carpet of real grass blades and wildflowers that leaves the Kikis'
// spots clear, a ring of real trees and bushes in the distance, and fireflies at night. Moods: 'day', 'night', 'raid'.
import * as THREE from '../vendor/three.module.min.js';
import { rng } from './core.js';
import { realTree, realBush, lawn, frond, leafMaterial, mushrooms, flower, bake } from './foliage.js';
import { mergeGeometries, mergeVertices } from '../vendor/addons/utils/BufferGeometryUtils.js';

const MOODS = {
  day: { top: 0x5eb2ff, horizon: 0xe2f4ff, ground: 0x4f9638, groundDark: 0x2f6a26, cloud: '255,255,255', fog: 0xd8efff, stars: 0, fireflies: 0 },
  night: { top: 0x120d36, horizon: 0x433a8c, ground: 0x2a4a52, groundDark: 0x1b3340, cloud: '150,140,220', fog: 0x3a2f7a, stars: 260, fireflies: 40 },
  raid: { top: 0x12062e, horizon: 0x6a2ad0, ground: 0x2c2458, groundDark: 0x1c173e, cloud: '200,120,255', fog: 0x4a1fa0, stars: 320, fireflies: 60 },
};
const soft = (stops, w = 128, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) / 2); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function cloudTex(rgb) { // a soft cumulus: overlapping puffs, brighter on top
  const W = 256, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(5);
  for (let i = 0; i < 14; i++) { const cx = 40 + r.next() * 176, cy = 60 + r.next() * 30 - Math.sin((cx - 40) / 176 * Math.PI) * 26, rad = 22 + r.next() * 26, g = x.createRadialGradient(cx, cy - rad * 0.2, 0, cx, cy, rad); g.addColorStop(0, `rgba(${rgb},0.95)`); g.addColorStop(0.6, `rgba(${rgb},0.55)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function groundTex(m, soft = false) { // painted ground: grass strokes, clover, a few petals (soft: no strokes, owner preview #4)
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(11), base = new THREE.Color(m.ground), dark = new THREE.Color(m.groundDark);
  x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { const px = r.next() * S, py = r.next() * S, rad = 14 + r.next() * 30, g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(${Math.round(dark.r * 255)},${Math.round(dark.g * 255)},${Math.round(dark.b * 255)},0.45)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); }
  if (!soft) for (let i = 0; i < 1400; i++) { const px = r.next() * S, py = r.next() * S, h = 3 + r.next() * 6, k = r.next(); const col = base.clone().lerp(k < 0.5 ? new THREE.Color(0xffffff) : dark, k < 0.5 ? 0.25 : 0.5); x.strokeStyle = '#' + col.getHexString(); x.globalAlpha = 0.6; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r.next() - 0.5) * 3, py - h); x.stroke(); }
  if (soft) for (let i = 0; i < 900; i++) { const px = r.next() * S, py = r.next() * S, rad = 2 + r.next() * 5, col = base.clone().lerp(dark, 0.15 + r.next() * 0.3); x.globalAlpha = 0.35; x.fillStyle = '#' + col.getHexString(); x.beginPath(); x.arc(px, py, rad, 0, 7); x.fill(); } // (just soft darker dapples, no light streaks)
  x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Wildflowers in one go: stems, petals and centres as three instanced meshes. */
function flowers(spots, r) {
  const g = new THREE.Group(), n = spots.length, petals = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshStandardMaterial({ roughness: 0.5 }), n * 5);
  const mids = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f }), n), stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.7, 1, 5), new THREE.MeshLambertMaterial({ color: 0x2f8f3a }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), cols = [0xff8fc8, 0xfff27a, 0x9fd8ff, 0xffffff, 0xc4a8ff, 0xff9a5c];
  spots.forEach((sp, i) => {
    const h = sp.h, top = new THREE.Vector3(sp.x, sp.y + h, sp.z), pc = cols[Math.floor(r.next() * cols.length)];
    m.compose(p.set(sp.x, sp.y + h / 2, sp.z), q.identity(), s.set(0.012, h, 0.012)); stems.setMatrixAt(i, m);
    m.compose(top, q.identity(), s.setScalar(0.022)); mids.setMatrixAt(i, m);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + i; m.compose(p.set(top.x + Math.cos(a) * 0.035, top.y, top.z + Math.sin(a) * 0.035), q.identity(), s.set(0.03, 0.012, 0.03)); petals.setMatrixAt(i * 5 + k, m); petals.setColorAt(i * 5 + k, col.set(pc)); }
  });
  for (const x of [petals, mids, stems]) x.instanceMatrix.needsUpdate = true; petals.instanceColor.needsUpdate = true;
  g.add(stems, petals, mids); return g;
}

// Mountains on the skyline (owner: "in the non-AR 3D environment can we put a mountain in the skyline? and some lower
// mountain hills"): one big snow-capped peak far out past the forest (straight ahead, -z: whoever uses it turns the
// group to put it where they want), and two rings of lower hills all round, the further one hazier. They carry their own
// haze (mixed into their colours, thicker at their feet), not the scene's fog, which would wash them out completely.
const PEAKS = {
  day: { rock: 0x7486b4, snow: 0xffffff, near: 0x5f9478, far: 0x93add0 },
  night: { rock: 0x3b3778, snow: 0xd2c8ff, near: 0x232c5c, far: 0x2e2c6c },
  raid: { rock: 0x3a2370, snow: 0xe0c8ff, near: 0x24184e, far: 0x321f66 },
};
function mountains(mood, M, r) {
  const P = PEAKS[mood] || PEAKS.day, haze = new THREE.Color(M.horizon), g = new THREE.Group(); g.name = 'mountains';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
  const finish = (geo, colourAt) => {
    geo.deleteAttribute('uv'); geo.deleteAttribute('normal'); geo = mergeVertices(geo); geo.computeVertexNormals();
    const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
    for (let i = 0; i < p.count; i++) { colourAt(p.getX(i), p.getY(i), p.getZ(i), col); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(geo, mat); m.renderOrder = -8; return m;
  };
  // the peak: a cone with ridges round it and a slightly hollow profile, rock below a ragged snow line
  { const D = 60, RAD = 27, H = 38, ph = [r.next() * 6, r.next() * 6, r.next() * 6, r.next() * 6], rock = new THREE.Color(P.rock), snow = new THREE.Color(P.snow);
    const geo = new THREE.ConeGeometry(RAD, H, 72, 26, true); geo.translate(0, H / 2, 0); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = y / H, a = Math.atan2(z, x);
      const ridge = 1 + 0.2 * Math.sin(a * 3 + ph[0]) + 0.11 * Math.sin(a * 7 + ph[1]) + 0.05 * Math.sin(a * 13 + ph[2]);
      const hollow = k < 1 ? Math.pow(1 - k, 1.35) / (1 - k) : 0, sh = ridge * hollow;
      p.setXYZ(i, x * sh, y + H * 0.05 * Math.sin(a * 5 + ph[3]) * k * (1 - k) * 4, z * sh);
    }
    const m = finish(geo, (x, y, z, col) => {
      const k = y / H, a = Math.atan2(z, x), line = 0.62 + 0.07 * Math.sin(a * 6 + ph[0]) + 0.04 * Math.sin(a * 11 + ph[1]);
      col.copy(rock).lerp(snow, Math.min(1, Math.max(0, (k - line) / 0.05))).lerp(haze, 0.3 + 0.35 * Math.pow(1 - k, 2));
    });
    m.position.set(0, 0, -D); g.add(m); }
  // the hills: a ring of rolling crests (an outline of a few waves round the circle), rising from their near edge and
  // falling away behind
  const ring = (r0, r1, h0, h1, base, hz) => {
    const S = 220, T = 8, ph = [r.next() * 6, r.next() * 6, r.next() * 6], pos = [], idx = [], c0 = new THREE.Color(base);
    for (let i = 0; i <= S; i++) for (let j = 0; j <= T; j++) {
      const a = i / S * Math.PI * 2, t = j / T, w = 0.5 + 0.5 * (0.55 * Math.sin(a * 4 + ph[0]) + 0.3 * Math.sin(a * 9 + ph[1]) + 0.15 * Math.sin(a * 19 + ph[2]));
      const R = r0 + (r1 - r0) * t, y = (h0 + (h1 - h0) * w) * Math.pow(Math.sin(t * Math.PI), 0.75); pos.push(Math.cos(a) * R, y, Math.sin(a) * R);
      if (i < S && j < T) { const q = i * (T + 1) + j; idx.push(q, q + 1, q + T + 1, q + 1, q + T + 2, q + T + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    g.add(finish(geo, (x, y, z, col) => col.copy(c0).lerp(haze, hz + (1 - Math.min(1, y / h1)) * 0.2)));
  };
  ring(46, 58, 6, 15, P.near, 0.25); ring(56, 68, 12, 24, P.far, 0.45);
  return g;
}

/**
 * The meadow, centred on (0, y, 0). keepClear: [{ x, z, r }] spots left bare (where Kikis stand). grassRadius: how far
 * the grass carpet reaches. treeRing: [near, far] radius of the trees. mountains: a big peak (straight ahead, see .mountains) and hills round
 * the skyline. Returns { group, fog, mountains, update(dt, t) }.
 */
export function meadow({ mood = 'day', y = 0, keepClear = [], grassRadius = 7, treeRing = [14, 22], trees = 10, seed = 3, density = 9, forest = 0, softGround = false, underbrush = false, mountains: withPeaks = false } = {}) {
  const M = MOODS[mood] || MOODS.day, r = rng(seed), group = new THREE.Group(); group.position.y = y;
  // sky dome
  const R = 70, sky = new THREE.SphereGeometry(R, 32, 16), sp = sky.attributes.position, sc = [], top = new THREE.Color(M.top), hor = new THREE.Color(M.horizon);
  for (let i = 0; i < sp.count; i++) { const k = Math.max(0, sp.getY(i) / R), c = hor.clone().lerp(top, Math.pow(k, 0.55)); sc.push(c.r, c.g, c.b); }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const dome = new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); dome.renderOrder = -10; group.add(dome);
  if (mood === 'day') { const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft([[0, 'rgba(255,250,225,1)'], [0.15, 'rgba(255,240,200,0.8)'], [1, 'rgba(255,230,180,0)']]), fog: false, depthWrite: false, transparent: true })); sun.scale.setScalar(26); sun.position.set(-30, 34, -40); group.add(sun); }
  else { const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft([[0, 'rgba(255,250,240,1)'], [0.12, 'rgba(230,220,255,0.9)'], [0.2, 'rgba(180,160,255,0.35)'], [1, 'rgba(120,90,255,0)']]), fog: false, depthWrite: false, transparent: true })); moon.scale.setScalar(20); moon.position.set(26, 30, -42); group.add(moon); }
  const ct = cloudTex(M.cloud), clouds = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, fog: false, depthWrite: false, transparent: true, opacity: mood === 'day' ? 0.9 : 0.35 })); const a = r.next() * Math.PI * 2, d = 45 + r.next() * 15; s.position.set(Math.cos(a) * d, 12 + r.next() * 14, Math.sin(a) * d); s.scale.set(26 + r.next() * 14, 11 + r.next() * 5, 1); group.add(s); clouds.push(s); }
  if (M.stars) { const n = M.stars, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r.next() * Math.PI * 2, e = 0.08 + r.next() * 1.4; pos[i * 3] = Math.cos(a) * Math.cos(e) * 66; pos[i * 3 + 1] = Math.sin(e) * 66; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 66; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); group.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, fog: false, transparent: true, opacity: 0.9 }))); }
  const peaks = withPeaks ? mountains(mood, M, rng(seed + 101)) : null; if (peaks) group.add(peaks);
  // ground
  const gt = groundTex(M, softGround); gt.repeat.set(24, 24);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshLambertMaterial({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.005; ground.receiveShadow = true; group.add(ground);
  // grass carpet and wildflowers, leaving the Kikis' spots clear
  const clear = (x, z) => keepClear.some(k => Math.hypot(x - k.x, z - k.z) < k.r);
  const clumps = [], spots = [];
  for (let i = 0; i < grassRadius * grassRadius * density; i++) {
    const a = r.next() * Math.PI * 2, d = Math.sqrt(r.next()) * grassRadius, x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z)) continue;
    clumps.push({ x, y: 0, z, r: 0.12, n: 5 + Math.round(r.next() * 4), h: 0.12 + r.next() * 0.16 + (d / grassRadius) * 0.08 });
    if (r.next() < 0.09) spots.push({ x: x + 0.05, y: 0, z: z + 0.05, h: 0.12 + r.next() * 0.12 });
  }
  if (mood !== 'day') { // night: the grass picks up the moonlight
    const nightGrass = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, color: mood === 'raid' ? 0x8a7ad0 : 0x7aa8b8 }); group.add(lawn(clumps, nightGrass));
  } else group.add(lawn(clumps));
  if (spots.length) group.add(flowers(spots, r));
  // the tree line, with bushes in front
  const trunks = [];
  for (let i = 0; i < trees; i++) {
    const a = i / trees * Math.PI * 2 + r.next() * 0.4, d = treeRing[0] + r.next() * (treeRing[1] - treeRing[0]);
    const { group: t } = realTree({ h: 5 + r.next() * 4, r0: 0.3 + r.next() * 0.15, lean: (r.next() - 0.5) * 0.8, seed: 50 + i, leaves: 0.42, crownWidth: 3.6 + r.next() * 1.4 });
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); t.rotation.y = r.next() * 6.28; group.add(t); trunks.push({ a, d });
    const b = realBush(0.7 + r.next() * 0.5, r.next() < 0.5 ? [0xff8fc8, 0xfff27a, 0x9fd8ff][i % 3] : null, 80 + i); const a2 = a + Math.PI / trees; b.position.set(Math.cos(a2) * (treeRing[0] - 2), 0, Math.sin(a2) * (treeRing[0] - 2)); group.add(b);
  }
  // Underbrush from the title screen (owner: "add way more of that underbrush between the trees and behind the Kiki … in
  // the style of the title screen, just use those trees and whatever"; "add mushrooms to our world in the non-AR, from
  // the title screen"): ferns, flowering bushes, wildflowers and glowing mushrooms in a ring from a few metres out (the
  // ground round you stays clear for throwing) to past the trees, thickest at the tree trunks. All the ferns are one
  // instanced mesh and the rest is merged, so it stays light on the phone.
  if (underbrush) {
    const ub = new THREE.Group(), NEAR = 3.4, FAR = treeRing[1] + 3, caps = [0x4fd8ff, 0xff4fd8, 0xb46bff, 0x6dffb0], petals = ['#ff8fc8', '#fff27a', '#9fd8ff', '#ffffff', '#c4a8ff'];
    const ferns = [], spot = (lo, hi) => { const a = r.next() * Math.PI * 2, d = lo + Math.sqrt(r.next()) * (hi - lo); return [Math.cos(a) * d, Math.sin(a) * d]; };
    const put = (o, x, z) => { if (clear(x, z)) return; o.position.set(x, 0, z); o.rotation.y = r.next() * 6.28; ub.add(o); };
    // behind Kiki: low ferns, small bushes, wildflowers and mushrooms
    for (let i = 0; i < 70; i++) { const [x, z] = spot(NEAR, 9); if (!clear(x, z)) ferns.push({ x, z, size: 0.5 + r.next() * 0.35 }); }
    for (let i = 0; i < 20; i++) { const [x, z] = spot(NEAR + 0.6, 9); put(realBush(0.38 + r.next() * 0.25, r.next() < 0.6 ? [0xff8fc8, 0xfff27a, 0x9fd8ff][i % 3] : null, 200 + i), x, z); }
    for (let i = 0; i < 60; i++) { const [x, z] = spot(NEAR, 8); put(flower(0.22 + r.next() * 0.14, petals[i % petals.length]), x, z); }
    for (let i = 0; i < 44; i++) { const [x, z] = spot(NEAR, 10); put(mushrooms(0.24 + r.next() * 0.22, caps[i % 4]), x, z); }
    // between the trees: big ferns and bushes all round, mushrooms at the foot of each trunk
    for (let i = 0; i < 170; i++) { const [x, z] = spot(9, FAR); ferns.push({ x, z, size: 1.1 + r.next() * 0.7 }); }
    for (let i = 0; i < 26; i++) { const [x, z] = spot(10, FAR); put(realBush(0.9 + r.next() * 0.5, r.next() < 0.5 ? [0xff8fc8, 0xfff27a, 0x9fd8ff][i % 3] : null, 300 + i), x, z); }
    trunks.forEach(({ a, d }, i) => {
      for (let k = 0; k < 3; k++) { const aa = a + (r.next() - 0.5) * 0.12, dd = d - 1 - r.next() * 1.5; ferns.push({ x: Math.cos(aa) * dd, z: Math.sin(aa) * dd, size: 1.2 + r.next() * 0.6 }); }
      const aa = a + (r.next() - 0.5) * 0.08, dd = d - 0.9; put(mushrooms(0.5 + r.next() * 0.35, caps[i % 4]), Math.cos(aa) * dd, Math.sin(aa) * dd);
    });
    bake(ub); group.add(ub);
    // the ferns: 11 fronds each, all in one instanced mesh
    const per = 11, fm = new THREE.InstancedMesh(frond(), leafMaterial(), ferns.length * per), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), col = new THREE.Color();
    let k = 0; const dim = mood === 'day' ? 1 : 0.55;
    for (const f of ferns) for (let i = 0; i < per; i++) {
      e.set(-(0.15 + r.next() * 0.45), i / per * Math.PI * 2 + r.next() * 0.4, 0, 'YXZ'); q.setFromEuler(e); sc.setScalar(f.size * (0.75 + r.next() * 0.45));
      m.compose(pv.set(f.x, 0, f.z), q, sc); fm.setMatrixAt(k, m); fm.setColorAt(k++, col.setHSL(0.27 + r.next() * 0.05, 0.55, (0.55 + r.next() * 0.2) * dim));
    }
    fm.instanceMatrix.needsUpdate = true; fm.instanceColor.needsUpdate = true; group.add(fm);
  }
  // a forest edge further out (forest: how many tree crowns; owner preview #4): soft rounded crowns in a band all round,
  // so a catch with AR off has a full tree line behind Kiki, not one lone tree
  if (forest) {
    const lobe = (x, yy, z, rr) => { const g = new THREE.IcosahedronGeometry(rr, 2); g.translate(x, yy, z); return g; };
    const crown = mergeGeometries([lobe(0, 0, 0, 1), lobe(0.62, -0.18, 0.25, 0.72), lobe(-0.58, -0.12, -0.2, 0.74), lobe(0.05, 0.42, -0.35, 0.66), lobe(-0.2, -0.2, 0.62, 0.62)]);
    const cp = crown.attributes.position, cc = []; for (let i = 0; i < cp.count; i++) { const k = 0.6 + 0.5 * Math.min(1, Math.max(0, (cp.getY(i) + 0.9) / 2)); cc.push(k, k, k); } crown.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const dark = mood === 'day' ? [0x2f7a34, 0x5aa83e] : mood === 'night' ? [0x1c3a40, 0x2e5a56] : [0x2a1f52, 0x46357a];
    const crowns = new THREE.InstancedMesh(crown, new THREE.MeshLambertMaterial({ vertexColors: true }), forest), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.4, 1, 7), new THREE.MeshLambertMaterial({ color: mood === 'day' ? 0x5a3c24 : 0x2a2030 }), forest);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < forest; i++) {
      const a = i / forest * Math.PI * 2 + r.next() * 0.12, d = treeRing[1] + 4 + r.next() * 14, k = 2.4 + r.next() * 2.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
      m.compose(p.set(x, k * 0.9, z), q.identity(), s.set(k * 0.35, k * 1.8, k * 0.35)); trunks.setMatrixAt(i, m);
      m.compose(p.set(x, k * 2.2, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.next() * 6), s.set(k * 1.25, k * (1.1 + r.next() * 0.4), k * 1.25)); crowns.setMatrixAt(i, m);
      crowns.setColorAt(i, col.set(dark[0]).lerp(new THREE.Color(dark[1]), r.next()));
    }
    crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true; crowns.instanceColor.needsUpdate = true; group.add(trunks, crowns);
  }
  // fireflies (night and raids)
  let flies = null, base = null;
  if (M.fireflies) {
    const n = M.fireflies, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r.next() * Math.PI * 2, d = 2 + r.next() * grassRadius * 1.4; pos[i * 3] = Math.cos(a) * d; pos[i * 3 + 1] = 0.3 + r.next() * 1.8; pos[i * 3 + 2] = Math.sin(a) * d; }
    base = pos.slice(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    flies = new THREE.Points(g, new THREE.PointsMaterial({ map: soft([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']], 32, 32), color: mood === 'raid' ? 0xff9ae6 : 0xfff27a, size: 0.18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); group.add(flies);
  }
  return {
    group, fog: M.fog, mountains: peaks,
    update(dt, t) {
      for (const c of clouds) { c.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.004); }
      if (flies) { const p = flies.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, base[i * 3] + Math.sin(t * 0.6 + i) * 0.4); p.setY(i, base[i * 3 + 1] + Math.sin(t * 1.1 + i * 2.3) * 0.25); p.setZ(i, base[i * 3 + 2] + Math.cos(t * 0.5 + i * 1.7) * 0.4); } p.needsUpdate = true; flies.material.opacity = 0.65 + Math.sin(t * 2.2) * 0.3; }
    },
  };
}

/** A carved stone dais for a battle (premium part 2): a bevelled stone disc with a glowing inlaid ring. */
let stoneTex = null;
function stoneTexture() {
  if (stoneTex) return stoneTex;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(9);
  x.fillStyle = '#9a96a8'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { const v = 120 + Math.floor(r.next() * 70); x.fillStyle = `rgba(${v},${v - 4},${v + 10},0.35)`; x.fillRect(r.next() * S, r.next() * S, 1 + r.next() * 3, 1 + r.next() * 3); }
  for (let i = 0; i < 18; i++) { x.strokeStyle = 'rgba(60,56,72,0.35)'; x.lineWidth = 1; x.beginPath(); let px = r.next() * S, py = r.next() * S; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r.next() - 0.5) * 40; py += (r.next() - 0.5) * 40; x.lineTo(px, py); } x.stroke(); }
  for (let i = 0; i < 10; i++) { const px = r.next() * S, py = r.next() * S, g = x.createRadialGradient(px, py, 0, px, py, 24); g.addColorStop(0, 'rgba(90,140,70,0.35)'); g.addColorStop(1, 'rgba(90,140,70,0)'); x.fillStyle = g; x.fillRect(px - 24, py - 24, 48, 48); }
  stoneTex = new THREE.CanvasTexture(c); stoneTex.colorSpace = THREE.SRGBColorSpace; stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping; return stoneTex;
}
export function dais(radius, glow = 0x8fd8ff) {
  const g = new THREE.Group(), tex = stoneTexture(), mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2, roughness: 0.85, color: 0xffffff });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.06, 0.1, 48), mat); base.position.y = 0.0; g.add(base);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.93, radius, 0.04, 48), mat); top.position.y = 0.07; g.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, radius * 0.025, 8, 64), new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 1.4, roughness: 0.3 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.092; g.add(ring);
  const halo = new THREE.Mesh(new THREE.RingGeometry(radius * 0.6, radius * 0.86, 64), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.094; g.add(halo);
  g.userData = { ring, halo }; return g;
}
