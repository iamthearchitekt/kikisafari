// Foliage that looks like the real thing (owner: "the trees look dumb and fake … add leaves, make it look a bit more
// real … premium"): tapered, knobbly trunks with painted bark, forked branches, and thousands of individual leaves
// (one instanced mesh per cluster set, so it stays light on a phone), each a slightly different green and lighter
// where the light hits; ferns with real fronds (leaflets in pairs along a curving stem); leafy bushes.
import * as THREE from '../vendor/three.module.min.js';
import { rng } from './core.js';
import { plush, leafGeometry } from './art.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

const C = h => new THREE.Color(h);

// ---------- bark ----------
let barkTex = null;
/** A bark texture (colour, also used as its bump map): long wavy grooves, lighter ridges, flecks and a little moss. */
export function bark() {
  if (barkTex) return barkTex;
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(42);
  const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#3b2618'); g.addColorStop(0.5, '#4f3321'); g.addColorStop(1, '#3b2618'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { // grooves and ridges running up the trunk
    const x0 = r.next() * W, w = 1 + r.next() * 4, dark = r.next() < 0.6;
    x.strokeStyle = dark ? `rgba(18,10,6,${0.35 + r.next() * 0.4})` : `rgba(140,104,72,${0.18 + r.next() * 0.22})`; x.lineWidth = w; x.beginPath();
    let px = x0; x.moveTo(px, 0); for (let y = 0; y <= H; y += 16) { px += (r.next() - 0.5) * 6; x.lineTo(px, y); } x.stroke();
    for (const dx of [-W, W]) { x.save(); x.translate(dx, 0); x.stroke(); x.restore(); }
  }
  for (let i = 0; i < 900; i++) { x.fillStyle = r.next() < 0.5 ? 'rgba(20,12,8,0.35)' : 'rgba(150,118,86,0.25)'; x.fillRect(r.next() * W, r.next() * H, 1 + r.next() * 2, 2 + r.next() * 5); }
  for (let i = 0; i < 14; i++) { const mx = r.next() * W, my = H * (0.7 + r.next() * 0.3), gr = x.createRadialGradient(mx, my, 0, mx, my, 18 + r.next() * 22); gr.addColorStop(0, 'rgba(70,120,50,0.55)'); gr.addColorStop(1, 'rgba(70,120,50,0)'); x.fillStyle = gr; x.fillRect(mx - 40, my - 40, 80, 80); }
  barkTex = new THREE.CanvasTexture(c); barkTex.colorSpace = THREE.SRGBColorSpace; barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.anisotropy = 4;
  return barkTex;
}
let barkMat = null;
export const barkMaterial = () => barkMat || (barkMat = new THREE.MeshStandardMaterial({ map: bark(), bumpMap: bark(), bumpScale: 3, roughness: 0.95, color: 0xffffff }));

