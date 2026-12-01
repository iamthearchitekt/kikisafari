// The explorer (your avatar), as a real 3D anime character. Owner, round 1: "pro anime 3D characters", "make them
// believable", "don't overdo stereotypes". Round 2: "the avatars aren't customizable enough. The bald option looks
// especially bad. Basic wear like short sleeve and long sleeve t-shirt, jeans, shorts, skirt. Male and female, basic
// sunglass options, nothing too wild."
//
// Ten generated, rigged and animated bodies: male and female, each in a short- or long-sleeve tee with jeans or shorts
// (and a skirt for the female body), all with white trainers. They were made bald so every hairstyle is a separate
// piece and bald is simply the real head. Their textures were painted with key colours (bright green tops, royal
// blue bottoms) so a shader can repaint them any colour while keeping every painted fold and shadow; skin is
// repainted the same way. Hairstyles are generated pieces on the head bone, tinted from a grey texture; a buzz cut and
// beards are painted on; hats and sunglasses are built in code. Everything is cel-shaded with ink outlines.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from '../vendor/addons/utils/SkeletonUtils.js';

export const SEXES = ['Male', 'Female'];
export const SHIRTS = ['Short sleeve', 'Long sleeve'];
export const LEGWEAR = ['Jeans', 'Shorts', 'Skirt']; // the skirt is on the female body
export const HAIRDOS = ['Bald', '(retired)', 'Short', 'Spiky', 'Undercut', 'Bob', 'Long', 'Ponytail', 'Space buns', 'Curly', 'Locs', 'Shoulder + bangs', 'Long', 'Long + bangs', 'Pigtails'];
/** The hairstyles offered for each body, in order (owner: "short shoulder length with bangs, long hair, long hair with bangs, a ponytail and pigtails for female options"). */
export const HAIR_FOR = [[0, 2, 3, 4, 6, 7, 9, 10], [11, 5, 12, 13, 7, 14, 8, 9, 10, 0]];
const HAIR_FILE = [null, null, 'short', 'spiky', 'undercut', 'bob', 'long', 'pony', 'buns', 'curly', 'locs', 'shoulder', 'longstraight', 'longbangs', 'pigtails'];
const BEARD_FILE = [null, null, 'short', 'full', 'mustache', 'goatee']; // (1 was painted stubble: retired)
const HAT_FILE = { 8: 'cap' }; // generated hats (the rest are built in code)
export const SHOES = ['Sneakers', 'Boots'];
export const SHOE_COLORS = [0xffffff, 0x1d1d22, 0x8a8f99, 0xe9dcc3, 0xc79a5b, 0x6b4a2a, 0x3e2a1c, 0xb8322a, 0x2b3a8f, 0x36b6ff, 0xff5d8f, 0x3f7a3a];
export const SHADES = ['No shades', 'Aviators', 'Classic', 'Round', 'Sport', 'Cat-eye'];
export const FRAMES = [0x1d1d22, 0x6b3f22, 0xc9a24a, 0xb9bdc6, 0xf4f1ea, 0xb8322a, 0x2b3a8f];
export const LENSES = [0x23272e, 0x4a3020, 0x2c4632, 0x2763c9, 0xc9577f, 0xd59a2a];
/** Which body file a look uses: m/f, st/lt (short or long sleeves), j/s/k (jeans, shorts, skirt). */
export const bodyKey = L => `${L.sex ? 'f' : 'm'}-${L.shirt ? 'lt' : 'st'}-${'jsk'[L.sex ? L.legs % 3 : Math.min(L.legs % 3, 1)]}`;
const ALL_BODIES = ['m-st-j', 'm-st-s', 'm-lt-j', 'm-lt-s', 'f-st-j', 'f-st-s', 'f-st-k', 'f-lt-j', 'f-lt-s', 'f-lt-k'];

// ---------- loading: each body and hairstyle on demand (yours first, the rest when they are needed) ----------
const BASE = 'assets/explorers/', bodies = {}, hairs = [], beards = [], hats = [], boots = [], pending = new Map();
let loader = null;
function fetchPart(kind, id) {
  const key = kind + id; if (pending.has(key)) return pending.get(key);
  loader ||= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const file = kind === 'body' ? `body-${id}.glb` : kind === 'beard' ? `beard-${BEARD_FILE[id]}.glb` : kind === 'hat' ? `hat-${HAT_FILE[id]}.glb` : kind === 'boots' ? 'shoe-boot.glb' : `hair-${HAIR_FILE[id]}.glb`;
  const p = loader.loadAsync(BASE + file).then(g => { if (kind === 'body') bodies[id] = prepBody(g); else if (kind === 'beard') beards[id] = prepHair(g); else if (kind === 'hat') hats[id] = prepHair(g); else if (kind === 'boots') boots[0] = prepHair(g); else hairs[id] = prepHair(g); });
  p.catch(() => pending.delete(key)); pending.set(key, p); return p;
}
/** Loads what one look needs (its body and hairstyle). */
export function preloadExplorer(L) { return Promise.all([fetchPart('body', bodyKey(L)), HAIR_FILE[L.hairdo] ? fetchPart('hair', L.hairdo) : null, BEARD_FILE[L.beard] ? fetchPart('beard', L.beard) : null, HAT_FILE[L.hat] ? fetchPart('hat', L.hat) : null, L.boots ? fetchPart('boots', 0) : null]); }
/** Loads every hairstyle and the bodies for one sex (or all), for the look picker. */
export function loadExplorerKit(sex) { return Promise.all([...ALL_BODIES.filter(k => sex == null || k[0] === 'mf'[sex]).map(k => fetchPart('body', k)), ...HAIR_FILE.map((h, i) => h ? fetchPart('hair', i) : null), ...BEARD_FILE.map((b, i) => b ? fetchPart('beard', i) : null), ...Object.keys(HAT_FILE).map(i => fetchPart('hat', +i)), fetchPart('boots', 0)]); }
/** True when makeExplorer3D(L) can build this look right now. */
export const explorerReady = L => !!bodies[bodyKey(L)] && (!HAIR_FILE[L.hairdo] || !!hairs[L.hairdo]) && (!BEARD_FILE[L.beard] || !!beards[L.beard]) && (!HAT_FILE[L.hat] || !!hats[L.hat]) && (!L.boots || !!boots[0]);

