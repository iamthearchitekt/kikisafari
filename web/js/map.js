// The street map: your real streets from OpenStreetMap in the sticker style (ported from the Unity project's
// StreetMapGeometry), with you, the Kikis, supply stops and Rune Circles. Drag to turn, pinch or scroll to zoom,
// tap anything within reach (core.js ACTION, 52 m). Map data © OpenStreetMap contributors.
import * as THREE from '../vendor/three.module.min.js';
import * as C from './core.js';
import { roadHalf, insideShape } from './osm.js';
import { makeKiki, KikiMotion, makeRuneStone, makeCircle, makeExplorer, makeRustle, lookOf, dropShapes } from './art.js';
import { STOP_COOLDOWN } from './rules.js';
import { reducedMotion, view } from './services.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

const DAY = { park: 0x8fd45e, woods: 0x4fa046, grass: 0xa6dc74, water: 0x45d6e6, casing: 0xb9bedd, road: 0xffffff, main: 0xffe58a, path: 0xf3dfa8, rail: 0x6b6f8c, roof: 0xf4ecff, wall: 0xcfc4ea, land: 0xe9f3d6 };
const NIGHT = { park: 0x2e5a63, woods: 0x22434f, grass: 0x34636b, water: 0x2e4c8c, casing: 0x1c2350, road: 0x5a5f9a, main: 0x8b6fd8, path: 0x4a4f7a, rail: 0x14183a, roof: 0x6b5fa8, wall: 0x463d7a, land: 0x22304f };
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary']);
// shapes every map thing of a kind uses (made once; marked shared so freeing a thing leaves them alone)
const share = g => { g.userData.shared = true; return g; };
const SHARED = { disc: share(new THREE.PlaneGeometry(1, 1)), hit: share(new THREE.SphereGeometry(8, 8, 6)), hitBig: share(new THREE.SphereGeometry(9, 8, 6)), hidden: new THREE.MeshBasicMaterial({ visible: false }) };
// Wild Kikis stand on a soft shadow in a faint glow of their rarity's colour (owner: the solid rings under them made the
// map look cheap next to Pokémon GO). Two soft round textures, made once.
const softTex = (() => { const made = {}; return kind => {
  if (made[kind]) return made[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  if (kind === 'shadow') { g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(0.45, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
  else { g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(0.5, 'rgba(255,255,255,.22)'); g.addColorStop(0.8, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (made[kind] = t);
}; })();
// Ground texture (owner-approved preview #2): a soft, large mottling and a fine speckle across grass, parks, woods and
// water, worked out in world space, so they read as surfaces rather than flat paint. Streets stay clean.
const GRAIN_FS = `float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(gH(i), gH(i+vec2(1,0)), f.x), mix(gH(i+vec2(0,1)), gH(i+vec2(1,1)), f.x), f.y); }`;
function grained(m, k) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec2 vGrain;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvGrain = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = 'varying vec2 vGrain;\n' + GRAIN_FS + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gBig = gN(vGrain / 55.) * .6 + gN(vGrain / 17.) * .4, gFine = gN(vGrain * 1.3);
      diffuseColor.rgb *= ${(1 - k * 0.5).toFixed(3)} + ${k.toFixed(3)} * gBig + ${(k * 0.25).toFixed(3)} * (gFine - .5);`);
  };
  m.customProgramCacheKey = () => 'grain' + k;
  return m;
}
const softDisc = (kind, size, color, opacity, y) => {
  const m = new THREE.Mesh(SHARED.disc, new THREE.MeshBasicMaterial({ map: softTex(kind), color, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(size); m.position.y = y; m.renderOrder = -3; return m;
};

class Layer {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, color, cb = color, cc = color) { // one colour, or one per corner (for soft shading)
    [[a, color], [b, cb], [c, cc]].forEach(([p, col]) => { const k = col instanceof THREE.Color ? col : new THREE.Color(col); this.pos.push(p[0], p[1], p[2]); this.col.push(k.r, k.g, k.b); });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals(); return g;
  }
}

function flat(layer, pts, y, color, holes = []) {
  const ring = openRing(pts); if (ring.length < 3) return;
  const hs = holes.map(openRing).filter(h => h.length >= 3), all = [ring, ...hs].flat(), v2 = r => r.map(p => new THREE.Vector2(p.x, p.z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(ring), hs.map(v2))) layer.tri([all[a].x, y, all[a].z], [all[b].x, y, all[b].z], [all[c].x, y, all[c].z], color);
}
function ribbon(layer, pts, width, y, color) {
  const n = pts.length; if (n < 2) return; const hw = width / 2, L = [], R = [];
  const dir = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (let i = 0; i < n; i++) {
    const d0 = i > 0 ? dir(pts[i - 1], pts[i]) : dir(pts[i], pts[i + 1]), d1 = i < n - 1 ? dir(pts[i], pts[i + 1]) : d0;
    let nx = -(d0[1] + d1[1]), nz = d0[0] + d1[0], l = Math.hypot(nx, nz); if (l < 1e-6) { nx = -d0[1]; nz = d0[0]; l = 1; } nx /= l; nz /= l;
    const sc = hw / Math.max(0.5, nx * -d0[1] + nz * d0[0]), ext = (i === 0 ? -1 : i === n - 1 ? 1 : 0) * hw * 0.5, dd = i === 0 ? d0 : d1;
    const px = pts[i].x + dd[0] * ext, pz = pts[i].z + dd[1] * ext;
    L.push([px + nx * sc, y, pz + nz * sc]); R.push([px - nx * sc, y, pz - nz * sc]);
  }
  for (let i = 0; i < n - 1; i++) { layer.tri(L[i], R[i], L[i + 1], color); layer.tri(R[i], R[i + 1], L[i + 1], color); }
}
const openRing = pts => { const r = pts.slice(); if (r.length > 1 && r[0].x === r[r.length - 1].x && r[0].z === r[r.length - 1].z) r.pop(); return r; };
/** A footprint pulled in by d metres all round (so neighbouring buildings never share a wall in the same place). */
function inset(ring, d) {
  let A = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; A += p.x * q.z - q.x * p.z; }
  const s = A > 0 ? 1 : -1, n = ring.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i - 1 + n) % n], p = ring[i], p1 = ring[(i + 1) % n];
    const e1x = p.x - p0.x, e1z = p.z - p0.z, l1 = Math.hypot(e1x, e1z) || 1, e2x = p1.x - p.x, e2z = p1.z - p.z, l2 = Math.hypot(e2x, e2z) || 1;
    const n1x = -e1z / l1 * s, n1z = e1x / l1 * s, n2x = -e2z / l2 * s, n2z = e2x / l2 * s; // inward normals
    let bx = n1x + n2x, bz = n1z + n2z; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    const k = d / Math.max(0.35, bx * n1x + bz * n1z);
    out.push({ x: p.x + bx * k, z: p.z + bz * k });
  }
  return out;
}
function building(layer, pts, h, pal, holes = [], shadows = null) {
  let ring = openRing(pts); if (ring.length < 3) return;
  ring = inset(ring, 0.15);
  h += (Math.abs(Math.round(ring[0].x * 13.7 + ring[0].z * 5.3)) % 17) * 0.035; // each roof at its own height, never level with a neighbour's
  // each building a slightly different shade; walls darker at the foot (soft contact shadow) and lit by direction
  const vary = 0.94 + ((Math.abs(Math.round(ring[0].x * 7.13 + ring[0].z * 3.71)) % 13) / 13) * 0.12, wall = new THREE.Color(pal.wall).multiplyScalar(vary);
  // Walls in two bands that never overlap (overlapping faces flicker on phones): the wall itself, darker at the foot,
  // and a lighter band along the top edge. Courtyard walls get the same.
  const rimC = new THREE.Color(pal.roof).lerp(new THREE.Color(0xffffff), 0.3), band = Math.min(0.5, h * 0.12), split = h - band;
  for (const r of [ring, ...holes.map(openRing)]) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < 1e-6) continue;
    const shade = 0.8 + 0.2 * Math.abs(dz / l), top = wall.clone().multiplyScalar(shade), foot = top.clone().multiplyScalar(0.66), rim = rimC.clone().multiplyScalar(0.85 + 0.15 * shade);
    layer.tri([a.x, 0.06, a.z], [b.x, 0.06, b.z], [b.x, split, b.z], foot, foot, top); layer.tri([a.x, 0.06, a.z], [b.x, split, b.z], [a.x, split, a.z], foot, top, top);
    layer.tri([a.x, split, a.z], [b.x, split, b.z], [b.x, h, b.z], rim, rim, rim); layer.tri([a.x, split, a.z], [b.x, h, b.z], [a.x, h, a.z], rim, rim, rim);
  }
  flat(layer, ring, h, new THREE.Color(pal.roof).multiplyScalar(vary), holes);
  if (shadows) shadows.add(ring, h);
}
// Each building casts a soft shadow on the ground. Like a board game's drop shadows they always fall towards the lower
// right of the screen (so they're seen whichever way the map is turned, never hidden behind the building): the
// building's outline (its convex hull), slid along on the graphics chip (uDir, set as the map turns), so the shapes are
// built once. Kept light: one plain shape per building (a few triangles), its slide never longer than the building is
// wide so it always joins the building; one mesh per area, darkened once where shadows overlap (stencil).
const SHADOW_Y = 0.059;
function hull(pts) {
  const p = pts.slice().sort((a, b) => a.x - b.x || a.z - b.z), cross = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x), lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
class ShadowLayer {
  constructor() { this.pos = []; this.lift = []; this.idx = []; }
  add(ring, h) {
    const H = hull(ring), n = H.length; if (n < 3) return;
    let A = 0, P = 0; for (let i = 0; i < n; i++) { const a = H[i], b = H[(i + 1) % n]; A += a.x * b.z - b.x * a.z; P += Math.hypot(b.x - a.x, b.z - a.z); }
    const lift = Math.min(h, 4 * Math.abs(A / 2) / P), k = this.pos.length / 3; // (slide = lift × 0.5: at most about the building's width)
    for (const q of H) { this.pos.push(q.x, SHADOW_Y, q.z); this.lift.push(lift); }
    for (let i = 1; i < n - 1; i++) this.idx.push(k, k + i, k + i + 1);
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('aLift', new THREE.Float32BufferAttribute(this.lift, 1));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1)); return g;
  }
}
function shadowMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: 0x1a1048, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
  const dir = { value: new THREE.Vector2(0.25, 0.38) }; m.userData.dir = dir.value;
  m.onBeforeCompile = sh => {
    sh.uniforms.uDir = dir;
    sh.vertexShader = 'attribute float aLift;\nuniform vec2 uDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += aLift * uDir;');
  };
  m.customProgramCacheKey = () => 'mapShadow';
  return m;
}

// ---------- trees in parks and woods (premium part 2): stylised, board-game trees, all instanced ----------
// (owner-approved preview #2: full, soft canopies of a few overlapping lobes, darker underneath and sunlit on top, and
// tiered firs, smooth shaded, each with a soft shadow on the ground)
const TREE_GEO = (() => {
  const shade = (g, lo, hi, y0, y1) => { const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))), k = lo + (hi - lo) * t * t * (3 - 2 * t); c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const lobe = (x, y, z, r) => { const g = new THREE.IcosahedronGeometry(r, 2); g.translate(x, y, z); return g; };
  const round = mergeGeometries([lobe(0, 0, 0, 1), lobe(0.62, -0.18, 0.25, 0.72), lobe(-0.58, -0.12, -0.2, 0.74), lobe(0.05, 0.42, -0.35, 0.66), lobe(-0.2, -0.2, 0.62, 0.62)]);
  shade(round, 0.62, 1.12, -0.9, 1.1);
  const cone = mergeGeometries([[0, 1.0, 1.25], [0.55, 0.78, 1.0], [1.0, 0.52, 0.8]].map(([y, r, h]) => { const g = new THREE.ConeGeometry(r, h, 14, 1); g.translate(0, y + h / 2, 0); return g; }));
  shade(cone, 0.6, 1.15, 0, 1.9);
  const trunk = new THREE.CylinderGeometry(0.3, 0.5, 1, 9); shade(trunk, 0.72, 1, -0.5, 0.5);
  return { trunk, round, cone };
})();
function parkTrees(area, o, pal, avoid, night) {
  const spots = [];
  for (const f of area.features) {
    if (!f.poly || (f.kind !== 'park' && f.kind !== 'woods')) continue;
    let A = 0; for (let i = 0, j = f.local.length - 1; i < f.local.length; j = i++) A += (f.local[j].e + f.local[i].e) * (f.local[j].n - f.local[i].n); A = Math.abs(A / 2);
    const want = Math.min(f.kind === 'woods' ? 90 : 60, Math.floor(A / (f.kind === 'woods' ? 380 : 650))); let tries = 0, got = 0, seed = Math.abs(Math.round(f.minE * 3 + f.minN * 7));
    const rnd = () => { seed = (seed * 16807) % 2147483647 || 1; return seed / 2147483647; };
    while (got < want && tries++ < want * 12) {
      const p = { e: f.minE + rnd() * (f.maxE - f.minE), n: f.minN + rnd() * (f.maxN - f.minN) };
      if (!insideShape(f, p) || area.unsafe(C.fromLocal(area.origin, p.e, p.n)) || avoid.some(a => Math.hypot(a.e - p.e, a.n - p.n) < 16) || spots.some(s => Math.hypot(s.e - p.e, s.n - p.n) < 7)) continue;
      spots.push({ ...p, cone: f.kind === 'woods' && rnd() < 0.6, s: 0.8 + rnd() * 0.5, tone: rnd() }); got++;
    }
  }
  if (!spots.length) return null;
  const g = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const leafA = new THREE.Color(night ? 0x1f4a4a : 0x2f8a3a), leafB = new THREE.Color(night ? 0x3a6a62 : 0x8fd65a);
  const trunks = new THREE.InstancedMesh(TREE_GEO.trunk, new THREE.MeshLambertMaterial({ vertexColors: true, color: night ? 0x3a2a3a : 0x7a5032 }), spots.length);
  const rounds = spots.filter(s => !s.cone), cones = spots.filter(s => s.cone);
  const blob = rounds.length ? new THREE.InstancedMesh(TREE_GEO.round, new THREE.MeshLambertMaterial({ vertexColors: true }), rounds.length) : null;
  const pine = cones.length ? new THREE.InstancedMesh(TREE_GEO.cone, new THREE.MeshLambertMaterial({ vertexColors: true }), cones.length) : null;
  const shadows = new THREE.InstancedMesh(SHARED.disc, new THREE.MeshBasicMaterial({ map: softTex('shadow'), color: night ? 0x000000 : 0x123018, transparent: true, opacity: night ? 0.5 : 0.4, depthWrite: false }), spots.length);
  shadows.renderOrder = -4;
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  let bi = 0, ci = 0;
  spots.forEach((s, i) => {
    const x = s.e + o.e, z = -(s.n + o.n), k = s.s;
    m.compose(v.set(x, 1.6 * k, z), q.identity(), sc.set(k, 3.2 * k, k)); trunks.setMatrixAt(i, m);
    m.compose(v.set(x + 1.2 * k, 0.07, z + 0.8 * k), flat, sc.set(11 * k, 11 * k, 1)); shadows.setMatrixAt(i, m);
    col.copy(leafA).lerp(leafB, 0.3 + s.tone * 0.6);
    if (s.cone) { m.compose(v.set(x, 2.6 * k, z), q.setFromAxisAngle(up, s.tone * 6), sc.set(3.6 * k, 4.4 * k, 3.6 * k)); pine.setMatrixAt(ci, m); pine.setColorAt(ci++, col.clone().multiplyScalar(0.9)); }
    else { m.compose(v.set(x, 6.4 * k, z), q.setFromAxisAngle(up, s.tone * 6), sc.setScalar(3.6 * k)); blob.setMatrixAt(bi, m); blob.setColorAt(bi++, col); }
  });
  for (const x of [shadows, trunks, blob, pine]) if (x) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; g.add(x); }
  return g;
}

export class StreetMap {
  constructor(app) {
    this.app = app; this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(38, view.w / view.h, 2, 4000);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb0a8d8, 1.8)); const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-200, 400, 150); this.scene.add(sun);
    this.layers = new THREE.Group(); this.scene.add(this.layers); this.things = new THREE.Group(); this.scene.add(this.things);
    this.origin = null; this.built = new Set(); this.waiting = []; this.views = new Map(); this.dist = 230; this.yaw = null; this.night = false; this.player = this.makePlayer(); this.scene.add(this.player); this.walkSpeed = 0; this.facing = 0;
    // (grass, parks and woods get a soft texture, water a lighter one; streets, paths and rails stay clean)
    this.mats = [0, 1, 2, 3, 4].map(i => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, depthWrite: false, side: THREE.DoubleSide }); return i < 2 ? grained(m, i ? 0.08 : 0.16) : m; });
    this.buildMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.shadowMat = shadowMaterial();
  }
  pal() { return this.night ? NIGHT : DAY; }
  local(p) { const l = C.toLocal(this.origin, p); return new THREE.Vector3(l.e, 0, -l.n); }

  ensureOrigin(me) {
    if (this.origin) return;
    this.origin = { ...me }; this.night = C.isNight(me, new Date()) || this.app.debugNight();
    this.scene.background = new THREE.Color(this.pal().land);
    this.scene.fog = new THREE.Fog(this.pal().land, 400, 900); // the map fades softly into the distance
    // the open land between streets and parks, lightly textured too (a wide disc that travels with you)
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), grained(new THREE.MeshBasicMaterial({ color: this.pal().land, depthWrite: false }), 0.07));
    this.ground.rotation.x = -Math.PI / 2; this.ground.scale.setScalar(3000); this.ground.renderOrder = -20; this.scene.add(this.ground);
    this.shadowMat.opacity = this.night ? 0.3 : 0.16; this.shadowMat.color.set(this.night ? 0x05030f : 0x1a1048);
    this.makeSky();
    // Areas that loaded before the map was first opened.
    for (const [cell, area] of this.waiting.splice(0)) this.addArea(cell, area);
  }

  addArea(cell, area) {
    const key = cell.x + ':' + cell.y; if (this.built.has(key)) return;
    if (!this.origin) { this.waiting.push([cell, area]); return; }
    this.built.add(key);
    const pal = this.pal(), L = [new Layer(), new Layer(), new Layer(), new Layer(), new Layer()], B = new Layer(), S = new ShadowLayer();
    const o = C.toLocal(this.origin, area.origin), P = f => f.local.map(p => ({ x: p.e + o.e, z: -(p.n + o.n) })), Hs = f => (f.holesLocal || []).map(h => h.map(p => ({ x: p.e + o.e, z: -(p.n + o.n) })));
    for (const f of area.features) {
      switch (f.kind) {
        case 'park': if (f.poly) flat(L[0], P(f), 0.02, pal.park, Hs(f)); break;
        case 'grass': if (f.poly) flat(L[0], P(f), 0.015, pal.grass, Hs(f)); break;
        case 'woods': if (f.poly) flat(L[0], P(f), 0.025, pal.woods, Hs(f)); break;
        case 'water': if (f.poly) flat(L[1], P(f), 0.03, pal.water, Hs(f)); break;
        case 'waterline': ribbon(L[1], P(f), f.cat === 'river' ? 14 : 5, 0.032, pal.water); break;
        case 'road': { const w = roadHalf(f.cat) * 2; ribbon(L[2], P(f), w + 2.2, 0.04, pal.casing); ribbon(L[3], P(f), w, 0.05, MAJOR.has(f.cat) ? pal.main : pal.road); break; }
        case 'path': ribbon(L[4], P(f), f.cat === 'pedestrian' ? 6 : 2.4, 0.055, pal.path); break;
        case 'rail': ribbon(L[4], P(f), 2.2, 0.058, pal.rail); break;
        case 'building': if (f.poly) building(B, P(f), Math.min(24, f.height * 0.8), pal, Hs(f), S); break;
      }
    }
    const g = new THREE.Group();
    L.forEach((l, i) => { if (!l.pos.length) return; const m = new THREE.Mesh(l.geometry(), this.mats[i]); m.renderOrder = -10 + i; g.add(m); });
    if (B.pos.length) g.add(new THREE.Mesh(B.geometry(), this.buildMat));
    if (S.pos.length) { const sm = new THREE.Mesh(S.geometry(), this.shadowMat); sm.frustumCulled = false; g.add(sm); } // (slid on the chip: its box isn't where it's drawn)
    // trees in the parks and woods, kept clear of this area's Rune Circles and supply stops
    const entry = this.app.osm && this.app.osm.data.cells.get(cell.x + ':' + cell.y), avoid = entry ? [...entry.stops, ...entry.circles].map(t => area.local(t.where)) : [];
    const trees = parkTrees(area, o, pal, avoid, this.night); if (trees) g.add(trees);
    this.layers.add(g);
  }

  makePlayer() {
    const g = new THREE.Group();
    // your reach (owner-approved preview #3): a thin line with feathered edges, not a hard white band
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), gr = x.createRadialGradient(512, 512, 0, 512, 512, 512);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.938, 'rgba(255,255,255,0)'); gr.addColorStop(0.952, 'rgba(255,255,255,.95)'); gr.addColorStop(0.958, 'rgba(255,255,255,.95)'); gr.addColorStop(0.972, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 1024, 1024); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const reach = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false }));
    reach.rotation.x = -Math.PI / 2; reach.position.y = 0.4; reach.scale.setScalar(C.ACTION * 2 / 0.955); reach.renderOrder = -2; g.add(reach);
    this.setExplorer(g);
    return g;
  }
  /** Your explorer, about 12 m tall on the map (17 m for the slimmer 3D one) so you can see them at any zoom (things on the map are drawn big, like a board game). */
  setExplorer(g = this.player) {
    if (this.avatar) g.remove(this.avatar);
    this.avatar = makeExplorer(lookOf(this.app.progress.explorer)); this.avatar.scale.setScalar(this.avatar.userData.is3D ? 17 : 12); g.add(this.avatar);
  }

  makeThing(t) {
    const g = new THREE.Group(); g.userData.thing = t;
    if (t.kind === 'kiki' && t.distance > C.VISIBLE) {
      const r = makeRustle(); r.scale.setScalar(4); g.add(r); g.userData.rustle = r; g.userData.hidden = true;
    } else if (t.kind === 'kiki') {
      const k = makeKiki(t.variant.id, 10); k.rotation.y = Math.PI * 0.85; g.add(k); g.userData.motion = new KikiMotion(k, reducedMotion); g.userData.kiki = k;
      g.userData.halo = softDisc('glow', 15, C.RARITY[t.variant.rarity].main, 0.85, 0.3); g.add(g.userData.halo); g.add(softDisc('shadow', 9, 0x000000, 0.6, 0.32));
      g.userData.base = k.scale.x; k.scale.setScalar(0.0001); g.userData.pop = 0; // pops up out of the leaves
    } else if (t.kind === 'stop') {
      const s = makeRuneStone(0.04); s.scale.setScalar(110); s.position.y = 9; g.add(s); g.userData.stone = s;
      const r = new THREE.Mesh(new THREE.RingGeometry(6, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff5d8f, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.3; r.renderOrder = -3; g.add(r); g.userData.ring = r;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: 0xff5d8f, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.28; disc.renderOrder = -3; g.add(disc); g.userData.disc = disc;
    } else {
      const c = makeCircle(t.variant.id); c.scale.setScalar(3.6); g.add(c); g.userData.circle = c;
    }
    const hit = new THREE.Mesh(t.kind === 'circle' ? SHARED.hitBig : SHARED.hit, SHARED.hidden); hit.position.y = t.kind === 'circle' ? 5 : 6; hit.userData.hitFor = g; g.add(hit); g.userData.hit = hit;
    return g;
  }

  update(dt, time, me, heading, things) {
    this.ensureOrigin(me);
    if (this.yaw === null) this.yaw = heading;
    const target = this.local(me), prev = this.player.position.clone();
    this.player.position.lerp(target, this.player.position.lengthSq() ? 1 - Math.exp(-dt * 4) : 1);
    const step = this.player.position.clone().sub(prev); step.y = 0;
    const v = dt > 0 ? step.length() / dt : 0; this.walkSpeed += (Math.min(v, 4) - this.walkSpeed) * Math.min(1, dt * 3);
    // face where you're walking; standing still, face where the phone points
    const want = this.walkSpeed > 0.4 && step.lengthSq() > 1e-6 ? Math.atan2(step.x, step.z) : Math.PI - heading * Math.PI / 180;
    let d = want - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); this.facing += d * Math.min(1, dt * 6);
    this.avatar.rotation.y = this.facing; this.avatar.userData.update(dt, this.walkSpeed > 0.25 ? this.walkSpeed : 0);
    if (this.ground) this.ground.position.set(this.player.position.x, 0, this.player.position.z);
    this.updateBuddy(dt); this.updateWeather(dt); this.updateSky(dt, time);
    if (this.scene.fog) { this.scene.fog.near = this.dist * 1.7; this.scene.fog.far = this.dist * 3.6; }
    const h = this.yaw * Math.PI / 180, tilt = 54 * Math.PI / 180, f = new THREE.Vector3(Math.sin(h), 0, -Math.cos(h));
    this.camera.position.copy(this.player.position).addScaledVector(f, -this.dist * Math.cos(tilt)).add(new THREE.Vector3(0, this.dist * Math.sin(tilt), 0));
    this.camera.lookAt(this.player.position);
    // building shadows fall towards the lower right of the screen, about half a building's height long
    const right = new THREE.Vector3(Math.cos(h), 0, Math.sin(h)); this.shadowMat.userData.dir.set((right.x * 0.55 - f.x * 0.85) * 0.5, (right.z * 0.55 - f.z * 0.85) * 0.5);
    const keep = new Set();
    for (const t of things) {
      if (t.distance > 400) continue; keep.add(t.id);
      let v = this.views.get(t.id);
      if (v && t.kind === 'kiki' && !!v.userData.hidden !== t.distance > C.VISIBLE + (v.userData.hidden ? 0 : 8)) { this.things.remove(v); dropShapes(v); this.views.delete(t.id); v = null; } // came into view (or left it)
      if (v && t.kind === 'kiki' && v.userData.sp !== t.variant.id) { this.things.remove(v); dropShapes(v); this.views.delete(t.id); v = null; } // (never show one Kiki and catch another)
      if (!v) { v = this.makeThing(t); v.userData.sp = t.variant && t.variant.id; this.views.set(t.id, v); this.things.add(v); v.position.copy(this.local(t.where)); }
      v.userData.thing = t; v.position.lerp(this.local(t.where), 1 - Math.exp(-dt * 4));
      if (v.userData.halo) v.userData.halo.material.opacity = 0.7 + 0.2 * Math.sin(time * 2.2 + v.position.x); // (a gentle breathing glow)
      if (v.userData.motion) v.userData.motion.update(dt);
      if (v.userData.rustle) { // distant Kikis: a simpler tuft far off (over 150 m from you)
        const far = t.distance > 150; if (v.userData.far !== far) { v.userData.far = far; v.userData.rustle.userData.setFar(far); }
        v.userData.rustle.userData.update(dt);
      }
      if (v.userData.kiki && v.userData.pop < 1) { v.userData.pop = Math.min(1, v.userData.pop + dt * 2.5); const k = v.userData.pop, s = 1 + Math.sin(k * Math.PI) * 0.25; v.userData.kiki.scale.setScalar(Math.max(0.0001, k * s) * v.userData.base); }
      if (v.userData.stone) {
        const ready = !this.app.progress.stops[t.id] || Math.floor(Date.now() / 1000) - this.app.progress.stops[t.id] >= STOP_COOLDOWN;
        v.userData.stone.rotation.set(-1.2, ready ? time : 0.4, 0); v.userData.stone.userData.update(dt, time);
        const c = ready ? 0xff5d8f : 0x9b8cff; v.userData.ring.material.color.setHex(c); v.userData.disc.material.color.setHex(c);
      }
      if (this.app.tracking === t.id) { if (!v.userData.track) { const r = new THREE.Mesh(new THREE.RingGeometry(9, 10.6, 48), new THREE.MeshBasicMaterial({ color: 0xffcf2e, side: THREE.DoubleSide, transparent: true, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.5; r.renderOrder = -1; v.add(r); v.userData.track = r; } const k = (time * 0.8) % 1; v.userData.track.scale.setScalar(0.7 + k * 0.8); v.userData.track.material.opacity = 1 - k; }
      else if (v.userData.track) { v.remove(v.userData.track); v.userData.track = null; }
      if (v.userData.circle) { v.userData.circle.userData.portal.userData.update(dt, time, this.camera); v.userData.circle.userData.setKeeper(t.raid ? t.raid.sp : t.variant.id); v.userData.circle.userData.setColor(t.raid ? 0xff2d8a : t.color || 0x7a00ff); if (v.userData.circle.userData.motion) v.userData.circle.userData.motion.update(dt); }
    }
    for (const [id, v] of this.views) if (!keep.has(id)) { this.things.remove(v); dropShapes(v); this.views.delete(id); } // (left behind as you walk: freed)
  }

  tap(x, y) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / view.w * 2 - 1, -(y / view.h) * 2 + 1), this.camera);
    const hits = ray.intersectObjects([...this.views.values()].map(v => v.userData.hit), false);
    if (!hits.length) return;
    // Kikis win over stops, stops over Rune Circles (their tap areas overlap when they're close together).
    const rank = h => ({ kiki: 0, stop: 1, circle: 2 }[h.object.userData.hitFor.userData.thing.kind] ?? 3);
    hits.sort((a, b) => rank(a) - rank(b) || a.distance - b.distance);
    const g = hits[0].object.userData.hitFor;
    if (g.userData.hidden) return this.app.rustleTap(g.userData.thing);
    this.app.interact(g.userData.thing);
  }
  north() { this.yaw = 0; }

  /** Your buddy trots along behind your explorer (Phase 2). */
  setBuddy(rec) {
    if (this.buddy) { this.scene.remove(this.buddy); this.buddy = null; }
    this.buddyKey = rec ? rec.uid + rec.sp + !!rec.sparkle : null;
    if (!rec) return;
    this.buddy = makeKiki(rec.sp, 6, !!rec.sparkle); this.buddy.userData.motionCtl = new KikiMotion(this.buddy, reducedMotion); this.scene.add(this.buddy);
    this.buddy.position.copy(this.player.position);
  }
  updateBuddy(dt) {
    const p = this.app.progress, rec = p.buddy && p.kikis.find(k => k.uid === p.buddy.uid);
    const key = rec ? rec.uid + rec.sp + !!rec.sparkle : null; if (key !== this.buddyKey) this.setBuddy(rec || null);
    if (!this.buddy) return;
    const f = this.facing, target = this.player.position.clone().add(new THREE.Vector3(Math.sin(f) * -7 + Math.cos(f) * 6, 0, Math.cos(f) * -7 - Math.sin(f) * 6));
    const gap = this.buddy.position.distanceTo(target); this.buddy.position.lerp(target, 1 - Math.exp(-dt * 2.5));
    this.buddy.rotation.y = gap > 1.5 ? Math.atan2(target.x - this.buddy.position.x, target.z - this.buddy.position.z) : f;
    const m = this.buddy.userData.motionCtl; if (gap > 2 && !m.busy) m.play(m.tinyHops()); m.update(dt);
  }
  /** Rain or snow falling on the map when that's the real weather. */
  /** Phase 5 map look: cloud shadows drifting over the streets by day, fireflies by night. */
  makeSky() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const tex = new THREE.CanvasTexture(c);
    this.sky = new THREE.Group(); this.scene.add(this.sky);
    if (!this.night) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x3a2a8a, transparent: true, opacity: 0.2, depthWrite: false });
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -Math.PI / 2; m.position.set((Math.random() - 0.5) * 700, 0.6, (Math.random() - 0.5) * 700);
        m.scale.set(160 + Math.random() * 160, 90 + Math.random() * 80, 1); m.renderOrder = 1; this.sky.add(m);
      }
    } else {
      const n = 70, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 500; pos[i * 3 + 1] = 3 + Math.random() * 12; pos[i * 3 + 2] = (Math.random() - 0.5) * 500; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.flies = new THREE.Points(g, new THREE.PointsMaterial({ map: tex, color: 0xfff27a, size: 7, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.flies.userData.base = pos.slice(); this.sky.add(this.flies);
    }
  }
  updateSky(dt, time) {
    if (!this.sky) return;
    const me = this.player.position, still = reducedMotion();
    if (!this.night) for (const m of this.sky.children) {
      if (!still) { m.position.x += dt * 4; m.position.z -= dt * 1.5; } // a gentle breeze
      for (const k of ['x', 'z']) { const d = m.position[k] - me[k]; if (Math.abs(d) > 350) m.position[k] -= Math.sign(d) * 700; }
    }
    else if (this.flies && !still) {
      const a = this.flies.geometry.attributes.position, b = this.flies.userData.base;
      for (let i = 0; i < a.count; i++) { a.setX(i, b[i * 3] + Math.sin(time * 0.7 + i) * 4); a.setY(i, b[i * 3 + 1] + Math.sin(time * 1.3 + i * 2.1) * 2); a.setZ(i, b[i * 3 + 2] + Math.cos(time * 0.6 + i * 1.7) * 4); }
      a.needsUpdate = true; this.flies.position.set(me.x, 0, me.z); this.flies.material.opacity = 0.6 + Math.sin(time * 2.4) * 0.3;
    }
  }
  updateWeather(dt) {
    const w = this.app.weatherNow, kind = w === 'rain' || w === 'storm' ? 'rain' : w === 'snow' ? 'snow' : null;
    if (kind !== this.fxKind) {
      if (this.fx) { this.scene.remove(this.fx); this.fx.geometry.dispose(); this.fx = null; }
      this.fxKind = kind;
      if (kind) {
        const n = kind === 'rain' ? 900 : 600, pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 400; pos[i * 3 + 1] = Math.random() * 160; pos[i * 3 + 2] = (Math.random() - 0.5) * 400; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
        if (kind === 'rain') { const gr = x.createLinearGradient(0, 0, 0, 32); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(14, 0, 4, 32); }
        else { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
        this.fx = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), color: kind === 'rain' ? 0xbfe6ff : 0xffffff, size: kind === 'rain' ? 9 : 6, transparent: true, opacity: kind === 'rain' ? 0.75 : 0.95, depthWrite: false }));
        this.fx.renderOrder = 5; this.scene.add(this.fx);
      }
    }
    if (!this.fx) return;
    const a = this.fx.geometry.attributes.position, fall = (this.fxKind === 'rain' ? 70 : 9) * dt;
    for (let i = 0; i < a.count; i++) { let y = a.getY(i) - fall; if (y < 0) y += 160; a.setY(i, y); if (this.fxKind === 'snow') a.setX(i, a.getX(i) + Math.sin(y * 0.1 + i) * 0.05); }
    a.needsUpdate = true; this.fx.position.set(this.player.position.x, 0, this.player.position.z);
  }
  rotate(dxPx) { this.yaw = (this.yaw || 0) + dxPx / view.w * 180; }
  zoom(f) { this.dist = Math.max(160, Math.min(1100, this.dist * f)); }
}