/** A tube that tapers from r0 to r1 along a curve, a little knobbly, with bark-friendly UVs. */
export function taperedTube(curve, r0, r1, segs = 28, radial = 12, wobble = 0.07, seed = 1) {
  const frames = curve.computeFrenetFrames(segs, false), len = curve.getLength(), pos = [], uv = [], idx = [], r = rng(seed), ph = r.next() * 10;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i], rad = r0 + (r1 - r0) * Math.pow(t, 0.75);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, k = 1 + wobble * (Math.sin(a * 3 + t * 9 + ph) * 0.6 + Math.sin(a * 7 - t * 21 + ph) * 0.4), cx = Math.cos(a) * rad * k, sx = Math.sin(a) * rad * k;
      pos.push(p.x + cx * N.x + sx * B.x, p.y + cx * N.y + sx * B.y, p.z + cx * N.z + sx * B.z);
      uv.push(j / radial * Math.max(1, Math.round(r0 * 6)), t * len / Math.max(0.2, r0 * 4));
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- leaves ----------
let leafGeo = null;
/** One leaf, 1 unit long along +z: a pointed oval folded along its midrib, darker at the stalk, lighter at the tip. */
export function leafCard() {
  if (leafGeo) return leafGeo;
  const base = C(0x2a6a2c), tip = C(0x9be36a), edge = C(0x4f9a3a);
  // [x, y, z]: the midrib (x = 0) is raised a little (the fold); the edges droop
  const P = [[0, 0, 0], [0, 0.014, 0.33], [0, 0.018, 0.66], [0, 0, 1],
    [-0.18, -0.02, 0.18], [-0.26, -0.035, 0.45], [-0.17, -0.025, 0.76],
    [0.18, -0.02, 0.18], [0.26, -0.035, 0.45], [0.17, -0.025, 0.76]];
  const pts = [], col = [];
  for (const [x, y, z] of P) { pts.push(x, y, z); const c = base.clone().lerp(tip, z).lerp(edge, x ? 0.25 : 0); col.push(c.r, c.g, c.b); }
  const idx = [0, 4, 1, 4, 5, 1, 1, 5, 2, 5, 6, 2, 2, 6, 3, // left half (midrib 0..3, left edge 4..6)
    0, 1, 7, 7, 1, 8, 1, 2, 8, 8, 2, 9, 2, 3, 9]; // right half (right edge 7..9)
  leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); leafGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); leafGeo.setIndex(idx); leafGeo.computeVertexNormals();
  return leafGeo;
}
let leafMat = null;
// matte (Lambert) shading: leaves look the same as with full PBR, and it costs much less on a phone with thousands of them
export const leafMaterial = () => leafMat || (leafMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));

/**
 * Many leaves in one mesh. clusters: [{ c: Vector3 centre, r: [rx, ry, rz] radii, n: count, size }]. Leaves sit mostly
 * near each cluster's surface pointing outwards, and are lighter on top and outside (where the light reaches).
 */
export function leafMass(clusters, { seed = 7, dark = 0x1f5a2a, light = 0xa8e870, tint = null } = {}) {
  const n = clusters.reduce((a, c) => a + c.n, 0), mesh = new THREE.InstancedMesh(leafCard(), leafMaterial(), n), r = rng(seed);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), twist = new THREE.Quaternion(), col = new THREE.Color();
  const D = C(dark), Lt = C(light), T = tint ? C(tint) : null; let i = 0;
  for (const cl of clusters) for (let k = 0; k < cl.n; k++) {
    dir.set(r.next() * 2 - 1, r.next() * 2 - 1, r.next() * 2 - 1); if (dir.lengthSq() > 1 || dir.lengthSq() < 0.01) { k--; continue; } dir.normalize();
    const depth = 0.55 + 0.45 * Math.sqrt(r.next());
    p.set(cl.c.x + dir.x * cl.r[0] * depth, cl.c.y + dir.y * cl.r[1] * depth, cl.c.z + dir.z * cl.r[2] * depth);
    // point the leaf outwards and a little down (leaves hang), then spin it about its own length
    const out = dir.clone(); out.y -= 0.35 + r.next() * 0.3; out.normalize();
    q.setFromUnitVectors(up, out); twist.setFromAxisAngle(out, r.next() * Math.PI * 2); q.premultiply(twist);
    s.setScalar(cl.size * (0.75 + r.next() * 0.5)); m.compose(p, q, s); mesh.setMatrixAt(i, m);
    const lit = Math.min(1, Math.max(0, 0.45 + dir.y * 0.35 + (depth - 0.75) * 1.2 + (r.next() - 0.5) * 0.35));
    col.copy(D).lerp(Lt, lit); if (T && r.next() < 0.18) col.lerp(T, 0.35); mesh.setColorAt(i, col); i++;
  }
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

// ---------- a tree ----------
/**
 * A tree: root flare, a trunk that bends (lean: sideways drift over its height), a few forked branches, and leaf clusters
 * on the branch tips and crown. Feet at y = 0. Returns { group, tips } (tips: where leaves are, for vines and such).
 */
