// Elemental auras for Kikis in the catch scene (owner: "can we add elemental shader effects to each Kiki? like an orange
// glow to the fire Kiki etc., just in the capture scenes"). Each element: a soft glow behind Kiki in its colour (drawn at
// Kiki's middle, so the body hides the front of it and it only shows round the edges), a rim of the same light on Kiki's
// outline, and its own little particles drifting round its sides and back (never across its face):
//   Ember: rising embers · Water: bubbles · Leaf: floating leaves · Spark: crackles · Stone: drifting grit · Moon: motes.
// The aura is added to Kiki's root, so it grows and shrinks with Kiki (in Kiki's own units: about 2.4 tall, 2.2 wide).
import * as THREE from '../vendor/three.module.min.js';
import { BODY_H, lightOnly } from './art.js';

const LOOK = {
  Ember: { glow: 0xff6a1a, rim: [1.0, 0.45, 0.12], cols: [0xffd23f, 0xff8a1f, 0xff4d1a], n: 26, size: 0.034, kind: 'rise', speed: [1.1, 1.9] },
  Water: { glow: 0x2f9bf0, rim: [0.35, 0.7, 1.0], cols: [0xbfeaff, 0x7fd0ff, 0xffffff], n: 18, size: 0.045, kind: 'bubble', speed: [0.45, 0.8] },
  Leaf: { glow: 0x46c23a, rim: [0.45, 0.95, 0.4], cols: [0x9fe85a, 0x5fc94a, 0xd6ff8a], n: 16, size: 0.04, kind: 'drift', speed: [0.25, 0.45] },
  Spark: { glow: 0xffc21a, rim: [1.0, 0.85, 0.25], cols: [0xffffff, 0xfff27a, 0xffd23f], n: 22, size: 0.032, kind: 'crackle', speed: [0, 0] },
  Stone: { glow: 0xd9a35a, rim: [0.95, 0.72, 0.42], cols: [0xe8c48a, 0xc9a06a, 0xfff0d0], n: 22, size: 0.022, kind: 'grit', speed: [0.15, 0.35] },
  Moon: { glow: 0x8c4dff, rim: [0.66, 0.45, 1.0], cols: [0xd9b8ff, 0xa97bff, 0xffffff], n: 22, size: 0.032, kind: 'orbit', speed: [0.35, 0.6] },
};
let glowTex = null, dotTex = null;
const tex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, col] of stops) g.addColorStop(o, col); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** Add an element's aura to a Kiki (its root group). Returns { update(dt, t), set visible }. */
export function addAura(kiki, element, reduced = false) {
  const L = LOOK[element] || LOOK.Leaf, g = new THREE.Group(); g.name = 'aura';
  glowTex ||= tex([[0, 'rgba(255,255,255,.9)'], [0.35, 'rgba(255,255,255,.45)'], [0.7, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]);
  dotTex ||= tex([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]);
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
  halo.onBeforeRender = (r, sc, cam) => {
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
  // the particles (in Kiki's own units; their size is in metres)
  const n = Math.round(L.n * 1.5), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), P = [];
  const spawn = (i, fresh) => {
    // round the sides and back: never in front of the face (Kiki faces +z)
    let a; do { a = Math.random() * Math.PI * 2; } while (Math.cos(a - Math.PI / 2) > 0.45 && Math.random() < 0.9);
    const r = 1.05 + Math.random() * 0.45, base = new THREE.Color(L.cols[i % L.cols.length]);
    const p = { a, r, x: Math.cos(a) * r, z: Math.sin(a) * r * 0.9 - 0.1, y: L.kind === 'rise' || L.kind === 'bubble' ? (fresh ? Math.random() * BODY_H : 0.2 + Math.random() * 0.5) : 0.3 + Math.random() * (BODY_H - 0.2),
      v: L.speed[0] + Math.random() * (L.speed[1] - L.speed[0]), life: 0, max: L.kind === 'crackle' ? 0.12 + Math.random() * 0.14 : 1.6 + Math.random() * 1.8, ph: Math.random() * 6.28, base, wait: L.kind === 'crackle' ? Math.random() * 0.8 : 0 };
    if (fresh) p.life = Math.random() * p.max;
    P[i] = p;
  };
  for (let i = 0; i < n; i++) spawn(i, true);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTex, size: L.size * 1.8, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; g.add(pts); kiki.add(g);
  const calm = reduced ? 0.35 : 1;
  return {
    group: g,
    set visible(v) { g.visible = v; rimK.value = v ? 1.25 : 0; },
    update(dt, t) {
      hu.opacity.value = 0.72 + 0.18 * Math.sin(t * (L.kind === 'crackle' ? 7 : 2.2)) + (L.kind === 'rise' ? 0.06 * Math.sin(t * 13) : 0); // (fire flickers)
      halo.scale.setScalar(5.2 * (1 + 0.05 * Math.sin(t * 1.7)));
      for (let i = 0; i < n; i++) {
        const p = P[i];
        if (p.wait > 0) { p.wait -= dt; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
        p.life += dt * calm; if (p.life > p.max) { spawn(i, false); continue; }
        const k = p.life / p.max; let fade = Math.sin(k * Math.PI);
        switch (L.kind) {
          case 'rise': p.y += p.v * dt * calm; p.x += Math.sin(t * 3 + p.ph) * 0.25 * dt; fade *= 1 - k * 0.3; break; // embers: up fast, flickering
          case 'bubble': p.y += p.v * dt * calm; p.x += Math.sin(t * 2 + p.ph) * 0.12 * dt; break;
          case 'drift': p.a += 0.25 * dt * calm; p.y += Math.sin(t * 0.9 + p.ph) * 0.15 * dt - 0.05 * dt; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; break;
          case 'crackle': fade = Math.random() < 0.6 ? 1 : 0.2; break; // flickering on and off
          case 'grit': p.y += p.v * dt * calm * 0.5; p.x += Math.sin(t + p.ph) * 0.08 * dt; fade *= 0.8; break;
          case 'orbit': p.a += p.v * dt * calm; p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r * 0.9 - 0.1; p.y += Math.sin(t * 1.3 + p.ph) * 0.1 * dt; fade *= 0.55 + 0.45 * Math.sin(t * 5 + p.ph); break;
        }
        // (round the front, fade out so nothing crosses the face)
        const front = Math.max(0, p.z) / 1.2; fade *= 1 - Math.min(1, front * front * 1.6) * (Math.abs(p.x) < 0.7 ? 1 : 0.3);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        col[i * 3] = p.base.r * fade; col[i * 3 + 1] = p.base.g * fade; col[i * 3 + 2] = p.base.b * fade;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
  };
}