// ---------- cel shading and ink ----------
const TOON = (() => { const t = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
const INK = 0x24182f;
/** Smooth normals for the ink shell (the mesh's own normals split at every UV seam, which would crack the outline). */
export function addInkNormals(geo) {
  if (geo.attributes.inkNormal) return;
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map(), key = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
  const acc = [];
  for (let i = 0; i < p.count; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.push(a); }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = acc[i], l = Math.hypot(a[0], a[1], a[2]) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; }
  geo.setAttribute('inkNormal', new THREE.BufferAttribute(out, 3));
}
/** The ink outline: back faces pushed out along the smooth normals by a fixed share of the screen height. */
const inkMats = new Map();
export function inkMaterial(px = 0.0055) {
  if (inkMats.has(px)) return inkMats.get(px);
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 inkNormal;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_SKINNING
        vec3 inkN = (skinMatrix * vec4(inkNormal, 0.0)).xyz;
      #else
        vec3 inkN = inkNormal;
      #endif
      vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      vec2 sn = (projectionMatrix * vec4(normalize(normalMatrix * inkN), 0.0)).xy;
      gl_Position.xy += (length(sn) > 1e-5 ? normalize(sn) : vec2(0.0)) * ${px.toFixed(5)} * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => 'ink3d' + px; inkMats.set(px, m); return m;
}
function inkFor(mesh, px) {
  addInkNormals(mesh.geometry);
  const ink = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, inkMaterial(px)) : new THREE.Mesh(mesh.geometry, inkMaterial(px));
  if (mesh.isSkinnedMesh) { ink.bind(mesh.skeleton, mesh.bindMatrix); ink.frustumCulled = false; }
  ink.position.copy(mesh.position); ink.quaternion.copy(mesh.quaternion); ink.scale.copy(mesh.scale);
  ink.renderOrder = -1; ink.userData.ink = true; mesh.parent.add(ink); return ink;
}
const toon = opts => new THREE.MeshToonMaterial({ gradientMap: TOON, ...opts });
/** Presses the hair above the cap's rim in under the cap (head space): like real hair under a cap, it shows below the
 * rim only. Points above uCut are pulled inside an ellipsoid just inside the head, blending in over a short band. */