export function realTree({ h = 6, r0 = 0.45, lean = 0, seed = 1, leaves = 1, crownWidth = 3, aim = null, spread = Math.PI, keep = () => true } = {}) {
  const g = new THREE.Group(), r = rng(seed), bm = barkMaterial(), clusters = [], tips = [];
  const trunkPts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; trunkPts.push(new THREE.Vector3(lean * Math.sin(t * 1.3) + Math.sin(t * 5 + seed) * 0.08 * h * 0.1, t * h, Math.sin(t * 3 + seed) * 0.12)); }
  const trunk = new THREE.CatmullRomCurve3(trunkPts);
  g.add(new THREE.Mesh(taperedTube(trunk, r0, r0 * 0.38, 36, 14, 0.09, seed), bm));
  for (let i = 0; i < 5; i++) { // roots flaring into the ground
    const a = i / 5 * Math.PI * 2 + r.next() * 0.6, len = r0 * (2.2 + r.next() * 1.4);
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, r0 * 1.4, 0), new THREE.Vector3(Math.cos(a) * len * 0.45, r0 * 0.35, Math.sin(a) * len * 0.45), new THREE.Vector3(Math.cos(a) * len, -0.05, Math.sin(a) * len)]);
    g.add(new THREE.Mesh(taperedTube(c, r0 * 0.42, r0 * 0.06, 10, 8, 0.05, seed + i), bm));
  }
  const branches = 4 + Math.round(r.next());
  for (let i = 0; i < branches; i++) {
    const t = 0.45 + 0.5 * (i / (branches - 1 || 1)), from = trunk.getPointAt(t), a = aim == null ? r.next() * Math.PI * 2 : aim + (r.next() - 0.5) * 2 * spread;
    const reach = crownWidth * (0.35 + r.next() * 0.3) * (1.1 - t * 0.4), rise = h * (0.12 + r.next() * 0.15);
    const mid = from.clone().add(new THREE.Vector3(Math.cos(a) * reach * 0.5, rise * 0.6, Math.sin(a) * reach * 0.35));
    const end = from.clone().add(new THREE.Vector3(Math.cos(a) * reach, rise, Math.sin(a) * reach * 0.7));
    const c = new THREE.CatmullRomCurve3([from, mid, end]);
    g.add(new THREE.Mesh(taperedTube(c, r0 * (0.42 - t * 0.18), r0 * 0.06, 14, 8, 0.06, seed + 10 + i), bm));
    tips.push(end);
    // a twig fork near the end
    const fork = c.getPointAt(0.65), fend = fork.clone().add(new THREE.Vector3(Math.cos(a + 0.9) * reach * 0.35, rise * 0.35, Math.sin(a + 0.9) * reach * 0.3));
    g.add(new THREE.Mesh(taperedTube(new THREE.CatmullRomCurve3([fork, fork.clone().lerp(fend, 0.5).add(new THREE.Vector3(0, 0.1, 0)), fend]), r0 * 0.09, r0 * 0.03, 8, 6, 0.04, seed + 20 + i), bm));
    tips.push(fend);
  }
  const top = trunk.getPointAt(1); tips.push(top);
  for (const tp of tips) clusters.push({ c: tp.clone().add(new THREE.Vector3(0, 0.25, 0)), r: [crownWidth * 0.26, crownWidth * 0.2, crownWidth * 0.24], n: Math.round(110 * leaves), size: 0.34 });
  clusters.push({ c: top.clone().add(new THREE.Vector3(0, crownWidth * 0.18, 0)), r: [crownWidth * 0.45, crownWidth * 0.3, crownWidth * 0.4], n: Math.round(260 * leaves), size: 0.38 });
  const kept = clusters.filter(cl => keep(cl.c)); if (kept.length) g.add(leafMass(kept, { seed: seed * 13 + 1 }));
  return { group: g, tips, trunk };
}

