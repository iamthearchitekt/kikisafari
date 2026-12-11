// Elemental auras for Kikis in the catch scene (owner: "can we add elemental shader effects to each Kiki? like an orange
// glow to the fire Kiki etc., just in the capture scenes"). Each element: a soft glow behind Kiki in its colour (drawn at
// Kiki's middle, so the body hides the front of it and it only shows round the edges), a rim of the same light on Kiki's
// outline, and its own little particles drifting round its sides and back (never across its face):
//   Ember: little flames · Water: bubbles · Leaf: leaves and pollen · Spark: zigzag crackles · Stone: rock chips · Moon: crescents and stars.
// The aura is added to Kiki's root, so it grows and shrinks with Kiki (in Kiki's own units: about 2.4 tall, 2.2 wide).
import * as THREE from '../vendor/three.module.min.js';
import { BODY_H, lightOnly, pointLayer, elementShape, kikiToon, leafGeometry } from './art.js';

const LOOK = {
  Ember: { glow: 0xff6a1a, rim: [1.0, 0.45, 0.12], cols: [0xffd23f, 0xff8a1f, 0xff4d1a], n: 26, size: 0.034, kind: 'rise', speed: [1.1, 1.9] },
  Water: { glow: 0x2f9bf0, rim: [0.35, 0.7, 1.0], cols: [0xbfeaff, 0x7fd0ff, 0xffffff], n: 18, size: 0.045, kind: 'bubble', speed: [0.45, 0.8] },
  Leaf: { glow: 0x46c23a, rim: [0.45, 0.95, 0.4], cols: [0x9fe85a, 0x5fc94a, 0xd6ff8a], n: 16, size: 0.04, kind: 'drift', speed: [0.25, 0.45] },
  Spark: { glow: 0xffc21a, rim: [1.0, 0.85, 0.25], cols: [0xffffff, 0xfff27a, 0xffd23f], n: 22, size: 0.032, kind: 'crackle', speed: [0, 0] },
  Stone: { glow: 0xd9a35a, rim: [0.95, 0.72, 0.42], cols: [0xe8c48a, 0xc9a06a, 0xfff0d0], n: 22, size: 0.022, kind: 'grit', speed: [0.15, 0.35] },
  Moon: { glow: 0x8c4dff, rim: [0.66, 0.45, 1.0], cols: [0xd9b8ff, 0xa97bff, 0xffffff], n: 22, size: 0.032, kind: 'orbit', speed: [0.35, 0.6] },
};
// Each Kiki's own particles where its element's don't fit it (owner: "make sure Kikis have the correct elemental
// animation, a Flurry Kiki should have snowflakes not bubbles; audit the Kikis to make sure their animations make sense").
// By species: kind (how the particles move), cols (their colours), and what else floats round it (swarm: 3D leaves,
// petals or pine needles; rocks: rising stones, or crystals). Kikis not here keep their element's.
const SNOW = { kind: 'snow', cols: [0xffffff, 0xe8f8ff, 0xbfe8ff], glow: 0x7fd0ff, rim: [0.6, 0.85, 1.0], speed: [0.2, 0.38] };
const NEEDLES = { cols: [0x5fc46a, 0x3fa05a, 0x7fd47a, 0x4fae5a], needle: true };
const OAK = { cols: [0x8fbf3a, 0xd9a03a, 0xb5562a, 0x6f9a30] }, BLOSSOM = { cols: [0xffc4e4, 0xffffff, 0xff9ad5, 0x9fe85a] }, PETALS = { cols: [0xffc4e4, 0xffffff, 0xff9ad5] };
const SPORES = { kind: 'spore', cols: [0xff9ad5, 0x7fe8ff, 0xd9b8ff], speed: [0.15, 0.3] };
const WITCHY = { kind: 'orbit', cols: [0x9fe85a, 0xa97bff, 0xd6ff8a] };
const SANDY = { kind: 'sand', cols: [0xfff0c8, 0xf0dcb0, 0xe8c890], speed: [0.5, 0.9], n: 30 };
const FIREFLY = { kind: 'firefly', cols: [0xd6ff5a, 0xfff27a, 0xe8ff8a], speed: [0.1, 0.2], n: 26 };
const THEMES = {
  flurry: SNOW, frosty: SNOW,                                                   // snowflakes drifting down, ice glints
  lily: { kind: 'bubble', n: 10, swarm: PETALS }, lotus: { kind: 'bubble', n: 10, swarm: PETALS }, // petals on the air, a few bubbles
  rainbow: { kind: 'bubble', cols: [0xff6b6b, 0xffd23f, 0x5fd34b, 0x36b6ff, 0xa97bff] }, // rainbow bubbles
  pine: { kind: 'drift', swarm: NEEDLES }, 'elder-pine': { kind: 'drift', swarm: NEEDLES }, // pine needles
  evergreen: { ...SNOW, n: 14, glow: 0x46c23a, rim: [0.45, 0.95, 0.4], swarm: NEEDLES }, // a snowy fir: needles and snow
  bloom: { kind: 'drift', swarm: BLOSSOM }, orchard: { kind: 'drift', swarm: BLOSSOM }, // blossom petals and leaves
  acorn: { kind: 'drift', swarm: OAK }, oak: { kind: 'drift', swarm: OAK },     // oak leaves, autumn colours
  marshmallow: { kind: 'smoke', cols: [0xfff6ea, 0xf0e4d4, 0xfbeedd], extraCols: [0xffb000, 0xffd27a], speed: [0.25, 0.4], n: 26 }, // toasty wisps, a few embers
  campfire: { kind: 'smoke', cols: [0xdcd6cf, 0xc2b9b0, 0xd0c8be], extraCols: [0xff8a1f, 0xffd23f], speed: [0.3, 0.5], n: 26 }, // campfire smoke and embers
  sunburst: { kind: 'sunmotes', cols: [0xffd23f, 0xfff27a, 0xffb000], glow: 0xffb000, rim: [1.0, 0.8, 0.3], speed: [0.12, 0.25] }, // sunlight motes
  thunderhead: { kind: 'storm' },                                               // crackles and rain
  firefly: FIREFLY, lantern: { ...FIREFLY, cols: [0xff6bd5, 0x36b6ff, 0xfff27a, 0x7fe05a] }, // fireflies (disco ones for Dottie)
  fuzz: { kind: 'orbit', pair: ['star', 'dot'], cols: [0xffffff, 0xd9e8ff, 0xfff27a], speed: [0.8, 1.2] }, // Comet: shooting-star sparkles
  frizz: { kind: 'confetti', cols: [0xff6b6b, 0xffd23f, 0x5fd34b, 0x36b6ff, 0xff9ad5, 0xa97bff], speed: [0.25, 0.45], n: 32 }, // Coco: confetti
  aurora: { kind: 'wave', cols: [0x7fffd4, 0xc07aff, 0x7fd0ff, 0x9fffb0], glow: 0x3fd9b0, rim: [0.45, 1.0, 0.85], speed: [0.25, 0.4] }, // aurora light
  crystal: { kind: 'grit', rocks: { crystal: true, cols: [0xd9b8ff, 0xa97bff, 0x9fe8ff, 0xffffff] } }, // crystal shards
  sandy: SANDY, sandcastle: SANDY,                                              // swirling sand
  summit: { ...SNOW, n: 14, glow: 0xd9a35a, rim: [0.95, 0.72, 0.42], rocks: {} }, // a snowy peak: stones and snow
  shroom: SPORES, glowcap: SPORES,                                              // glowing spores
  hoot: WITCHY, nightwing: WITCHY,                                              // witchy stars and crescents
  'golden-spiral': { kind: 'orbit', cols: [0xffd23f, 0xffe27a, 0xffffff], glow: 0xffb000, rim: [1.0, 0.8, 0.35] }, // gold star dust
};
// each kind's two shapes: [main, extra] (leaves and rock chips are pictures; the rest are light)
const PAIRS = { rise: ['flame', 'dot'], bubble: ['bubble', 'star'], drift: ['leaf', 'dot'], crackle: ['bolt', 'star'], grit: ['shard', 'star'], orbit: ['star', 'moon'],
  snow: ['snowflake', 'star'], spore: ['dot', 'star'], smoke: ['puff', 'dot'], sunmotes: ['dot', 'star'], storm: ['bolt', 'drop'], firefly: ['dot', 'dot'],
  confetti: ['shard', 'star'], wave: ['dot', 'star'], sand: ['shard', 'star'] };