function squashUnder(m, U) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform mat4 uToHead, uFromHead; uniform float uCut, uBand; uniform vec3 uHalf;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 hp = (uToHead * vec4(transformed, 1.0)).xyz; float t = smoothstep(uCut - uBand, uCut, hp.y);
        float len = length(hp / uHalf); if (t > 0.0 && len > 1.0) { hp = mix(hp, hp / len, t); transformed = (uFromHead * vec4(hp, 1.0)).xyz; } }`); };
  const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '-squash';
}
/** Hides whatever of a hair piece is above uCut (head space): the part inside a hat. */
function cutAbove(m, U) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform mat4 uToHead; varying float vHeadY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHeadY = (uToHead * vec4(position, 1.0)).y;');
    sh.fragmentShader = 'uniform float uCut; varying float vHeadY;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vHeadY > uCut) discard;'); };
  const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '-cut';
}

// ---------- body prep (once per outfit) ----------
function prepBody(g) {
  let mesh = null; g.scene.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  g.scene.updateMatrixWorld(true);
  // Find the head from the skin weights: the box of every vertex the Head bone mostly carries, both in the mesh's own
  // (quantized) vertex space, for the repaint shader, and in the head bone's space, where hair, hats and shades go.
  const headBone = mesh.skeleton.bones.find(b => b.name === 'Head'), hj = mesh.skeleton.bones.indexOf(headBone);
  const P = mesh.geometry.attributes.position, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight;
  const attr = new THREE.Box3(), bone = new THREE.Box3(), v = new THREE.Vector3(), inv = headBone.matrixWorld.clone().invert();
  // some rigs give the head bone a turned rest pose: hair, hats and shades use an upright frame at the head instead
  const R = headBone.getWorldQuaternion(new THREE.Quaternion());
  let yMin = Infinity, yMax = -Infinity; const pts = [], neckPts = [];
  const footJ = {}; for (const [i, b] of mesh.skeleton.bones.entries()) if (/^(Left|Right)(Foot|ToeBase)$/.test(b.name)) footJ[i] = b.name.startsWith('Left') ? 'L' : 'R';
  let shoeTop = -Infinity, shoeMin = Infinity; const feet = { L: new THREE.Box3(), R: new THREE.Box3() }, fv = new THREE.Vector3();
  const nj = mesh.skeleton.bones.findIndex(b => b.name === 'neck');
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i); if (y < yMin) yMin = y; if (y > yMax) yMax = y;
    let dom = -1, best = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > best) { best = w; dom = SI.getComponent(i, k); } }
    if (footJ[dom]) { const y0 = P.getY(i); shoeTop = Math.max(shoeTop, y0); shoeMin = Math.min(shoeMin, y0); fv.fromBufferAttribute(P, i); mesh.applyBoneTransform(i, fv); fv.applyMatrix4(mesh.matrixWorld); feet[footJ[dom]].expandByPoint(fv); }
    if (dom !== hj) { if (dom === nj && i % 2 === 0) { v.fromBufferAttribute(P, i); mesh.applyBoneTransform(i, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(inv).applyQuaternion(R); neckPts.push(v.x, v.y, v.z); } continue; }
    v.fromBufferAttribute(P, i); attr.expandByPoint(v);
    mesh.applyBoneTransform(i, v); v.applyMatrix4(mesh.matrixWorld).applyMatrix4(inv).applyQuaternion(R); bone.expandByPoint(v);
    if (i % 3 === 0) pts.push(v.x, v.y, v.z);
  }
  const whole = new THREE.Box3().setFromObject(g.scene, true);
  addInkNormals(mesh.geometry);
  const clips = Object.fromEntries(g.animations.map(a => [a.name, a]));
  const parentWorld = {}; for (const b of mesh.skeleton.bones) parentWorld[b.name] = b.parent.getWorldQuaternion(new THREE.Quaternion());
  const boneToAttrY = y => attr.min.y + (y - bone.min.y) * (attr.max.y - attr.min.y) / (bone.max.y - bone.min.y);
  return { gltf: g, mesh, parentWorld, shoeTop, shoeMin, feet, headPts: new Float32Array(pts), neckPts: new Float32Array(neckPts), boneToAttrY, headBox: bone, headUpright: R.clone().invert(), attrHead: attr, attrY: [yMin, yMax], height: whole.max.y - whole.min.y, floor: whole.min.y, clips };
}
function prepHair(g) {
  const meshes = []; g.scene.traverse(o => { if (o.isMesh) { meshes.push(o); addInkNormals(o.geometry); } });
  const m = g.scene.userData.mannequin || g.userData?.mannequin;
  const box = m && m.min[0] <= m.max[0] ? new THREE.Box3(new THREE.Vector3(...m.min), new THREE.Vector3(...m.max)) : new THREE.Box3().setFromObject(g.scene, true); // (no mannequin, e.g. a boot: its own size)
  return { gltf: g, meshes, box };
}

// ---------- generated beards, rebuilt on each face ----------
// Each beard piece was made on a mannequin head; the packer stored, for every vertex, how far it stands off the
// mannequin's skin along a line from a point inside the head at mouth height (_offset). Here it is placed on our head
// the same way as the hair, then every vertex is moved to that same distance off *our* skin along its line, so the
// beard hugs this jaw: it cannot sink into the face or float off it.
const AZ = 72, EL = 48;
const dirBin = (x, y, z) => { const r = Math.hypot(x, y, z) || 1e-9, az = Math.atan2(x, z), el = Math.asin(Math.max(-1, Math.min(1, y / r)));
  return Math.min(AZ - 1, Math.floor((az + Math.PI) / (2 * Math.PI) * AZ)) + Math.min(EL - 1, Math.floor((el + Math.PI / 2) / Math.PI * EL)) * AZ; };
/** The head and neck seen from point C (head space, relative to the head box's centre): the skin's distance in each
 * direction. Used to keep hair and beards on the outside of this particular head. */
function skinMap(src, C) {
  const key = C.toArray().map(v => v.toFixed(4)).join(','); src.skin ||= {}; if (src.skin[key]) return src.skin[key];
  const hc = src.headBox.getCenter(new THREE.Vector3()), R = new Float32Array(AZ * EL);
  for (const pts of [src.headPts, src.neckPts]) for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - hc.x - C.x, y = pts[i + 1] - hc.y - C.y, z = pts[i + 2] - hc.z - C.z, k = dirBin(x, y, z); R[k] = Math.max(R[k], Math.hypot(x, y, z)); }
  for (let pass = 0; pass < 4; pass++) for (let k = 0; k < R.length; k++) if (!R[k]) { const a = k % AZ, e = Math.floor(k / AZ); let sum = 0, n = 0; for (const [da, de] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e2 = e + de; if (e2 < 0 || e2 >= EL) continue; const v = R[(a + da + AZ) % AZ + e2 * AZ]; if (v) { sum += v; n++; } } if (n) R[k] = sum / n; }
  return (src.skin[key] = R);
}
/** A hair piece's geometry for this head: any part that dips into the head (where this skull is fuller than the
 * mannequin's) is pushed back out over it, so the head never pokes through the hair. */
const UNDERCUT_LINE = 0.2; // (head heights above the head's middle)
function fittedHair(src, hairdo, o, toHead) {
  src.hairFit ||= {}; const key = hairdo + ':' + o.uuid; if (src.hairFit[key]) return src.hairFit[key];
  const hs = src.headBox.getSize(new THREE.Vector3()), C = new THREE.Vector3(0, -hs.y * 0.05, -hs.z * 0.05), R = skinMap(src, C), eps = hs.y * 0.012;
  // (a fresh full-precision copy: the loaded positions are compressed integers)
  const src0 = o.geometry, P0 = src0.attributes.position, pos = new Float32Array(P0.count * 3), v = new THREE.Vector3(), back = toHead.clone().invert(), hy = new Float32Array(P0.count), hz = new Float32Array(P0.count);
  for (let i = 0; i < P0.count; i++) {
    v.fromBufferAttribute(P0, i).applyMatrix4(toHead).sub(C); const r = v.length(), Rk = R[dirBin(v.x, v.y, v.z)];
    if (Rk && r < Rk + eps) v.multiplyScalar((Rk + eps) / (r || 1));
    hy[i] = v.y / hs.y; hz[i] = v.z / hs.z;
    v.add(C).applyMatrix4(back); pos.set([v.x, v.y, v.z], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (src0.attributes.uv) g.setAttribute('uv', src0.attributes.uv);
  let idx = src0.index ? src0.index.array : null;
  // The undercut's shaved back and sides came painted with blotchy leftovers (owner: "weird hair"): the hair stops
  // at the shaved line there, so the clean scalp shows (the fringe at the front stays).
  if (HAIR_FILE[hairdo] === 'undercut' && idx) {
    const keep = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      if (Math.max(hy[a], hy[b], hy[c]) < UNDERCUT_LINE && Math.max(hz[a], hz[b], hz[c]) < 0.15) continue; keep.push(a, b, c); }
    idx = keep;
  }
  if (idx) g.setIndex(Array.isArray(idx) ? idx : src0.index);
  g.computeVertexNormals(); addInkNormals(g);
  return (src.hairFit[key] = g);
}
const BEARD_FIT = { scale: 1.0, y: 0.0, z: 0.0, off: 1.0, per: { mustache: { scale: 0.86, y: 0.02 }, full: { scale: 0.92, off: 0.62 }, goatee: { scale: 0.84, off: 0.6 } } };
function fittedBeard(src, style) {
  src.fitted ||= {}; if (src.fitted[style]) return src.fitted[style];
  const b = beards[style], hb = src.headBox, hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
  const M = b.box, Mc = M.getCenter(new THREE.Vector3()), Ms = M.getSize(new THREE.Vector3()), f = { ...BEARD_FIT, ...(BEARD_FIT.per[BEARD_FILE[style]] || {}) };
  // placed like the hair (same width, crowns and faces lined up), then resized per style about the mouth point C
  const s0 = hs.x / Ms.x, Cm = new THREE.Vector3(Mc.x, M.min.y + 0.42 * Ms.y, Mc.z);
  const C = new THREE.Vector3((Cm.x - Mc.x) * s0, (Cm.y - M.max.y) * s0 + (hb.max.y - hc.y) + hs.y * f.y, (Cm.z - M.max.z) * s0 + (hb.max.z - hc.z) + hs.z * f.z);
  const s = s0 * f.scale, T = p => p.clone().sub(Cm).multiplyScalar(s).add(C);
  // our skin, seen from C: the farthest head or neck point in each direction
  const R = new Float32Array(AZ * EL);
  for (const pts of [src.headPts, src.neckPts]) for (let i = 0; i < pts.length; i += 3) { const x = pts[i] - hc.x - C.x, y = pts[i + 1] - hc.y - C.y, z = pts[i + 2] - hc.z - C.z, k = dirBin(x, y, z); R[k] = Math.max(R[k], Math.hypot(x, y, z)); }
  for (let pass = 0; pass < 4; pass++) for (let k = 0; k < R.length; k++) if (!R[k]) { const a = k % AZ, e = Math.floor(k / AZ); let sum = 0, n = 0; for (const [da, de] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e2 = e + de; if (e2 < 0 || e2 >= EL) continue; const v = R[(a + da + AZ) % AZ + e2 * AZ]; if (v) { sum += v; n++; } } if (n) R[k] = sum / n; }
  const parts = [];
  b.gltf.scene.updateMatrixWorld(true);
  for (const o of b.meshes) {
    const g = o.geometry, P = g.attributes.position, O = g.attributes._offset, pos = new Float32Array(P.count * 3), v = new THREE.Vector3(), eps = hs.y * 0.004;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const q = T(v).sub(C), r = q.length(), Rk = R[dirBin(q.x, q.y, q.z)];
      const want = Rk ? Rk + Math.max(0, O ? O.getX(i) : 0) * s * f.off + eps : r;
      q.multiplyScalar(want / (r || 1)).add(C); pos.set([q.x, q.y, q.z], i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (g.attributes.uv) geo.setAttribute('uv', g.attributes.uv);
    if (g.index) geo.setIndex(g.index);
    geo.computeVertexNormals(); addInkNormals(geo);
    parts.push({ geo, map: o.material.map });
  }
  return (src.fitted[style] = parts);
}

// ---------- the repaint shader ----------
// where things are on each head, in head coordinates (-1..1 from chin-and-neck to crown): brows from/to, the hairline
// at the forehead, and at the nape
const FACE = [[-0.1, 0.02, 0.34, -0.4], [-0.1, 0.02, 0.34, -0.4]];
const hex3 = c => new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); // sRGB 0..1, as written
function bodyMaterial(src, L, debug = 0) {
  const tex = src.mesh.material.map, hc = src.attrHead.getCenter(new THREE.Vector3()), hh = src.attrHead.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const [y0, y1] = src.attrY, at = f => y0 + (y1 - y0) * f;
  const m = toon({ map: tex });
  const U = {
    uTop: { value: hex3(L.top) }, uBot: { value: hex3(L.bottom) }, uSkin: { value: hex3(L.skinC) }, uHair: { value: hex3(L.hairC) },
    uHeadC: { value: hc }, uHeadH: { value: hh }, uTopMin: { value: at(0.45) }, uBotMax: { value: at(0.6) },
    uFace: { value: new THREE.Vector4(...(FACE[L.sex] || FACE[0])) }, uHatCut: { value: 1e9 }, uFootCut: { value: L.boots ? src.shoeTop + (src.shoeTop - src.shoeMin) * 0.02 : -1e9 }, uShoe: { value: hex3(L.shoeC ?? 0xffffff) }, uShoeTop: { value: src.shoeTop }, uSoleTop: { value: src.shoeMin + (src.shoeTop - src.shoeMin) * 0.25 }, uBeard: { value: L.beard || 0 }, uDebug: { value: debug },
  };
  m.userData.uniforms = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vKPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKPos = position;');
    sh.fragmentShader = `varying vec3 vKPos;
      uniform vec3 uTop, uBot, uSkin, uHair, uHeadC, uHeadH; uniform vec4 uFace; uniform float uTopMin, uBotMax, uBeard, uDebug, uHatCut, uFootCut, uShoeTop, uSoleTop; uniform vec3 uShoe;
      vec3 kHsv(vec3 c) { vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
        vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x); }
      float kHue(float h, float c, float w) { float d = abs(h - c); d = min(d, 1.0 - d); return 1.0 - smoothstep(w * 0.55, w, d); }
      float kHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      vec3 kLin(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
    ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 sc = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)), hsv = kHsv(sc);
        if (vKPos.y > uHatCut || vKPos.y < uFootCut) discard; // inside a hat, or a boot
        vec3 q = (vKPos - uHeadC) / uHeadH; // -1..1 across the head
        float sat = smoothstep(0.30, 0.46, hsv.y);
        float wTop = kHue(hsv.x, 0.27, 0.10) * sat * step(uTopMin, vKPos.y);
        float wBot = kHue(hsv.x, 0.625, 0.085) * sat * (1.0 - step(uBotMax, vKPos.y));
        float wSkin = kHue(hsv.x, 0.075, 0.065) * smoothstep(0.08, 0.17, hsv.y) * (1.0 - smoothstep(0.66, 0.8, hsv.y)) * smoothstep(0.28, 0.42, hsv.z);
        vec3 col = sc;
        col = mix(col, uTop * clamp(hsv.z / 0.86, 0.0, 1.25), wTop);
        col = mix(col, uBot * clamp(hsv.z / 0.70, 0.0, 1.35), wBot);
        col = mix(col, uSkin * clamp(hsv.z / 0.93, 0.0, 1.15), wSkin);
        // the sneakers in the chosen colour (the white upper; the sole stays white)
        float wShoe = (1.0 - step(uShoeTop, vKPos.y)) * step(uSoleTop, vKPos.y) * (1.0 - smoothstep(0.16, 0.28, hsv.y)) * smoothstep(0.42, 0.6, hsv.z);
        col = mix(col, uShoe * clamp(hsv.z / 0.9, 0.0, 1.12), wShoe);
        // (no paint on the face or scalp: hair and beards are all real 3D pieces)
        if (uDebug > 2.5) { float b = floor((q.y + 0.4) * 20.0); col = mod(b, 2.0) < 0.5 ? vec3(1.0, 0.2, 0.2) : vec3(0.2, 0.4, 1.0); if (abs(q.y) < 0.012) col = vec3(1.0); if (abs(q.y - 0.2) < 0.012) col = vec3(1.0, 1.0, 0.0); if (abs(q.y + 0.2) < 0.012) col = vec3(0.0, 1.0, 0.0); col = mix(sc, col, 0.55); }
        else if (uDebug > 1.5) { float b = floor(-q.y * 10.0); col = b == 3.0 ? vec3(1,0,1) : b == 4.0 ? vec3(1,1,0) : b == 5.0 ? vec3(1,0,0) : b == 6.0 ? vec3(0,1,0) : b == 7.0 ? vec3(0,0,1) : b == 8.0 ? vec3(0,1,1) : b == 9.0 ? vec3(1,0.5,0) : sc;
          if (abs(fract(q.x * 5.0 + 0.5) - 0.5) < 0.03) col = vec3(0.0); if (abs(q.z - 0.5) < 0.02) col = vec3(1.0); }
        else if (uDebug > 0.5) col = vec3(wTop, wBot, wSkin);
        diffuseColor.rgb = kLin(col);
      }`);
  };
  m.customProgramCacheKey = () => 'explorer-body';
  return m;
}

// ---------- hats and shades (built in code, fitted to the head) ----------
function buildHat(kind, color, r) {
  const g = new THREE.Group(), M = c => toon({ color: c }), dk = (c, k) => new THREE.Color(c).multiplyScalar(k);
  const sph = (rad, m, ws = 24, hs = 16, ...a) => new THREE.Mesh(new THREE.SphereGeometry(rad, ws, hs, ...a), m);
  const cyl = (r0, r1, h, m, seg = 28, open = false) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), m);
  const m = M(color);
  if (kind === 1) { // bucket hat: soft crown and a sloping brim
    const crown = cyl(r * 0.86, r * 1.0, r * 0.62, m); crown.position.y = r * 0.42; g.add(crown);
    const top = sph(r * 0.86, m, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); top.scale.y = 0.32; top.position.y = r * 0.73; g.add(top);
    const brim = cyl(r * 1.0, r * 1.42, r * 0.3, toon({ color, side: THREE.DoubleSide }), 32, true); brim.position.y = r * 0.0; g.add(brim);
  } else if (kind === 2) { // trucker cap
    const dome = sph(r * 1.04, m, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale.y = 0.86; dome.position.y = r * 0.05; g.add(dome);
    const front = sph(r * 1.05, M(0xffffff), 20, 10, Math.PI * 0.2, Math.PI * 0.6, 0.12, Math.PI / 2 - 0.12); front.scale.y = 0.87; front.position.y = r * 0.05; g.add(front);
    const bill = cyl(r * 0.72, r * 0.72, r * 0.08, m, 26); bill.geometry = new THREE.CylinderGeometry(r * 0.72, r * 0.72, r * 0.08, 26, 1, false, -Math.PI / 2, Math.PI); bill.position.set(0, r * 0.12, r * 0.86); bill.rotation.x = 0.1; g.add(bill);
  } else if (kind === 3) { // beanie
    const dome = sph(r * 1.06, m, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale.y = 0.85; g.add(dome);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.14, 10, 32), M(dk(color, 0.82))); cuff.rotation.x = Math.PI / 2; cuff.position.y = r * 0.06; g.add(cuff);
  } else if (kind === 4 || kind === 7) { // cowboy hat, or the rangers' flat wide brim
    const cow = kind === 4;
    const crown = cyl(r * 0.78, r * 1.0, r * 0.7, m); crown.position.y = r * 0.42; crown.scale.z = cow ? 0.88 : 1; g.add(crown);
    const top = sph(r * 0.78, m, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); top.scale.set(1, cow ? 0.2 : 0.3, cow ? 0.88 : 1); top.position.y = r * 0.77; g.add(top);
    const brim = cyl(r * 1.5, r * 1.5, r * 0.07, m, 36); brim.position.y = r * 0.08; if (cow) brim.scale.set(1, 1, 0.8); g.add(brim);
    if (cow) for (const s of [-1, 1]) { const wing = cyl(r * 0.6, r * 0.6, r * 0.07, m, 20); wing.scale.set(1, 1, 1.5); wing.position.set(s * r * 1.15, r * 0.22, 0); wing.rotation.z = -s * 0.55; g.add(wing); }
    const band = cyl(r * 1.005, r * 1.005, r * 0.14, M(cow ? 0x1f1f2e : dk(color, 0.62))); band.position.y = r * 0.16; g.add(band);
  } else if (kind === 5) { // flower crown
    const vine = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.045, 6, 36), M(0x3fae2a)); vine.rotation.x = Math.PI / 2 - 0.3; vine.position.set(0, r * 0.12, -r * 0.05); g.add(vine);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, f = new THREE.Group(); f.position.set(Math.cos(a) * r, r * 0.12 + Math.sin(a) * r * Math.sin(0.3), -r * 0.05 + Math.sin(a) * r * Math.cos(0.3)); g.add(f);
      const pc = [color, 0xffffff, 0xffcf2e][i % 3]; for (let p = 0; p < 5; p++) { const pa = p / 5 * Math.PI * 2, petal = sph(r * 0.09, M(pc), 8, 6); petal.position.set(Math.cos(pa) * r * 0.09, r * 0.03, Math.sin(pa) * r * 0.09); petal.scale.set(1, 0.5, 1); f.add(petal); }
      const mid = sph(r * 0.06, M(0xffa400), 8, 6); mid.position.y = r * 0.06; f.add(mid);
    }
  } else if (kind === 6) { // bandana headband, knotted at the back
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.11, 8, 36), m); band.rotation.x = Math.PI / 2 - 0.2; band.position.set(0, r * 0.12, -r * 0.03); band.scale.set(1, 1, 1.05); g.add(band);
    const knot = sph(r * 0.15, m, 10, 8); knot.position.set(0, -r * 0.05, -r * 1.05); g.add(knot);
    for (const s of [-1, 1]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(r * 0.18, r * 0.45, r * 0.04), m); tail.position.set(s * r * 0.1, -r * 0.3, -r * 1.07); tail.rotation.z = s * 0.3; g.add(tail); }
  }
  return g;
}
/** Everyday sunglasses: aviators, classic (wayfarer-style), round, a sport wrap, cat-eye. w is the face width at the
 * eyes; the glasses face +z with the lenses' middle at the origin. */
function lensShape(kind) {
  const p = new THREE.Shape();
  if (kind === 1) { p.moveTo(-0.48, 0.3); p.bezierCurveTo(-0.2, 0.38, 0.3, 0.38, 0.5, 0.3); p.bezierCurveTo(0.56, 0.0, 0.42, -0.42, 0.1, -0.47); p.bezierCurveTo(-0.22, -0.5, -0.5, -0.24, -0.5, 0.06); p.closePath(); }
  else if (kind === 2) { p.moveTo(-0.5, 0.3); p.lineTo(0.53, 0.34); p.quadraticCurveTo(0.55, 0.34, 0.53, 0.25); p.lineTo(0.43, -0.28); p.quadraticCurveTo(0.4, -0.34, 0.32, -0.34); p.lineTo(-0.36, -0.32); p.quadraticCurveTo(-0.44, -0.31, -0.45, -0.24); p.lineTo(-0.52, 0.22); p.quadraticCurveTo(-0.53, 0.3, -0.5, 0.3); }
  else if (kind === 3) p.absarc(0, 0, 0.4, 0, Math.PI * 2, false);
  else if (kind === 5) { p.moveTo(-0.47, 0.16); p.bezierCurveTo(-0.2, 0.3, 0.3, 0.32, 0.58, 0.44); p.bezierCurveTo(0.56, 0.1, 0.46, -0.3, 0.2, -0.33); p.bezierCurveTo(-0.15, -0.36, -0.45, -0.25, -0.47, 0.16); }
  return p;
}
function grow(shape, k) { const pts = shape.getPoints(24), c = pts.reduce((a, v) => a.add(v), new THREE.Vector2()).divideScalar(pts.length); const s = new THREE.Shape(pts.map(v => v.clone().sub(c).multiplyScalar(k).add(c))); return s; }
function buildShades(kind, frameC, lensC, w) {
  const g = new THREE.Group(), L = w * 0.36, frameM = toon({ color: frameC });
  const mirror = lensC === LENSES[3];
  const lensM = new THREE.MeshBasicMaterial({ color: lensC, transparent: true, opacity: mirror ? 0.95 : 0.88, side: THREE.DoubleSide });
  const shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: mirror ? 0.55 : 0.3, side: THREE.DoubleSide });
  const thick = { 1: 1.07, 2: 1.2, 3: 1.1, 5: 1.2 }[kind] || 1.1, depth = kind === 1 || kind === 3 ? 0.04 : 0.07;
  const lensAt = x => { const grp = new THREE.Group(); grp.position.set(x * L * 0.58, 0, -Math.abs(x) * L * 0.06); grp.rotation.y = -x * 0.14; g.add(grp); return grp; };
  if (kind === 4) { // sport: one curved shield across both eyes
    const sh = new THREE.Shape(); sh.moveTo(-1.25, 0.18); sh.bezierCurveTo(-0.6, 0.36, 0.6, 0.36, 1.25, 0.18); sh.bezierCurveTo(1.3, -0.1, 1.05, -0.38, 0.6, -0.36); sh.bezierCurveTo(0.25, -0.34, 0.15, -0.12, 0, -0.12); sh.bezierCurveTo(-0.15, -0.12, -0.25, -0.34, -0.6, -0.36); sh.bezierCurveTo(-1.05, -0.38, -1.3, -0.1, -1.25, 0.18);
    const geo = new THREE.ShapeGeometry(sh, 24), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -x * x * 0.22); } // wrap round the face
    geo.computeVertexNormals();
    const lens = new THREE.Mesh(geo, lensM); lens.scale.setScalar(L); lens.userData.noInk = true; g.add(lens);
    const top = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 40, Math.PI * 0.62), frameM); top.rotation.z = Math.PI * 0.19; top.scale.set(L * 1.32, L * 0.3, L); top.position.set(0, -L * 0.02, -L * 0.12); g.add(top);
    const shine = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.5, L * 0.06), shineM); shine.position.set(-L * 0.5, L * 0.12, L * 0.02); shine.rotation.z = 0.5; shine.userData.noInk = true; g.add(shine);
  } else {
    const lensSh = lensShape(kind);
    for (const x of [-1, 1]) {
      const grp = lensAt(x), sx = x > 0 ? 1 : -1; // mirror the left lens so the outer corners match
      const rimSh = grow(lensSh, thick); rimSh.holes.push(new THREE.Path(lensSh.getPoints(24)));
      const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(rimSh, { depth, bevelEnabled: false, curveSegments: 12 }), frameM); rim.scale.set(sx * L, L, L); rim.position.z = -depth * L / 2; grp.add(rim);
      const lens = new THREE.Mesh(new THREE.ShapeGeometry(lensSh, 16), lensM); lens.scale.set(sx * L, L, L); lens.userData.noInk = true; grp.add(lens);
      const shine = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.34, L * 0.06), shineM); shine.position.set(-sx * L * 0.12, L * 0.12, L * 0.01); shine.rotation.z = 0.55 * sx; shine.userData.noInk = true; grp.add(shine);
    }
    const bridgeW = L * 0.36;
    if (kind === 1) for (const y of [0.24, 0.31]) { const b = new THREE.Mesh(new THREE.BoxGeometry(bridgeW, L * 0.025, L * 0.025), frameM); b.position.set(0, y * L, 0); g.add(b); } // aviators: a double bridge
    else { const b = new THREE.Mesh(new THREE.TorusGeometry(bridgeW / 2, L * (kind === 3 ? 0.025 : 0.05), 6, 12, Math.PI), frameM); b.position.set(0, L * 0.06, 0); g.add(b); }
  }
  // the arms, back to the ears
  for (const x of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(L * 0.05, L * 0.07, w * 0.62), frameM); arm.position.set(x * w * 0.47, L * 0.18, -w * 0.31); arm.rotation.y = x * 0.06; g.add(arm); }
  g.userData.glow = [];
  return g;
}

// ---------- tuning: how the hair pieces sit on the head (head-bone space, fractions of the head box) ----------
const HAIR_FIT = { scale: 1.0, y: 0.16, z: -0.12,
  per: { pigtails: { y: 0.06 }, short: { y: 0.04 }, curly: { y: 0.04 } },
  // on the female head (a little rounder at the back), the styles first made for the male one sit lower and larger
  perF: { short: { scale: 1.06, y: 0.04 }, curly: { scale: 1.06, y: 0.04 }, spiky: { scale: 1.06, y: 0.04 }, locs: { scale: 1.06, y: 0.04 }, undercut: { scale: 1.06, y: 0.04 } } };
const CAP_FIT = { scale: 1.03, y: -0.035, z: 0.0 };
const BOOT_FIT = { len: 0.9, wide: 0.98, z: 0.0 };
const SHADE_FIT = { w: 0.8, y: 0.09, z: 0.46 }; // width share of the head box, height (head coords, from the brows), depth
export const _tune = { HAIR_FIT, SHADE_FIT, FACE, BEARD_FIT, CAP_FIT, BOOT_FIT }; // for the dev viewer

/**
 * An explorer about 1 unit tall, feet at y = 0, facing +z. L is a full look (see art.js lookOf): sex, shirt, legs,
 * hairdo, hairC, top, bottom, skinC, beard, hat, hatC, glasses, glassC, lensC. userData.update(dt, speed) walks or idles.
 */
export function makeExplorer3D(L, opts = {}) {
  const src = bodies[bodyKey(L)];
  const root = new THREE.Group(), model = cloneSkinned(src.gltf.scene);
  const k = 1 / src.height; model.scale.setScalar(k); model.position.y = -src.floor * k; root.add(model);
  let mesh = null; model.traverse(o => { if (o.isSkinnedMesh) mesh = o; });
  mesh.material = bodyMaterial(src, L, opts.debug); mesh.frustumCulled = false; mesh.castShadow = false;
  const bodyInk = opts.noInk ? null : inkFor(mesh);
  // the outline follows the same cuts as the body (inside a hat, inside a boot)
  if (bodyInk) {
    const U = mesh.material.userData.uniforms, m = bodyInk.material.clone(), prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.uHatCut = U.uHatCut; sh.uniforms.uFootCut = U.uFootCut;
      sh.vertexShader = 'varying float vKY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKY = position.y;');
      sh.fragmentShader = 'uniform float uHatCut, uFootCut; varying float vKY;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vKY > uHatCut || vKY < uFootCut) discard;'); };
    m.customProgramCacheKey = () => 'ink-body-cut'; bodyInk.material = m;
  }
  /** Hides the body's head above y (head space), outline included: under a hat. */
  const hideHeadAbove = y => { mesh.material.userData.uniforms.uHatCut.value = src.boneToAttrY(y + hc.y); };
  const headBone = mesh.skeleton.bones.find(b => b.name === 'Head');
  const hb = src.headBox, hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
  const attach = new THREE.Group(); attach.quaternion.copy(src.headUpright); attach.position.copy(hc).applyQuaternion(src.headUpright); headBone.add(attach); // the middle of the head, upright
  // hair
  const hairName = HAIR_FILE[L.hairdo], hairSrc = hairName && hairs[L.hairdo];
  const r = hs.x * 0.5, brimY = hs.y * 0.1, crowned = [1, 2, 3, 4, 7, 8].includes(L.hat); // hats whose crown hides the hair above their band
  const cloud = []; for (let i = 0; i < src.headPts.length; i += 3) cloud.push(src.headPts[i] - hc.x, src.headPts[i + 1] - hc.y, src.headPts[i + 2] - hc.z);
  // a generated cap: placed on the head like a hairstyle; the hair is hidden above the cap's rim
  let capPiece = null, cut = brimY + hs.y * 0.02;
  if (HAT_FILE[L.hat] && hats[L.hat]) {
    const H = hats[L.hat]; capPiece = H.gltf.scene.clone(true);
    const mb = H.box, mc = mb.getCenter(new THREE.Vector3()), ms = mb.getSize(new THREE.Vector3()), s = hs.x / ms.x * CAP_FIT.scale;
    capPiece.scale.setScalar(s); capPiece.position.set(-mc.x * s, (hb.min.y - hc.y) - mb.min.y * s + hs.y * CAP_FIT.y, (hb.max.z - hc.z) - mb.max.z * s + hs.z * CAP_FIT.z);
    capPiece.updateMatrixWorld(true);
    // the rim: the lowest point of the crown at the back and sides (the brim sticks out in front)
    let rim = Infinity; const v = new THREE.Vector3();
    capPiece.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.z < hs.z * 0.15) rim = Math.min(rim, v.y); } });
    if (rim < Infinity) cut = rim + hs.y * 0.03;
  }
  if (hairSrc) {
    const piece = hairSrc.gltf.scene.clone(true), mb = hairSrc.box, mc = mb.getCenter(new THREE.Vector3()), ms = mb.getSize(new THREE.Vector3());
    const f = { ...HAIR_FIT, ...(HAIR_FIT.per[hairName] || {}), ...(L.sex && HAIR_FIT.perF ? HAIR_FIT.perF[hairName] || {} : {}) };
    // the mannequin's face is matched to ours: same width (our box has ears too), face fronts and jaws lined up
    const s = (hs.x / ms.x) * 0.86 * f.scale; piece.scale.setScalar(s);
    piece.position.set(-mc.x * s, (hb.min.y - hc.y) - mb.min.y * s + hs.y * f.y, (hb.max.z - hc.z) - mb.max.z * s + hs.z * f.z);
    piece.updateMatrixWorld(true); // (not attached yet, so this is head space)
    const meshes = []; piece.traverse(o => { if (o.isMesh) meshes.push(o); });
    if (L.hat) { const v = new THREE.Vector3(); for (const o of meshes) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 2) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); cloud.push(v.x, v.y, v.z); } } }
    for (const o of meshes) {
      o.geometry = fittedHair(src, L.hairdo, hairSrc.meshes[meshes.indexOf(o)] || o, o.matrixWorld);
      // (both sides: through a parting you see hair, not the outline behind it)
      const hm = toon({ color: L.hairC, map: o.material.map, side: THREE.DoubleSide }), U = L.hat && crowned ? { uCut: { value: cut }, uToHead: { value: o.matrixWorld.clone() } } : null;
      const SQ = capPiece ? { uCut: { value: cut }, uBand: { value: hs.y * 0.08 }, uHalf: { value: new THREE.Vector3(hs.x * 0.47, hs.y * 0.5, hs.z * 0.47) }, uToHead: { value: o.matrixWorld.clone() }, uFromHead: { value: o.matrixWorld.clone().invert() } } : null;
      const press = mat => { if (SQ) squashUnder(mat, SQ); else if (U) cutAbove(mat, U); };
      press(hm); o.material = hm;
      if (!opts.noInk && hairName !== 'locs') { const ink = inkFor(o, 0.004); if (SQ || U) { ink.material = ink.material.clone(); press(ink.material); } } // (locs: the outline showed through the gaps)
    }
    const holder = new THREE.Group(); holder.add(piece); attach.add(holder);
  }
  if (capPiece) {
    // big hair: the cap grows (about its rim) until it covers the hair where it sits
    const span = (pts, y0, y1) => { let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < pts.length; i += 3) { const y = pts[i + 1]; if (y < y0 || y > y1) continue; x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); } return x1 - x0; };
    const capPts = [], v = new THREE.Vector3(); capPiece.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += 2) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.z < hs.z * 0.15) capPts.push(v.x, v.y, v.z); } });
    const capW = span(capPts, cut, cut + hs.y * 0.12), hairW = span(cloud, cut, cut + hs.y * 0.12), k = Math.min(1.06, Math.max(1, hairW / (capW || 1) * 0.92));
    const holder = new THREE.Group(); holder.position.set(0, cut, 0); holder.scale.setScalar(k); capPiece.position.y -= cut; holder.add(capPiece); attach.add(holder);
    const hm = M => toon({ color: L.hatC, map: M.material.map });
    capPiece.traverse(o => { if (o.isMesh) { o.material = hm(o); if (!opts.noInk) inkFor(o, 0.004); } });
    // (the head stays: the cap fits it, and it shows through the strap opening at the back)
  } else if (L.hat) {
    // the hat's band is an ellipse round everything (head and hair) at the height it sits
    const band = (y0, y1) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < cloud.length; i += 3) { const y = cloud[i + 1]; if (y < y0 || y > y1) continue; x0 = Math.min(x0, cloud[i]); x1 = Math.max(x1, cloud[i]); z0 = Math.min(z0, cloud[i + 2]); z1 = Math.max(z1, cloud[i + 2]); }
      return x0 === Infinity ? { cx: 0, cz: 0, rx: hs.x / 2, rz: hs.z / 2 } : { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 }; };
    const y = crowned ? brimY : brimY + hs.y * 0.14, bd = band(y - hs.y * 0.05, y + hs.y * 0.05), k = crowned ? 1.05 : 1.0;
    const hat = buildHat(L.hat, L.hatC, bd.rx * k); hat.scale.set(1, 1, Math.max(0.8, Math.min(1.4, bd.rz / bd.rx))); hat.position.set(bd.cx, y - (crowned ? hs.y * 0.02 : 0), bd.cz); attach.add(hat);
    if (crowned) hideHeadAbove(cut);
    if (!opts.noInk) { const list = []; hat.traverse(o => { if (o.isMesh) list.push(o); }); list.forEach(o => inkFor(o, 0.004)); }
  }
  if (L.glasses) {
    const F = FACE[L.sex] || FACE[0], sh = buildShades(L.glasses, L.glassC, L.lensC ?? LENSES[0], hs.x * SHADE_FIT.w); sh.position.set(0, (F[0] + SHADE_FIT.y) * hs.y / 2, hs.z * SHADE_FIT.z); attach.add(sh);
    if (!opts.noInk) { const list = []; sh.traverse(o => { if (o.isMesh && !o.userData.noInk) list.push(o); }); list.forEach(o => inkFor(o, 0.003)); }
  }
  // boots: the generated boot, sized to each foot's sneaker (which is hidden) and carried by the foot bone
  if (L.boots && boots[0]) {
    model.updateMatrixWorld(true);
    const B = boots[0], bb = B.box, bc = bb.getCenter(new THREE.Vector3()), bs = bb.getSize(new THREE.Vector3());
    for (const side of ['L', 'R']) {
      const fb = src.feet[side].clone().applyMatrix4(model.matrixWorld), fc = fb.getCenter(new THREE.Vector3()), fs = fb.getSize(new THREE.Vector3());
      if (fb.isEmpty()) continue;
      const sz = fs.z * BOOT_FIT.len / bs.z, sx = fs.x * BOOT_FIT.wide / bs.x;
      const boot = B.gltf.scene.clone(true); boot.scale.set(side === 'L' ? sx : -sx, sz, sz); // the right boot is the left one mirrored
      boot.position.set(fc.x - bc.x * (side === 'L' ? sx : -sx), fb.min.y - bb.min.y * sz, fc.z - bc.z * sz + fs.z * BOOT_FIT.z);
      root.add(boot); boot.updateMatrixWorld(true);
      const bm = toon({ color: L.shoeC ?? 0x6b4a2a, side: THREE.DoubleSide });
      boot.traverse(o => { if (o.isMesh) { const m = bm.clone(); m.map = o.material.map; o.material = m; if (!opts.noInk) inkFor(o, 0.003); } });
      mesh.skeleton.bones.find(b => b.name === (side === 'L' ? 'LeftFoot' : 'RightFoot')).attach(boot);
    }
  }
  // facial hair: a generated beard rebuilt on this face
  if (BEARD_FILE[L.beard] && beards[L.beard]) for (const part of fittedBeard(src, L.beard)) {
    const m = new THREE.Mesh(part.geo, toon({ color: L.hairC, map: part.map })); attach.add(m);
    if (!opts.noInk) inkFor(m, 0.003);
  }
  // animation: the generated walk, and a calm standing pose made here (arms relaxed at the sides, breathing, a
  // look around now and then), cross-faded by speed
  const mixer = new THREE.AnimationMixer(model), walk = mixer.clipAction(src.clips.walk); walk.play();
  const bones = model.getObjectByProperty('isSkinnedMesh', true).skeleton.bones, rest = bones.map(b => [b.quaternion.clone(), b.position.clone()]);
  const byName = Object.fromEntries(bones.map((b, i) => [b.name, i])), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), idleQ = new THREE.Quaternion();
  /** world-space turn of one bone about its own pivot, as a local rotation on top of its rest pose */
  const turn = (name, axis, ang, out) => { const pw = src.parentWorld[name]; qa.setFromAxisAngle(axis, ang); return out.copy(pw).invert().multiply(qa).multiply(pw).multiply(rest[byName[name]][0]); };
  const seed = Math.random() * 100;
  let w = 0, t = 0;
  function standing(name, out) {
    const tt = t + seed, breathe = Math.sin(tt * 1.6), look = Math.sin(tt * 0.31) * Math.sin(tt * 0.17 + 1);
    switch (name) {
      case 'LeftArm': return turn(name, Z, -0.24 + breathe * 0.015, out); // (arms hang just clear of the body: closer, the hands sank into the hips)
      case 'RightArm': return turn(name, Z, 0.24 - breathe * 0.015, out);
      case 'LeftForeArm': return turn(name, X, 0.12, out);
      case 'RightForeArm': return turn(name, X, 0.12, out);
      case 'Spine01': return turn(name, X, breathe * 0.012, out);
      case 'Head': return turn(name, Y, look * 0.35, out);
      default: return null;
    }
  }
  root.userData = {
    look: L, head: attach, mixer, model,
    update(dt, speed = 0) {
      t += dt; const target = Math.min(1, speed / 0.6); w += (target - w) * Math.min(1, dt * 6); if (w < 0.002) w = 0;
      walk.timeScale = 0.8 + Math.min(1.2, speed / 1.4) * 0.6;
      if (w > 0) mixer.update(dt);
      for (let i = 0; i < bones.length; i++) {
        const b = bones[i], [rq, rp] = rest[i], iq = standing(b.name, idleQ) || rq;
        if (w === 0) { b.quaternion.copy(iq); if (i === 0 || b.name === 'Hips') b.position.copy(rp); }
        else { b.quaternion.slerpQuaternions(iq, qb.copy(b.quaternion), w); if (b.name === 'Hips') b.position.lerpVectors(rp, b.position, w); }
      }
    },
  };
  return root;
}