// ---------- ferns and bushes ----------
let frondGeo = null;
/** One fern frond, 1 unit long: a curving stem with pairs of leaflets that shrink towards the tip. */
export function frond() {
  if (frondGeo) return frondGeo;
  const leaf = leafCard(), lp = leaf.attributes.position, lc = leaf.attributes.color, li = leaf.index.array, pos = [], col = [], idx = [];
  const spine = t => new THREE.Vector3(0, Math.sin(t * Math.PI * 0.55) * 0.32 - t * t * 0.12, t); // arcs up, then droops
  const add = (mat, tint) => { const base = pos.length / 3, v = new THREE.Vector3(); for (let i = 0; i < lp.count; i++) { v.fromBufferAttribute(lp, i).applyMatrix4(mat); pos.push(v.x, v.y, v.z); col.push(lc.getX(i) * tint, lc.getY(i) * tint, lc.getZ(i) * tint); } for (const k of li) idx.push(base + k); };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  for (let i = 0; i < 18; i++) {
    const t = 0.08 + i / 18 * 0.9, p = spine(t), tan = spine(t + 0.01).sub(p).normalize(), size = 0.2 * (1 - t * 0.75);
    for (const side of [-1, 1]) {
      e.set(0, side * (1.15 - t * 0.4), 0); q.setFromEuler(e); const d = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan); q.premultiply(d);
      s.set(size * 0.75, size, size); m.compose(p, q, s); add(m, 0.85 + t * 0.25);
    }
  }
  // the stem: a thin strip
  for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12, a = spine(t0), b = spine(t1), base = pos.length / 3, w = 0.008 * (1 - t0 * 0.7);
    pos.push(a.x - w, a.y, a.z, a.x + w, a.y, a.z, b.x - w, b.y, b.z, b.x + w, b.y, b.z); for (let k = 0; k < 4; k++) col.push(0.2, 0.42, 0.18); idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3); }
  frondGeo = new THREE.BufferGeometry(); frondGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); frondGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); frondGeo.setIndex(idx); frondGeo.computeVertexNormals();
  return frondGeo;
}
/** A fern: 9 to 12 fronds fanning up and out from one spot (one instanced mesh). */
export function realFern(size = 1, seed = 3) {
  const r = rng(seed), n = 9 + Math.round(r.next() * 3), mesh = new THREE.InstancedMesh(frond(), leafMaterial(), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    e.set(-(0.15 + r.next() * 0.45), i / n * Math.PI * 2 + r.next() * 0.4, 0, 'YXZ'); q.setFromEuler(e);
    s.setScalar(size * (0.75 + r.next() * 0.45)); m.compose(new THREE.Vector3(), q, s); mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, col.setHSL(0.27 + r.next() * 0.05, 0.55, 0.55 + r.next() * 0.2));
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; return mesh;
}
/** A leafy bush: a few overlapping clusters of leaves on short twigs, with flowers. */
export function realBush(rad = 0.6, flowers = null, seed = 5) {
  const g = new THREE.Group(), r = rng(seed), clusters = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + r.next(); clusters.push({ c: new THREE.Vector3(Math.cos(a) * rad * 0.45, rad * (0.35 + r.next() * 0.3), Math.sin(a) * rad * 0.35), r: [rad * 0.5, rad * 0.42, rad * 0.45], n: 45, size: rad * 0.36 }); }
  clusters.push({ c: new THREE.Vector3(0, rad * 0.75, 0), r: [rad * 0.55, rad * 0.45, rad * 0.5], n: 60, size: rad * 0.38 });
  g.add(leafMass(clusters, { seed: seed * 7, dark: 0x1a4f26, light: 0x96dc62 }));
  if (flowers) {
    const fm = new THREE.MeshStandardMaterial({ color: flowers, emissive: flowers, emissiveIntensity: 0.2, roughness: 0.5 }), mid = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    for (let i = 0; i < 9; i++) { const a = r.next() * Math.PI * 2, y = rad * (0.5 + r.next() * 0.55), f = new THREE.Group(); f.position.set(Math.cos(a) * rad * 0.75, y, Math.sin(a) * rad * 0.6 + rad * 0.12); f.lookAt(f.position.clone().multiplyScalar(2)); g.add(f);
      for (let p = 0; p < 5; p++) { const pa = p / 5 * Math.PI * 2, pt = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.045, 6, 4), fm); pt.scale.set(1, 1, 0.4); pt.position.set(Math.cos(pa) * rad * 0.05, Math.sin(pa) * rad * 0.05, 0); f.add(pt); }
      const c = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.03, 6, 4), mid); c.position.z = rad * 0.01; f.add(c); }
  }
  return g;
}