/** The shapes a Kiki's aura is made of, for the effects that use its particles (the catch's portal swirl): like ELEMENT_FX. */
export function auraShapes(sp, element) {
  const L = { ...LOOK[element] || LOOK.Leaf, ...THEMES[sp] || {} }, [main, extra] = L.pair || PAIRS[L.kind];
  const cols = L.swarm ? L.swarm.cols : L.rocks && L.rocks.cols ? L.rocks.cols : L.cols;
  return { main: L.swarm ? 'leaf' : L.rocks ? 'shard' : main, cols, extra: L.swarm || L.rocks ? main : extra, extraCols: L.extraCols || (L.swarm || L.rocks ? L.cols : [0xffffff]), extraSize: 0.7 };
}
let glowTex = null;
const HOT = new THREE.Color(0xfff2b0), COOL = new THREE.Color(0xb3200a);
const tex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- weight (owner: "floating leaves", "rising gravel and stone", "give these animations some weight") ----------
// Leaf and Stone Kikis get real little 3D things round them, lit like the Kiki, drawn in one go each (instanced):
// Everything keeps to the far side and the edges of the Kiki as you see it, never across it: in a catch it faces you,
// so that is round its back; in a battle your own Kiki has its back to you, so there it is round its front. (view: the
// direction to the camera, in the Kiki's own space, updated as it is drawn.)
const back = view => Math.atan2(-view.z, -view.x);
const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r * 0.9];
let _leafGeo = null, _leafMat = null, _rockGeo = null, _rockMat = null, _crystalGeo = null, _crystalMat = null;
const _o = new THREE.Object3D(), _col = new THREE.Color();
/** Floating leaves: each drifts back and forth round the Kiki's back on the air, rising and settling, rocking from side
 *  to side like a falling leaf (lifting a little at the end of each swing), and now and then flipping right over. */