// ---------- grass ----------
/** One grass blade: a thin tapering strip (8 points), dark at the root and bright at the tip, pointing up +z like a leaf. */
let bladeGeo = null;
export function blade() {
  if (bladeGeo) return bladeGeo;
  const pos = [], col = [], idx = [], a = C(0x123f26), b = C(0x7fe05a);
  for (let i = 0; i < 4; i++) { const t = i / 3, w = 0.07 * (1 - t) + 0.004, bend = -0.18 * t * t; pos.push(-w, bend, t, w, bend, t); const c = a.clone().lerp(b, t); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
  for (let i = 0; i < 3; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  bladeGeo = new THREE.BufferGeometry(); bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bladeGeo.setIndex(idx); bladeGeo.computeVertexNormals();
  return bladeGeo;
}
/** A carpet of grass: hundreds of blades in clumps, drawn in one go (one instanced mesh, light on the phone). */
export function lawn(clumps, material = leafMaterial()) {
  const blades = clumps.reduce((a, c) => a + c.n, 0), mesh = new THREE.InstancedMesh(blade(), material, blades);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(); let i = 0;
  for (const c of clumps) for (let k = 0; k < c.n; k++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * c.r;
    v.set(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); e.set(-(Math.PI / 2 - 0.25 - Math.random() * 0.4), Math.random() * Math.PI * 2, 0, 'YXZ'); q.setFromEuler(e);
    sc.setScalar(c.h * (0.6 + Math.random() * 0.6)); m.compose(v, q, sc); mesh.setMatrixAt(i++, m);
  }
  mesh.instanceMatrix.needsUpdate = true; return mesh;
}

// ---------- the title screen's little plants, shared with the AR-off meadow (owner: "add mushrooms to our world in the
// non-AR, from the title screen") ----------
const sharedThings = new Map(), shared = (k, make) => sharedThings.get(k) || (sharedThings.set(k, make()), sharedThings.get(k));
/** A tuft of grass blades. */
export function grass(h, dark = 0x123f26, light = 0x6fd65a) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(blade(), leafMaterial()); m.scale.setScalar(h * (0.7 + (i % 3) * 0.22)); m.rotation.set(-(Math.PI / 2 - 0.3 - (i % 3) * 0.16), i / 7 * Math.PI * 2 + i * 0.3, 0, 'YXZ'); g.add(m); }
  return g;
}
/** A wildflower: a stem, two leaves and a little round flower. */
export function flower(h, petal) {
  const g = new THREE.Group(), stemM = shared('fstem', () => plush({ color: 0x2f8f3a, roughness: 0.7 }, 0.2));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, h, 6), stemM); stem.position.y = h / 2; g.add(stem);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(shared('fleaf', () => leafGeometry(0.25, 0.8, 0x1f6a30, 0x7fd65a, true)), leafMaterial()); l.scale.setScalar(h * 0.35); l.position.y = h * (0.25 + (s + 1) * 0.1); l.rotation.set(-0.5, s * 1.6, 0, 'YXZ'); g.add(l); }
  const head = new THREE.Group(); head.position.y = h; head.rotation.x = 0.5; g.add(head);
  const pm = shared('petal' + petal, () => new THREE.MeshStandardMaterial({ color: petal, emissive: petal, emissiveIntensity: 0.25, roughness: 0.5 }));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, pt = new THREE.Mesh(new THREE.SphereGeometry(h * 0.11, 8, 6), pm); pt.scale.set(1, 0.45, 1); pt.position.set(Math.cos(a) * h * 0.12, 0, Math.sin(a) * h * 0.12); head.add(pt); }
  const mid = new THREE.Mesh(new THREE.SphereGeometry(h * 0.075, 8, 6), shared('fmid', () => new THREE.MeshBasicMaterial({ color: 0xffd23f }))); mid.position.y = h * 0.03; head.add(mid);
  return g;
}
/** A glowing mushroom (or a little cluster of them), lit from inside like the Glowcap Kikis. */
// The glowing mushrooms pulse (owner: "mushrooms pulse", "this is what's making it feel real"): each clump's caps and its
// halo slowly breathe brighter and dimmer, every clump at its own pace (from where it stands), like something alive.
const PULSE_T = { value: 0 }, _hp = new THREE.Vector3();
const pulseAt = (t, x, z) => 0.5 + 0.5 * Math.sin(t * (0.9 + 0.5 * Math.abs(Math.sin(x * 1.3 + z * 0.7))) + x * 1.7 + z * 2.3);
function pulsing(m) {
  m.onBeforeCompile = sh => { sh.uniforms.pulseT = PULSE_T;
    sh.vertexShader = 'varying float vPulse; uniform float pulseT;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp = modelMatrix * vec4(transformed, 1.); float sp = .9 + .5 * abs(sin(wp.x * 1.3 + wp.z * .7)); vPulse = .5 + .5 * sin(pulseT * sp + wp.x * 1.7 + wp.z * 2.3); }`);
    sh.fragmentShader = 'varying float vPulse;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= .45 + .85 * vPulse;'); };
  m.customProgramCacheKey = () => 'mushPulse'; return m;
}
export function mushrooms(h, cap) {
  const g = new THREE.Group(), stemM = shared('mstem', () => plush({ color: 0xf3e9ff, roughness: 0.6 }, 0.3)), capM = shared('cap' + cap, () => pulsing(new THREE.MeshStandardMaterial({ color: cap, emissive: cap, emissiveIntensity: 0.85, roughness: 0.35 }))), dotM = shared('mdot', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  for (let i = 0; i < 3; i++) {
    const k = [1, 0.62, 0.45][i], m = new THREE.Group(); m.position.set([0, 0.2, -0.16][i] * h * 2, 0, [0, 0.1, 0.12][i] * h * 2); m.rotation.z = [0, -0.2, 0.25][i]; g.add(m);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(h * k * 0.11, h * k * 0.15, h * k, 10), stemM); stem.position.y = h * k / 2; m.add(stem);
    const c = new THREE.Mesh(new THREE.SphereGeometry(h * k * 0.42, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), capM); c.scale.y = 0.7; c.position.y = h * k * 0.92; m.add(c);
    for (let j = 0; j < 5; j++) { const a = j * 1.3 + i, d = new THREE.Mesh(new THREE.SphereGeometry(h * k * 0.05, 6, 4), dotM); d.position.set(Math.cos(a) * h * k * 0.26, h * k * (0.92 + 0.2), Math.sin(a) * h * k * 0.26); m.add(d); }
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, '#ffffffaa'], [1, '#ffffff00']]), color: cap, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(h * 3.2); halo.position.y = h * 0.8; g.add(halo);
  // (its glow breathes with its cap's: the same pace, from where it stands)
  halo.onBeforeRender = () => { const now = performance.now() / 1000; PULSE_T.value = now % 3600; halo.getWorldPosition(_hp); halo.material.opacity = 0.55 * (0.45 + 0.85 * pulseAt(now, _hp.x, _hp.z)); };
  return g;
}
/** A soft round glow texture (cached by its colour stops). */
const radials = new Map();
export function radial(stops, size = 128) {
  const key = JSON.stringify(stops); if (radials.has(key)) return radials.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; radials.set(key, t); return t;
}
/** Merge the still meshes under root that share a material into one mesh each (fewer things for the phone to draw). */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map();
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.material.transparent || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
    const g = o.geometry, sig = Object.keys(g.attributes).sort().join() + (g.index ? '|i' : '|n') + '|' + o.material.uuid;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), c = g.clone().applyMatrix4(m);
    if (m.determinant() < 0 && c.index) { const ix = c.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } } // mirrored: keep faces facing out
    if (!buckets.has(sig)) buckets.set(sig, { mat: o.material, geos: [], objs: [] });
    const b = buckets.get(sig); b.geos.push(c); b.objs.push(o);
  });
  for (const { mat, geos, objs } of buckets.values()) {
    if (geos.length < 2) continue;
    const g = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); if (!g) continue;
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; root.add(mesh);
    for (const o of objs) o.parent.remove(o);
  }
}