let _needleGeo = null;
function leafSwarm(g, L, calm, view) {
  _leafGeo ||= (() => { const geo = leafGeometry(0.5, 0.8, 0xffffff, 0xf4ffe0, true, 0.6); geo.translate(0, 0, -0.5); return geo; })();
  if (L.needle) _needleGeo ||= (() => { const geo = leafGeometry(0.15, 0.5, 0xffffff, 0xf0ffe8, false, 0.5); geo.translate(0, 0, -0.5); geo.scale(1, 1, 1.3); return geo; })(); // (pine needles: long and narrow)
  _leafMat ||= kikiToon({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }, 0.15);
  const N = L.needle ? 16 : 12, mesh = new THREE.InstancedMesh(L.needle ? _needleGeo : _leafGeo, _leafMat, N); mesh.frustumCulled = false; mesh.userData.noVortex = true; g.add(mesh);
  const Q = []; for (let i = 0; i < N; i++) { Q.push({ u: Math.random() * 6.28, w: 0.18 + Math.random() * 0.16, side: i % 2 ? 1 : -1, span: 0.45 + Math.random() * 0.35, r: 1.35 + Math.random() * 0.55, y0: 0.35 + Math.random() * 2.3, f: 0.8 + Math.random() * 0.5, ph: Math.random() * 6.28,
    s: 0.42 + Math.random() * 0.16, next: 1 + Math.random() * 8, flip: -1 }); mesh.setColorAt(i, _col.setHex(L.cols[i % L.cols.length])); }
  return (dt, t) => {
    for (let i = 0; i < N; i++) { const q = Q[i];
      q.u += dt * calm * q.w; const rock = Math.sin(t * 2.2 * q.f + q.ph), a = back(view) + q.side * (1.3 + Math.sin(q.u) * q.span), [x, z] = at(a, q.r + rock * 0.12); // (drifting to and fro by its side)
      if (t > q.next && q.flip < 0) { q.flip = 0; q.next = t + 5 + Math.random() * 7; }
      let over = 0; if (q.flip >= 0) { q.flip += dt * calm / 0.9; const k = Math.min(1, q.flip); over = Math.PI * 2 * k * k * (3 - 2 * k); if (q.flip >= 1) q.flip = -1; }
      _o.position.set(x, q.y0 + Math.sin(t * 0.45 + q.ph) * 0.35 + 0.08 * rock * rock, z);
      _o.rotation.set(-0.3 + 0.25 * Math.sin(t * 1.3 + q.ph), a + Math.PI / 2 + 0.3 * Math.sin(t * 0.7 + q.ph), rock * 0.8 + over, 'YXZ'); _o.scale.setScalar(q.s); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix); }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
/** Rising gravel and stones: each rests on the ground, then slowly lifts (slow to start, like something heavy), turning
 *  as it rises, hovers and bobs, then drops back down with a thud and a little bounce, kicking up a puff of dust. */
function rockLift(g, L, calm, view) {
  _rockGeo ||= (() => { const geo = new THREE.IcosahedronGeometry(1, 0), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const j = 0.72 + 0.5 * Math.abs(Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7)); p.setXYZ(i, v.x * j, v.y * j * 0.8, v.z * j); } // (the same corner always moves the same way: no cracks)
    geo.computeVertexNormals(); return geo; })();
  _rockMat ||= kikiToon({ color: 0xffffff, flatShading: true }, 0.12);
  if (L.crystal) { _crystalGeo ||= (() => { const geo = new THREE.OctahedronGeometry(1, 0); geo.scale(0.55, 1.25, 0.55); return geo; })(); _crystalMat ||= kikiToon({ color: 0xffffff, flatShading: true, emissive: 0x3a2266 }, 0.5); } // (crystal shards: long, faceted, glowing a little)
  const N = 19, mesh = new THREE.InstancedMesh(L.crystal ? _crystalGeo : _rockGeo, L.crystal ? _crystalMat : _rockMat, N); mesh.frustumCulled = false; mesh.userData.noVortex = true; g.add(mesh);
  const tones = L.crystal ? L.cols : [0xc9b08a, 0xa8916e, 0xd9c4a0, 0x8f7c62, ...L.cols], Q = [], puffs = [];
  const rest = q => { q.state = 0; q.t = 0; q.wait = 0.6 + Math.random() * 2.8; const a = back(view) + (Math.random() < 0.5 ? -1 : 1) * (0.85 + Math.random() * 1.05); [q.x, q.z] = at(a, 1.2 + Math.random() * 0.7); q.y = q.s * 0.55; };
  for (let i = 0; i < N; i++) { const big = i < 5, q = { s: big ? 0.2 + Math.random() * 0.12 : 0.07 + Math.random() * 0.05, big, rx: Math.random() * 6, ry: Math.random() * 6, spin: (big ? 0.5 : 1.6) * (0.5 + Math.random()) };
    rest(q); q.wait = Math.random() * 3; if (i % 2) { q.state = 1; q.t = Math.random() * 2; q.hy = 1; } Q.push(q); mesh.setColorAt(i, _col.setHex(tones[i % tones.length])); }
  const puff = (x, z, big) => puffs.push({ x, z, k: 0, n: big ? 7 : 4, big });
  return (dt, t, dust, H) => {
    for (let i = 0; i < N; i++) { const q = Q[i], d = dt * calm; q.t += d;
      if (q.state === 0) { q.y = q.s * 0.55; if (q.t > q.wait) { q.state = 1; q.t = 0; q.dur = (q.big ? 3 : 2) + Math.random() * 1.2; q.y0 = q.y; q.hy = (q.big ? 0.7 : 0.9) + Math.random() * (q.big ? 1.5 : 1.9); puff(q.x, q.z, q.big); } }
      else if (q.state === 1) { const k = Math.min(1, q.t / (q.dur || 2.5)), e = k * k * (3 - 2 * k); q.y = (q.y0 || q.s * 0.55) + ((q.hy || 1) - (q.y0 || q.s * 0.55)) * e; q.rx += q.spin * d * (0.3 + e); q.ry += q.spin * 0.7 * d * (0.3 + e);
        if (k >= 1) { q.state = 2; q.t = 0; q.hold = 0.8 + Math.random() * 1.6; } }
      else if (q.state === 2) { q.y = q.hy + 0.06 * Math.sin(q.t * 2.4); q.rx += q.spin * d; q.ry += q.spin * 0.7 * d; if (q.t > q.hold) { q.state = 3; q.vy = 0.4; } }
      else { q.vy -= 26 * d; q.y += q.vy * d; q.rx += q.spin * d; const floor = q.s * 0.55;
        if (q.y <= floor) { q.y = floor; if (q.vy < -2.2) { q.vy = -q.vy * 0.22; puff(q.x, q.z, q.big); } else { const x = q.x, z = q.z; rest(q); q.x = x; q.z = z; } } }
      const wob = q.state === 1 || q.state === 2 ? 0.03 * Math.sin(t * 3 + i) : 0;
      _o.position.set(q.x + wob, q.y, q.z); _o.rotation.set(q.rx, q.ry, 0); _o.scale.setScalar(q.s); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix); }
    mesh.instanceMatrix.needsUpdate = true;
    // the dust: soft motes spreading out low and fading
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.k += dt / 0.9; if (p.k >= 1) { puffs.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - p.k, 2); for (let j = 0; j < p.n; j++) { const a = j / p.n * 6.28 + i; _col.setHex(0xcbb595);
        dust.write(n++, p.x + Math.cos(a) * e * (p.big ? 0.4 : 0.25), 0.06 + e * 0.22, p.z + Math.sin(a) * e * (p.big ? 0.4 : 0.25), _col, (p.big ? 0.22 : 0.14) * (0.6 + e) * H, 0.55 * (1 - p.k), 0); } }
    dust.done(n);
  };
}

/** Add an element's aura to a Kiki (its root group), in that Kiki's own way (sp: its species; THEMES). Returns
 *  { update(dt, t), set visible }. */
export function addAura(kiki, element, reduced = false, sp = null) {
  const L = { ...LOOK[element] || LOOK.Leaf, ...THEMES[sp] || {} }, g = new THREE.Group(); g.name = 'aura';
  glowTex ||= tex([[0, 'rgba(255,255,255,.9)'], [0.35, 'rgba(255,255,255,.45)'], [0.7, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  const mid = BODY_H * 0.47;
  // the glow behind
  // (a flat sheet of light turned to face the camera, fading out as it nears the ground: a plain sprite was sliced off by
  // the ground in front of Kiki in a hard line at its feet; owner: "the glow has a hard cut off facing the player")
  const hu = { map: { value: glowTex }, color: { value: new THREE.Color(L.glow) }, opacity: { value: 0.8 }, ground: { value: 0 }, fade: { value: 0.3 } };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lightOnly(new THREE.ShaderMaterial({ uniforms: hu, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; varying float vY; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 color; uniform float opacity, ground, fade; varying vec2 vUv; varying float vY; void main(){ vec4 t = texture2D(map, vUv); vec3 c = clamp(color * t.rgb * t.a * opacity * smoothstep(ground, ground + fade, vY), 0., 1.); gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }' })));
  halo.position.y = mid; halo.scale.setScalar(5.2); halo.renderOrder = -1; halo.userData.noVortex = true; g.add(halo); // (left as it is when a battle's defeat twists the Kiki)
  const hq = new THREE.Quaternion(), hv = new THREE.Vector3(), hs = new THREE.Vector3();
  const view = { x: 0, z: 1 }, _cp = new THREE.Vector3();
  halo.onBeforeRender = (r, sc, cam) => {
    g.worldToLocal(_cp.copy(cam.position)); const l = Math.hypot(_cp.x, _cp.z); if (l > 1e-3) { view.x = _cp.x / l; view.z = _cp.z / l; } // (where you are seeing it from)
    // face the camera, and know where the ground is (Kiki's feet) and how tall Kiki is, in the world
    g.getWorldQuaternion(hq); halo.quaternion.copy(hq.invert().multiply(cam.quaternion)); halo.updateMatrixWorld();
    kiki.getWorldPosition(hv); kiki.getWorldScale(hs); hu.ground.value = hv.y; hu.fade.value = BODY_H * 0.55 * hs.y;
  };
  // the rim on Kiki's own outline (its own copies of its materials, so other screens' Kikis are untouched)
  const rim = new THREE.Vector3(...L.rim), rimK = { value: 1.25 };
  kiki.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.isMeshToonMaterial || o.userData.noInk) return;
    const src = o.material, m = src.clone(), prev = src.onBeforeCompile, key = src.customProgramCacheKey.bind(src);
    m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.auraRim = { value: rim }; sh.uniforms.auraK = rimK;
      sh.fragmentShader = 'uniform vec3 auraRim; uniform float auraK;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += auraRim * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.6) * auraK;`); };
    m.customProgramCacheKey = () => key() + '|aura'; o.material = m;
  });
  // The particles (owner: "be elegant, whimsical and accurate"): each element's own, round Kiki's sides and back (never
  // across its face), sized by Kiki's height so they look the same in a catch and a battle:
  //   Ember: little flame-shaped embers rising and swaying, flickering as they cool from gold to red; tiny hot sparks
  //   Water: clear bubbles (a bright rim and a shine) wobbling up, swelling and popping into a glint at the top
  //   Leaf: little leaves tumbling in a gentle spiral, soft golden pollen glowing among them
  //   Spark: jagged zigzag crackles flashing close to the body, and quick white flashes
  //   Stone: little rock chips (light and dark faces) tumbling up, the odd sharp glint catching the light
  //   Moon: twinkling star dust slowly orbiting, and a few little crescent moons among it
  const n = Math.round(L.n * 1.5), P = [], kind = L.kind, high = kind === 'snow' || kind === 'confetti';
  const spawn = (i, fresh) => {
    // round the sides and back: never in front of the face (Kiki faces +z)
    let a; do { a = Math.random() * Math.PI * 2; } while (Math.cos(a) * view.x + Math.sin(a) * view.z > 0.45 && Math.random() < 0.9);
    const r = 1.05 + Math.random() * 0.45, base = new THREE.Color(L.cols[i % L.cols.length]);
    const low = kind === 'rise' || kind === 'bubble' || kind === 'grit' || kind === 'smoke' || kind === 'spore' || kind === 'sunmotes';
    const p = { a, r, x: Math.cos(a) * r, z: Math.sin(a) * r * 0.9 - 0.1, y: high ? (fresh ? Math.random() * (BODY_H + 0.6) : BODY_H * 0.75 + Math.random() * 0.9) : low ? (fresh ? Math.random() * BODY_H : 0.15 + Math.random() * 0.45) : kind === 'sand' ? 0.1 + Math.random() * 1.1 : 0.3 + Math.random() * (BODY_H - 0.2),
      v: L.speed[0] + Math.random() * (L.speed[1] - L.speed[0]), life: 0, max: kind === 'crackle' ? 0.1 + Math.random() * 0.16 : 1.6 + Math.random() * 1.8, ph: Math.random() * 6.28, base,
      wait: kind === 'crackle' ? Math.random() * 0.4 : 0, pollen: kind === 'drift' && i % 2 === 1, fleck: kind === 'grit' && i % 4 === 0, spark: kind === 'rise' && i % 3 === 0,
      moon: kind === 'orbit' && i % 4 === 0 && !L.pair, flash: (kind === 'crackle' || kind === 'storm') && i % 3 === 0, ember: kind === 'smoke' && i % 3 === 0, glint: (kind === 'snow' || kind === 'sand' || kind === 'sunmotes' || kind === 'spore' || kind === 'wave' || kind === 'confetti') && i % 5 === 0, s: 0.75 + Math.random() * 0.5, rot: Math.random() * 6.28, rv: (Math.random() - 0.5) * 3 };
    if (p.spark) { p.max = 0.5 + Math.random() * 0.4; p.v *= 2.2; } else if (kind === 'rise') p.max = 0.9 + Math.random() * 0.8;
    else if (kind === 'storm' && p.flash) { p.wait = 0; p.max = 0.5 + Math.random() * 0.3; p.y = BODY_H * 0.8 + Math.random() * 0.8; } // (raindrops from the cloud)
    else if (kind === 'crackle' || kind === 'storm') { p.max = 0.1 + Math.random() * 0.16; p.wait = Math.random() * 0.4; }
    else if (high || kind === 'smoke' || kind === 'firefly' || kind === 'wave') p.max = 2.6 + Math.random() * 2;
    if (fresh) p.life = Math.random() * p.max;
    P[i] = p;
  };
  for (let i = 0; i < n; i++) spawn(i, true);
  // each element's two shapes: [main, extra]; leaves and rock chips are solid pictures, the rest are light
  const pair = L.pair || PAIRS[kind];
  const solid = { leaf: true, shard: true, puff: true }, lay = pair.map(k => pointLayer(g, elementShape(k), n, { solid: !!solid[k] })), cnt = [0, 0];
  const calm = reduced ? 0.35 : 1, c = new THREE.Color(), ws = new THREE.Vector3();
  const leavesFloat = L.swarm ? leafSwarm(g, { ...L, ...L.swarm }, calm, view) : kind === 'drift' ? leafSwarm(g, L, calm, view) : null;
  const rocks = L.rocks ? rockLift(g, { ...L, ...L.rocks }, calm, view) : kind === 'grit' ? rockLift(g, L, calm, view) : null;
  const dust = rocks ? pointLayer(g, elementShape('dot'), 64, { solid: true }) : null;
  kiki.add(g);
  return {
    group: g,
    set visible(v) { g.visible = v; rimK.value = v ? 1.25 : 0; },
    update(dt, t) {
      hu.opacity.value = 0.72 + 0.18 * Math.sin(t * (L.kind === 'crackle' || L.kind === 'storm' ? 7 : 2.2)) + (L.kind === 'rise' ? 0.06 * Math.sin(t * 13) : 0); // (fire flickers)
      halo.scale.setScalar(5.2 * (1 + 0.05 * Math.sin(t * 1.7)));
      kiki.getWorldScale(ws); const H = BODY_H * ws.y; // (Kiki's height in the world: the particles' sizes follow it)
      if (leavesFloat) leavesFloat(dt, t); if (rocks) rocks(dt, t, dust, H);
      cnt[0] = cnt[1] = 0;
      for (let i = 0; i < n; i++) {
        const p = P[i];
        if (p.wait > 0) { p.wait -= dt; continue; }
        p.life += dt * calm; if (p.life > p.max) { spawn(i, false); continue; }
        // size is a share of Kiki's height
        const k = p.life / p.max; let fade = Math.sin(k * Math.PI), size = 0.1, spin = 0, li = 0; c.copy(p.base);
        switch (kind) {
          case 'rise': // a flame-shaped ember: up on the heat, swaying, flickering, cooling as it goes; or a tiny hot spark
            p.y += p.v * dt * calm; p.x += Math.sin(t * 3 + p.ph) * 0.22 * dt; p.z += Math.cos(t * 2.6 + p.ph) * 0.1 * dt;
            if (p.spark) { li = 1; c.setHex(0xfff6c8); size = 0.055; fade = 1 - k; }
            else { c.copy(HOT).lerp(p.base, Math.min(1, k * 1.6)).lerp(COOL, Math.max(0, k * 3 - 2)); size = 0.12 * (1 - 0.35 * k); fade = (1 - Math.pow(k, 2)) * (0.75 + 0.25 * Math.sin(t * 22 + p.ph * 7)); spin = 0.25 * Math.sin(t * 5 + p.ph); }
            break;
          case 'bubble': // a bubble wobbling up, then a pop: it swells, then a glint
            p.y += p.v * dt * calm; p.x += Math.sin(t * 2 + p.ph) * 0.12 * dt;
            if (k > 0.86) { const q = (k - 0.86) / 0.14; if (q < 0.5) { size = 0.12 * (1 + q * 0.9); fade = 1 - q * 2; } else { li = 1; c.setHex(0xffffff); size = 0.1 * (1.4 - q); fade = (1 - q) * 2; spin = t * 3; } }
            else { size = 0.12 * (0.9 + 0.1 * Math.sin(t * 6 + p.ph)) * (0.6 + 0.4 * Math.min(1, k * 4)); fade = Math.min(1, k * 6) * 0.95; }
            break;
          case 'drift': // a leaf tumbling round in a gentle spiral; or a grain of pollen glowing
            p.a += 0.25 * dt * calm; p.y += Math.sin(t * 0.9 + p.ph) * 0.15 * dt - 0.04 * dt; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1;
            if (p.pollen) { li = 1; c.setHex(0xfff0a0); size = 0.07; fade *= 0.55 + 0.45 * Math.abs(Math.sin(t * 4 + p.ph * 3)); }
            else continue; // (the leaves themselves are 3D now: leafSwarm)
            break;
          case 'crackle': // a jagged crackle of electricity close to the body, flashing on and off; or a quick white flash
            if (p.flash) { li = 1; c.setHex(0xffffff); size = 0.09 * (0.7 + Math.random() * 0.5); spin = p.rot; fade = Math.random() < 0.7 ? 1 : 0.3; }
            else { c.setHex(Math.random() < 0.5 ? 0xffffff : 0xfff27a); size = 0.17 * p.s; spin = p.rot; fade = Math.random() < 0.75 ? 1 : 0.2; }
            break;
          case 'grit': // a rock chip tumbling up; now and then a sharp glint catching the light
            p.y += p.v * dt * calm * 0.5; p.x += Math.sin(t + p.ph) * 0.08 * dt;
            if (p.fleck) { li = 1; c.setHex(0xfff8e0); size = 0.1; fade *= Math.pow(Math.abs(Math.sin(t * 2.2 + p.ph * 5)), 6); spin = t; }
            else continue; // (the stones themselves are 3D now: rockLift)
            break;
          case 'snow': // a snowflake drifting down, swaying and turning; or an icy glint
            p.y -= p.v * dt * calm; p.x += Math.sin(t * 0.9 + p.ph) * 0.18 * dt; p.z += Math.cos(t * 0.7 + p.ph) * 0.08 * dt;
            if (p.glint) { li = 1; c.setHex(0xffffff); size = 0.07; fade *= Math.pow(Math.abs(Math.sin(t * 2.6 + p.ph * 5)), 4); spin = t; }
            else { size = 0.085; spin = p.rot + t * p.rv * 0.4; fade = Math.min(1, fade * 1.5) * (p.y < 0.15 ? p.y / 0.15 : 1); }
            break;
          case 'spore': // a glowing spore floating slowly up; or a little twinkle
            p.y += p.v * dt * calm; p.x += Math.sin(t * 1.1 + p.ph) * 0.12 * dt;
            if (p.glint) { li = 1; size = 0.06; fade *= 0.5 + 0.5 * Math.abs(Math.sin(t * 4 + p.ph)); spin = t; } else { size = 0.07; fade *= 0.6 + 0.4 * Math.sin(t * 2.2 + p.ph * 3); }
            break;
          case 'smoke': // a soft wisp of smoke rising, spreading and thinning; or an ember
            p.y += p.v * dt * calm; p.x += Math.sin(t * 0.8 + p.ph) * 0.15 * dt;
            if (p.ember) { li = 1; c.setHex((L.extraCols || [0xffb000])[i % (L.extraCols || [1]).length]); size = 0.045; fade = (1 - k) * (0.6 + 0.4 * Math.sin(t * 18 + p.ph * 5)); p.y += p.v * dt * calm; }
            else { size = 0.16 + 0.26 * k; fade = 0.8 * Math.sin(k * Math.PI); spin = p.rot + t * 0.3; }
            break;
          case 'sunmotes': // a mote of sunlight drifting up, shimmering; or a sun glint
            p.y += p.v * dt * calm; p.x += Math.sin(t * 0.6 + p.ph) * 0.1 * dt;
            if (p.glint) { li = 1; c.setHex(0xffffff); size = 0.09; fade *= Math.pow(Math.abs(Math.sin(t * 2 + p.ph * 5)), 3); spin = t * 0.5; } else { size = 0.075; fade *= 0.55 + 0.45 * Math.sin(t * 3 + p.ph * 2); }
            break;
          case 'storm': // a crackle of lightning; or a raindrop falling from the cloud
            if (p.flash) { li = 1; c.setHex(0xbfe8ff); size = 0.07; p.y -= 2.6 * dt * calm; fade = p.y < 0.1 ? 0 : 0.85; }
            else { c.setHex(Math.random() < 0.5 ? 0xffffff : 0xfff27a); size = 0.17 * p.s; spin = p.rot; fade = Math.random() < 0.75 ? 1 : 0.2; }
            break;
          case 'firefly': // a firefly wandering slowly, glowing on and off
            p.a += Math.sin(t * 0.4 + p.ph) * 0.2 * dt; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; p.y += Math.sin(t * 0.7 + p.ph * 2) * 0.12 * dt;
            li = i % 2; size = li ? 0.065 : 0.1; fade = Math.min(1, fade * 2) * (0.15 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + p.ph * 3), 1.5)); // (blinking, mostly on)
            break;
          case 'confetti': // a bit of confetti fluttering down, tumbling; or a sparkle
            p.y -= p.v * dt * calm; p.x += Math.sin(t * 2.4 + p.ph) * 0.25 * dt;
            if (p.glint) { li = 1; c.setHex(0xffffff); size = 0.07; fade *= Math.abs(Math.sin(t * 5 + p.ph)); spin = t; } else { size = 0.055; spin = p.rot + t * p.rv * 2; fade *= p.y < 0.15 ? p.y / 0.15 : 1; }
            break;
          case 'wave': // aurora light: soft motes rising and falling in slow waves as they go round; or a star
            p.a += p.v * 0.5 * dt * calm; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; p.y = 0.6 + (BODY_H - 0.4) * (0.5 + 0.5 * Math.sin(p.a * 2 + t * 0.6 + p.ph));
            if (p.glint) { li = 1; c.setHex(0xffffff); size = 0.06; fade *= Math.abs(Math.sin(t * 3 + p.ph)); spin = t; } else { size = 0.1; fade *= 0.55 + 0.45 * Math.sin(t * 1.4 + p.ph); }
            break;
          case 'sand': // grains of sand swirling round low and fast; or a glint
            p.a += p.v * dt * calm; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; p.y += Math.sin(t * 1.6 + p.ph) * 0.2 * dt;
            if (p.glint) { li = 1; c.setHex(0xfff8e0); size = 0.07; fade *= Math.pow(Math.abs(Math.sin(t * 2.4 + p.ph * 5)), 4); spin = t; } else { size = 0.055; spin = p.rot + t * 4; }
            break;
          case 'orbit': // star dust going round, twinkling; and a few little crescent moons
            p.a += p.v * dt * calm; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; p.y += Math.sin(t * 1.3 + p.ph) * 0.1 * dt;
            if (p.moon) { li = 1; size = 0.12; fade *= 0.9; spin = 0.3 * Math.sin(t * 0.8 + p.ph); }
            else { size = 0.08; fade *= 0.35 + 0.65 * Math.abs(Math.sin(t * 3.4 + p.ph * 4)); spin = t * 0.6 + p.ph; }
            break;
        }
        // (round the front, fade out so nothing crosses the face)
        const near = p.x * view.x + p.z * view.z, side = Math.abs(p.x * view.z - p.z * view.x), front = Math.max(0, near) / 1.2; fade *= 1 - Math.min(1, front * front * 1.6) * (side < 0.7 ? 1 : 0.3);
        if (fade <= 0.01) continue;
        lay[li].write(cnt[li]++, p.x, p.y, p.z, c, size * p.s * H * 1.7, fade, spin);
      }
      lay[0].done(cnt[0]); lay[1].done(cnt[1]);
    },
  };
}
