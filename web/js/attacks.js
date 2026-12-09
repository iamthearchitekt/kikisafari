// Battle attacks with their own looks (owner: "the Kiki battles of them throwing these little balls at each other is very
// underwhelming", "every Kiki needs its own attack power with shaders", "the regular attack can be a subtle one and the
// charged one needs to be grandiose and have big impact visually and haptically").
//
// A quick attack is subtle: a few little pieces of the Kiki's element (leaves, droplets, embers, sparks, pebbles,
// glimmers) arc over to the foe and land with a soft puff. A charged attack is the big moment: the battle pauses, the
// camera pushes in, the screen dims, the attacker charges up in a ring of light with a rising rumble, then its signature
// move, drawn with shaders, crashes into the foe with a flash in its element's colour, a heavy shake and a long buzz.
//
// Each attack is an effect: { impact (seconds in, when it lands), update(dt) → false once it has finished }. The battle
// (battle.js) runs them, shows the damage at the impact, and pauses itself while a charged one plays.
// All the glowing shaders only add light (art.js lightOnly), so the see-through sky behind a battle never turns black.
import * as THREE from '../vendor/three.module.min.js';
import { lightOnly, elementShape, ELEMENT_FX, SOLID_SHAPES } from './art.js';

// ---------- little textures, drawn once ----------
const TEX = {};
function tex(key, draw, S = 64) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); draw(g, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (TEX[key] = t);
}
const dotTex = () => tex('dot', (g, S) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); });
const starTex = () => tex('star', (g, S) => { g.translate(S / 2, S / 2); const r = g.createRadialGradient(0, 0, 0, 0, 0, S / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? S * 0.1 : S * 0.5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); });
const leafTex = () => tex('leaf', (g, S) => { g.translate(S / 2, S / 2); g.rotate(-0.6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -S * 0.42); g.quadraticCurveTo(S * 0.3, 0, 0, S * 0.42); g.quadraticCurveTo(-S * 0.3, 0, 0, -S * 0.42); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -S * 0.36); g.lineTo(0, S * 0.36); g.stroke(); });
const petalTex = () => tex('petal', (g, S) => { const r = g.createLinearGradient(0, 0, 0, S); r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#ffd0ea'); g.fillStyle = r; g.translate(S / 2, S / 2);
  g.beginPath(); g.moveTo(0, S * 0.45); g.bezierCurveTo(S * 0.42, S * 0.1, S * 0.3, -S * 0.42, 0, -S * 0.3); g.bezierCurveTo(-S * 0.3, -S * 0.42, -S * 0.42, S * 0.1, 0, S * 0.45); g.fill(); });
const dropTex = () => tex('drop', (g, S) => { g.translate(S / 2, S / 2); const r = g.createRadialGradient(-S * 0.08, 0, 0, 0, S * 0.08, S * 0.34); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,.35)'); g.fillStyle = r;
  g.beginPath(); g.moveTo(0, -S * 0.42); g.quadraticCurveTo(S * 0.3, S * 0.05, 0, S * 0.36); g.quadraticCurveTo(-S * 0.3, S * 0.05, 0, -S * 0.42); g.fill(); });

const sprite = (map, color, size, glow = false) => {
  const m = new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); s.renderOrder = 6; return s;
};
const ease = k => 1 - Math.pow(1 - k, 3), arc = (a, b, k, h) => new THREE.Vector3().lerpVectors(a, b, k).add(new THREE.Vector3(0, Math.sin(k * Math.PI) * h, 0));
const clamp01 = x => Math.max(0, Math.min(1, x));

/** A group of objects that all go when the effect ends. */
function holder(scene) {
  const g = new THREE.Group(); scene.add(g);
  return { g, done() { scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } };
}

// ---------- shaders ----------
const BILL = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const NOISE = `float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += nn(p) * a; p *= 2.03; a *= .5; } return s; }`;
const OUT = 'vec3 o = clamp(col, 0., 1.); gl_FragColor = vec4(o, max(o.r, max(o.g, o.b)));'; // (light only)
/** A camera-facing sheet with a shader (its uniforms: t, k, and color). Drawn over the ground and the Kikis: a sheet
 *  standing in the ground was sliced off flat where it met it. */
function billboard(frag, color, size) {
  const u = { t: { value: 0 }, k: { value: 0 }, color: { value: new THREE.Color(color) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), lightOnly(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: BILL, fragmentShader: frag })));
  m.scale.setScalar(size); m.renderOrder = 7; m.userData.u = u;
  m.onBeforeRender = (r, s, cam) => m.quaternion.copy(cam.quaternion);
  return m;
}
// a ball of fire: a hot core, licking flames that roll outwards (k: 0 calm … 1 bursting)
const FIRE = `uniform float t, k; uniform vec3 color; varying vec2 vUv; ${NOISE}
  void main(){ vec2 c = vUv * 2. - 1.; float r = length(c), a = atan(c.y, c.x);
    float n = fbm(vec2(a * 2.2 + t * 1.5, r * 3. - t * 4.)) * .55 + fbm(c * 3.4 + vec2(0., -t * 3.)) * .45;
    float body = smoothstep(.95, .25, r + (n - .5) * (.55 + .4 * k));
    vec3 col = (mix(color, vec3(1., .95, .7), smoothstep(.45, 0., r)) * body * (1.3 + .5 * n) + vec3(1.) * smoothstep(.3, 0., r) * .8) * (1. - smoothstep(1.05, 1.4, k)); // (an explosion fades as k passes 1)
    ${OUT} }`;
// a ring racing out over the ground (k: how far it has gone)
const RING = `uniform float t, k; uniform vec3 color; varying vec2 vUv;
  void main(){ float r = length(vUv * 2. - 1.); float w = exp(-pow((r - k * .92) * 14., 2.)) * (1. - k) * 1.6 + exp(-pow((r - k * .7) * 22., 2.)) * (1. - k) * .7;
    vec3 col = mix(color, vec3(1.), .25) * w; ${OUT} }`;
// a glowing circle of light on the ground (the charge-up under a Kiki): rings, runes and a soft heart
const GLOW = `uniform float t, k; uniform vec3 color; varying vec2 vUv;
  void main(){ vec2 c = vUv * 2. - 1.; float r = length(c), a = atan(c.y, c.x); if (r > 1.) discard;
    float ring = exp(-pow((r - .82) * 30., 2.)) + .6 * exp(-pow((r - .62) * 40., 2.));
    float runes = smoothstep(.3, .5, abs(fract(a * 12. / 6.2831853 + t * .2) - .5)) * exp(-pow((r - .72) * 26., 2.));
    float arms = pow(.5 + .5 * sin(a * 4. + log(r + .05) * 3. - t * 5.), 6.) * smoothstep(.85, .1, r);
    vec3 col = color * (ring * 1.2 + runes * 1.2 + arms * .6 + exp(-r * 4.) * .5) * k; ${OUT} }`;
// a galaxy spiral on the ground (Dream Spiral)
const GALAXY = `uniform float t, k; uniform vec3 color; varying vec2 vUv; ${NOISE}
  void main(){ vec2 c = vUv * 2. - 1.; float r = length(c), a = atan(c.y, c.x); if (r > 1.) discard;
    float sw = a - log(r + .04) * 2.6 + t * 3.5, arms = pow(.5 + .5 * sin(sw * 2.), 3.), dust = fbm(vec2(sw * 1.6, r * 6.)) ;
    float stars = step(.985, hh(floor(c * 60.))) * (.6 + .4 * sin(t * 9. + hh(floor(c * 60.)) * 30.));
    vec3 col = (mix(color, vec3(1., .75, .95), .3) * arms * (.6 + dust) * smoothstep(1., .2, r) + vec3(1.) * exp(-r * 9.) * 1.2 + vec3(.9, .85, 1.) * stars) * k; ${OUT} }`;
// a bubble: clear in the middle, a rainbow sheen round its rim
const BUBBLE = `uniform float t, k; uniform vec3 color; varying vec2 vUv;
  void main(){ vec2 c = vUv * 2. - 1.; float r = length(c); if (r > 1.) discard;
    float rim = pow(r, 6.), sheen = .5 + .5 * sin(r * 14. - t * 3. + c.x * 4.);
    vec3 rain = .5 + .5 * cos(6.2831853 * (vec3(0., .33, .67) + r * 1.4 + t * .3));
    vec3 col = (mix(color, rain, .28) * rim * (.9 + .4 * sheen) + vec3(1.) * smoothstep(.12, 0., length(c - vec2(-.38, .42))) * .9) * k; ${OUT} }`;
// a bolt of lightning: a white-hot core in a yellow glow (drawn on a ribbon: x across it, 0 … 1)
const BOLT = `uniform float t, k; uniform vec3 color; varying vec2 vUv;
  void main(){ float d = abs(vUv.x - .5) * 2.; vec3 col = (vec3(1.) * smoothstep(.22, 0., d) * 1.4 + color * smoothstep(1., .1, d) * .9) * k; ${OUT} }`;

function ground(frag, color, size) {
  const u = { t: { value: 0 }, k: { value: 0 }, color: { value: new THREE.Color(color) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lightOnly(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: BILL, fragmentShader: frag })));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.userData.u = u; return m;
}

// ---------- the quick attacks: quick, but you see every hit ----------
// (owner: "the small one sucks": a few tiny specks you could hardly see.) Now a real little shot in the Kiki's element
// with a glowing comet trail, a flash where it lands, a mini shockwave on the ground, and the foe knocked back a little
// (the battle does the knock-back and the attacker's lunge, battle.js jolt).
const QUICK = {
  Leaf: { color: 0x7fe05a, trail: 0x9fe85a, make: (h, sz, L) => [0, 1, 2].map(i => { const s = sprite(leafTex(), i === 1 ? L.q : L.c, sz * 0.62); h.g.add(s); return { o: s, spin: 14 + i * 3, off: new THREE.Vector3((i - 1) * sz * 0.3, (i % 2) * sz * 0.16, 0) }; }) },
  Water: { color: 0x7fd0ff, trail: 0xbfeaff, make: (h, sz, L) => { const b = billboard(BUBBLE, L.q, sz * 0.75); b.material.uniforms.k.value = 1.6; h.g.add(b); const d = sprite(dropTex(), L.b, sz * 0.45); h.g.add(d); return [{ o: b, spin: 0, off: new THREE.Vector3() }, { o: d, spin: 0, off: new THREE.Vector3() }]; } },
  Ember: { color: 0xff8a1f, trail: 0xffb000, make: (h, sz, L) => { const f = billboard(FIRE, L.c, sz * 0.95); f.material.uniforms.k.value = 0.3; h.g.add(f); return [{ o: f, spin: 0, off: new THREE.Vector3(), fire: true }]; } },
  Spark: { color: 0xfff27a, trail: 0xffffff, bolt: true },
  Stone: { color: 0xd9b27a, trail: 0xc9b08a, dust: true, make: (h, sz, L) => [0, 1].map(i => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(sz * (0.24 - i * 0.06), 0), new THREE.MeshStandardMaterial({ color: L.c, roughness: 0.9, flatShading: true })); h.g.add(m); return { o: m, spin: 10, off: new THREE.Vector3(i * sz * 0.16, i * sz * 0.08, 0) }; }) },
  Moon: { color: 0xc9a4ff, trail: 0xe2ccff, make: (h, sz, L) => { const s = sprite(starTex(), L.q, sz * 0.85, true); h.g.add(s); return [{ o: s, spin: 7, off: new THREE.Vector3() }]; } },
};
/** A quick attack: a little shot with a trail, a flash and a ring where it lands. size: the attacker's height. */
export function quickAttack(scene, sparkles, el, from, to, size = 0.7, look = null) {
  const Q = QUICK[el] || QUICK.Leaf, h = holder(scene), FLY = 0.24, sz = Math.max(0.5, size);
  const L = look || { c: Q.color, a: Q.trail, b: 0xffffff, q: Q.color, t: Q.trail, fx: el }, F = L.fx || el; // (its family's own colours and shapes: moves.js)
  const parts = Q.make ? Q.make(h, sz, L) : [];
  const ring = ground(RING, L.q, sz * 3.4); ring.position.set(to.x, 0.02, to.z); ring.visible = false; h.g.add(ring);
  const pop = sprite(starTex(), 0xffffff, sz * 0.3, true); pop.visible = false; h.g.add(pop);
  const trail = [];
  let bolt = null;
  if (Q.bolt) { // a zigzag of lightning that jumps straight across
    const N = 9, pts = []; for (let i = 0; i <= N; i++) { const k = i / N, p = new THREE.Vector3().lerpVectors(from, to, k); if (i && i < N) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.18, 0)); pts.push(p); }
    const w = sz * 0.1, pos = [], uvs = [], idx = []; pts.forEach((p, i) => { pos.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z); uvs.push(0, i / N, 1, i / N); if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx);
    const u = { t: { value: 0 }, k: { value: 0 }, color: { value: new THREE.Color(L.c) } };
    bolt = new THREE.Mesh(geo, lightOnly(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, vertexShader: BILL, fragmentShader: BOLT }))); bolt.renderOrder = 8; h.g.add(bolt);
  }
  let t = 0, hit = false;
  return { impact: FLY, update(dt) {
    t += dt; const k = clamp01(t / FLY), at = arc(from, to, ease(k), 0.12);
    for (const p of parts) { p.o.visible = k < 1; p.o.position.copy(at).add(p.off.clone().multiplyScalar(1 - k * 0.7)); if (p.o.isSprite) p.o.material.rotation = t * p.spin; else if (p.o.isMesh && !p.o.material.uniforms) p.o.rotation.set(t * p.spin, t * p.spin * 0.7, 0); if (p.fire) p.o.material.uniforms.t.value = t * 3; }
    if (bolt) { bolt.material.uniforms.k.value = t < FLY + 0.12 ? (Math.random() < 0.7 ? 1.4 : 0.5) : Math.max(0, 1 - (t - FLY - 0.12) * 6); bolt.visible = t < FLY + 0.3; }
    // (the comet trail: glowing motes left behind it, fading fast)
    // (and the element's own little shapes shed along the way, as in its aura: flames, bubbles, crackles, leaves, chips, stars)
    if (k < 1 && Math.random() < 0.7) sparkles.shapes(at, 1, F, { size: sz * 0.15, speed: 0.3, life: 0.4, extra: false });
    if (k < 1 && !bolt) for (let i = 0; i < 3; i++) { const m = sprite(dotTex(), L.t, sz * 0.3, !Q.dust); m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * sz * 0.1, (Math.random() - 0.5) * sz * 0.1, 0)); if (Q.dust) m.material.opacity = 0.8; h.g.add(m); trail.push({ m, a: 0 }); }
    for (const tr of trail) { tr.a += dt; const f = 1 - tr.a / 0.32; tr.m.visible = f > 0; tr.m.material.opacity = Math.max(0, f) * (Q.dust ? 0.8 : 1); tr.m.scale.setScalar(sz * 0.3 * (0.3 + f)); }
    if (!hit && t >= FLY) { hit = true; ring.visible = true; pop.visible = true; sparkles.shapes(to, 10, F, { size: sz * 0.2, speed: 1.5, life: 0.6 }); sparkles.burst(to, 8, 0xffffff, 0.08, 1.1, 0.35); }
    if (hit) { const a = clamp01((t - FLY) / 0.35); ring.material.uniforms.k.value = ease(a); ring.visible = a < 1; pop.position.copy(to); pop.scale.setScalar(sz * (0.3 + 1.5 * ease(clamp01((t - FLY) / 0.16)))); pop.material.opacity = Math.max(0, 1 - (t - FLY) / 0.2); pop.material.rotation = t * 4; }
    if (t > FLY + 0.4) { h.done(); return false; } return true;
  } };
}

// ---------- the charged attacks: grandiose ----------
// fx: { dim(on), flash(css colour), shake(px, ms), vibe(pattern), sfx(name, vol, pitch) } from the battle
const CHARGE = 0.75; // the charge-up, the same for every move
/** The charge-up under the attacker: a ring of light on the ground and motes of its element spiralling up. */
function chargeUp(h, sparkles, el, from, color, size, shapes = null) {
  const g = ground(GLOW, color, size * 2.6); g.position.set(from.x, 0.01, from.z); h.g.add(g);
  const F = shapes && typeof shapes === 'object' ? shapes : ELEMENT_FX[el] || ELEMENT_FX.Leaf, solid = SOLID_SHAPES.has(F.main); // (the motes are its family's own shape)
  const motes = []; for (let i = 0; i < 14; i++) { const s = sprite(elementShape(F.main), solid ? F.cols[i % F.cols.length] : color, 0.13, !solid); h.g.add(s); motes.push({ s, a: i / 14 * Math.PI * 2, r: size * (0.9 + Math.random() * 0.4) }); }
  return t => {
    const k = clamp01(t / CHARGE); g.material.uniforms.t.value = t; g.material.uniforms.k.value = t < CHARGE ? 0.4 + 1.4 * k : Math.max(0, 1.8 - (t - CHARGE) * 3);
    for (const m of motes) { const kk = clamp01(t / CHARGE); m.s.visible = t < CHARGE + 0.1; m.a += 0.12 + 0.25 * kk; const r = m.r * (1 - 0.6 * kk); m.s.position.set(from.x + Math.cos(m.a) * r, 0.05 + kk * size * 1.2 + Math.sin(m.a * 2) * 0.05, from.z + Math.sin(m.a) * r); }
  };
}

const MOVES = {
  // Flare Spin: a wheel of fire spins round the Kiki, gathers into a great fireball, and it explodes on the foe
  Ember(h, sp, fx, from, to, size, L) {
    const col = L.c, ball = billboard(FIRE, col, size * 0.9); h.g.add(ball); ball.visible = false;
    const flames = []; for (let i = 0; i < 10; i++) { const f = billboard(FIRE, col, size * 0.35); h.g.add(f); flames.push(f); }
    const boom = billboard(FIRE, L.b, 1); h.g.add(boom); boom.visible = false;
    const ring = ground(RING, col, size * 6); ring.position.set(to.x, 0.02, to.z); h.g.add(ring); ring.visible = false;
    const IMP = 1.25;
    return { impact: IMP, end: 2.1, step(t) {
      flames.forEach((f, i) => { const a = i / flames.length * Math.PI * 2 + t * 9, r = size * (0.75 - 0.5 * clamp01((t - 0.45) / 0.3)); f.visible = t < 0.8; f.position.set(from.x + Math.cos(a) * r, from.y * 0.6 + Math.sin(t * 7 + i) * 0.05, from.z + Math.sin(a) * r); f.material.uniforms.t.value = t + i; f.material.uniforms.k.value = 0.6; });
      if (t >= 0.72 && t < IMP) { const k = clamp01((t - 0.72) / (IMP - 0.72)); ball.visible = true; ball.position.copy(arc(from, to, ease(k), 0.5)); ball.scale.setScalar(size * (0.6 + 0.6 * k)); ball.material.uniforms.t.value = t; ball.material.uniforms.k.value = 0.4;
        if (Math.random() < 0.8) sp.shapes(ball.position.clone(), 1, L.fx, { size: size * 0.2, speed: 0.4, life: 0.5 }); }
      if (t >= IMP) { ball.visible = false; const k = clamp01((t - IMP) / 0.75); boom.visible = k < 1; boom.position.copy(to); boom.scale.setScalar(size * (1 + 3.4 * ease(k))); boom.material.uniforms.t.value = t * 1.5; boom.material.uniforms.k.value = 0.4 + k; boom.material.uniforms.color.value.setHex(k < 0.3 ? L.c : L.b);
        ring.visible = k < 1; ring.material.uniforms.k.value = ease(k); }
    }, hit() { sp.shapes(to, 22, L.fx, { size: size * 0.26, speed: 2.4, life: 1.0 }); sp.burst(to, 24, L.q, 0.14, 2.6, 1.0); sp.burst(to, 26, L.a, 0.1, 3.2, 0.8); sp.burst(to, 14, 0xffffff, 0.08, 2, 0.6); fx.flash(L.flash); } };
  },
  // Bubble Burst: a great shimmering bubble swells round the foe, wobbles, and bursts in a splash
  Water(h, sp, fx, from, to, size, L) {
    const bub = billboard(BUBBLE, L.c, 1); h.g.add(bub); bub.visible = false;
    const ring = ground(RING, L.a, size * 6); ring.position.set(to.x, 0.02, to.z); h.g.add(ring); ring.visible = false;
    const drops = []; const IMP = 1.4;
    return { impact: IMP, end: 2.2, step(t, dt) {
      if (t > 0.55 && t < 0.9 && Math.random() < 0.7) sp.shapes(from.clone().add(new THREE.Vector3(0, 0.2, 0)), 1, L.fx, { size: size * 0.18, speed: 1.6, life: 0.7, extra: false });
      if (t >= 0.75 && t < IMP) { const k = clamp01((t - 0.75) / 0.4); bub.visible = true; bub.position.copy(to); bub.scale.setScalar(size * (0.3 + 2.2 * ease(k)) * (1 + 0.06 * Math.sin(t * 22) * (t > 1.15 ? 1 : 0))); bub.material.uniforms.t.value = t; bub.material.uniforms.k.value = 1; }
      if (t >= IMP) { const k = clamp01((t - IMP) / 0.25); bub.visible = k < 1; bub.scale.setScalar(size * 2.5 * (1 + 0.4 * k)); bub.material.uniforms.k.value = 1 - k; ring.visible = t < IMP + 0.7; ring.material.uniforms.k.value = ease(clamp01((t - IMP) / 0.7)); }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.v.y -= 6 * dt; d.s.position.addScaledVector(d.v, dt); d.s.material.opacity = Math.max(0, 1 - (t - d.t0) / 0.8); if (d.s.position.y < 0) { d.s.visible = false; } }
      this.spray = () => { for (let i = 0; i < 46; i++) { const s = sprite(dropTex(), L.b, 0.08 + Math.random() * 0.06); h.g.add(s); s.position.copy(to); const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) + 0.4; drops.push({ s, v: v.multiplyScalar(1.6 + Math.random() * 1.8), t0: t }); } };
    }, hit() { this.spray && this.spray(); sp.shapes(to, 20, L.fx, { size: size * 0.26, speed: 2.4, life: 1.0 }); sp.burst(to, 16, L.b, 0.1, 2.4, 0.8); sp.burst(to, 16, 0xffffff, 0.08, 2, 0.6); fx.flash(L.flash); } };
  },
  // Petal Storm: a giant flower blooms under the foe, then bursts into a whirling storm of petals and leaves
  Leaf(h, sp, fx, from, to, size, L) {
    const flower = new THREE.Group(); flower.position.set(to.x, 0.02, to.z); h.g.add(flower); flower.visible = false; const petals = [];
    for (let i = 0; i < 10; i++) { const pv = new THREE.Group(); pv.rotation.y = i / 10 * Math.PI * 2; const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 1.1, size * 1.8), new THREE.MeshBasicMaterial({ map: petalTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: i % 2 ? L.a : 0xffffff })); m.position.z = size * 0.9; m.rotation.x = -Math.PI / 2; pv.add(m); flower.add(pv); petals.push(pv); }
    const heart = ground(GLOW, L.b, size * 2); heart.position.set(to.x, 0.03, to.z); h.g.add(heart);
    const storm = []; for (let i = 0; i < 60; i++) { const s = sprite(i % 3 ? petalTex() : leafTex(), i % 3 ? (i % 2 ? L.a : 0xffffff) : L.c, 0.09 + Math.random() * 0.07); s.visible = false; h.g.add(s); storm.push({ s, a: Math.random() * 6.28, r: size * (0.5 + Math.random()), y: Math.random() * 0.3, v: 1.5 + Math.random() * 2 }); }
    const IMP = 1.25;
    return { impact: IMP, end: 2.2, step(t, dt) {
      if (t >= 0.7) { flower.visible = t < IMP + 0.15; const k = clamp01((t - 0.7) / 0.45); petals.forEach(p => { p.children[0].rotation.x = -Math.PI / 2 + (1 - ease(k)) * 1.3; }); flower.rotation.y = t * 0.8; flower.scale.setScalar(0.4 + 0.8 * ease(k)); }
      heart.material.uniforms.t.value = t; heart.material.uniforms.k.value = t < 0.7 ? 0 : t < IMP ? (t - 0.7) * 3 : Math.max(0, 1.6 - (t - IMP) * 2);
      if (t >= IMP) for (const p of storm) { p.s.visible = t < IMP + 0.9; p.a += p.v * dt * 3; p.y += dt * (1.4 + p.v * 0.3); p.r += dt * 0.25; p.s.position.set(to.x + Math.cos(p.a) * p.r, p.y, to.z + Math.sin(p.a) * p.r); p.s.material.rotation += dt * 5; p.s.material.opacity = Math.max(0, 1 - (t - IMP) / 0.9); }
    }, hit() { sp.shapes(to, 18, L.fx, { size: size * 0.28, speed: 2.2, life: 1.1 }); sp.burst(to, 14, L.c, 0.1, 2.2, 0.9); sp.burst(to, 20, L.a, 0.1, 2.6, 0.8); fx.flash(L.flash); } };
  },
  // Thunder Hug: the sky darkens, and bolt after bolt of lightning crashes down on the foe
  Spark(h, sp, fx, from, to, size, L) {
    const bolts = [], ring = ground(RING, L.c, size * 6); ring.position.set(to.x, 0.02, to.z); h.g.add(ring); ring.visible = false;
    const strike = (when, dx) => { const pts = [], top = new THREE.Vector3(to.x + dx, to.y + 4.5, to.z - 0.6), N = 14;
      for (let i = 0; i <= N; i++) { const k = i / N, p = new THREE.Vector3().lerpVectors(top, to, k); if (i && i < N) p.add(new THREE.Vector3((Math.random() - 0.5) * 0.45, 0, (Math.random() - 0.5) * 0.2)); pts.push(p); }
      const w = size * 0.22, pos = [], uvs = [], idx = [];
      pts.forEach((p, i) => { pos.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z); uvs.push(0, i / N, 1, i / N); if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setIndex(idx);
      const u = { t: { value: 0 }, k: { value: 0 }, color: { value: new THREE.Color(L.c) } };
      const m = new THREE.Mesh(geo, lightOnly(new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: BILL, fragmentShader: BOLT }))); m.renderOrder = 8; m.visible = false; h.g.add(m); bolts.push({ m, when }); };
    strike(1.0, 0); strike(1.13, -0.25); strike(1.27, 0.22); const IMP = 1.0; let flashed = 0;
    return { impact: IMP, end: 2.0, step(t) {
      if (t > 0.3 && t < 0.9 && Math.random() < 0.5) sp.shapes(from.clone().add(new THREE.Vector3((Math.random() - 0.5) * size, Math.random() * size, 0)), 1, L.fx, { size: size * 0.22, speed: 0.3, life: 0.25, extra: false });
      bolts.forEach((b, i) => { const a = t - b.when; b.m.visible = a >= 0 && a < 0.28; b.m.material.uniforms.k.value = a < 0.05 ? 1.6 : Math.max(0, 1.2 - a * 4) * (0.6 + 0.4 * Math.random());
        if (a >= 0 && flashed <= i) { flashed = i + 1; if (i) { fx.flash('rgba(255,250,200,.6)'); fx.sfx('hit', 0.4, 0.7); sp.shapes(to, 8, L.fx, { size: size * 0.28, speed: 1.6, life: 0.5 }); } } });
      if (t >= IMP) { ring.visible = t < IMP + 0.9; ring.material.uniforms.k.value = ease(clamp01((t - IMP) / 0.9)); }
    }, hit() { sp.shapes(to, 16, L.fx, { size: size * 0.3, speed: 1.8, life: 0.6 }); sp.burst(to, 20, L.a, 0.1, 2.8, 0.7); sp.burst(to, 20, 0xffffff, 0.08, 3, 0.5); fx.flash(L.flash); } };
  },
  // Rock Roll: a huge boulder rolls in and slams into the foe, shattering into rubble in a cloud of dust
  Stone(h, sp, fx, from, to, size, L) {
    const geo = new THREE.IcosahedronGeometry(size * 0.75, 1), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i); v.multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(v.x * 9 + v.y * 7 + v.z * 5))); P.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals();
    geo.scale(0.72, 0.72, 0.72); // (a boulder about as tall as the Kiki)
    const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: L.c, roughness: 0.95, flatShading: true })); rock.castShadow = true; h.g.add(rock); rock.visible = false;
    const chunks = [], dust = [], ring = ground(RING, L.b, size * 6); ring.position.set(to.x, 0.02, to.z); h.g.add(ring); ring.visible = false; const IMP = 1.3;
    // (it bursts up out of the ground a third of the way to the foe, then rolls in: started at the Kiki, nearest the
    // camera, it filled the screen)
    const start = new THREE.Vector3().lerpVectors(from, to, 0.35).setY(size * 0.42), R0 = size * 0.42;
    return { impact: IMP, end: 2.3, step(t, dt) {
      if (t >= 0.55 && t < 0.8) { const k = clamp01((t - 0.55) / 0.25); rock.visible = true; rock.position.copy(start).setY(-R0 + (R0 + start.y) * ease(k)); if (Math.random() < 0.6) sp.shapes(start.clone().setY(0.05), 1, L.fx, { size: size * 0.16, speed: 1.4, life: 0.6, extra: false }); }
      if (t >= 0.8 && t < IMP) { const k = clamp01((t - 0.8) / (IMP - 0.8)); rock.visible = true; rock.position.copy(arc(start, to, k * k, 0.25 * Math.abs(Math.sin(k * Math.PI * 2)))); rock.rotation.x -= dt * 9; rock.rotation.z += dt * 3;
        if (Math.random() < 0.5) { const d = sprite(dotTex(), L.a, 0.18); d.material.opacity = 0.5; d.position.copy(rock.position).setY(0.08); h.g.add(d); dust.push({ s: d, t0: t, v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4) }); } }
      if (t >= IMP && rock.visible) { rock.visible = false; for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (0.08 + Math.random() * 0.12), 0), rock.material); c.position.copy(to); h.g.add(c); const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) + 0.5; chunks.push({ c, v: v.multiplyScalar(1.5 + Math.random() * 2.2), r: new THREE.Vector3(Math.random() * 9, Math.random() * 9, 0) }); }
        for (let i = 0; i < 18; i++) { const d = sprite(dotTex(), L.a, 0.4 + Math.random() * 0.4); d.material.opacity = 0.7; d.position.copy(to).setY(0.15); h.g.add(d); dust.push({ s: d, t0: t, v: new THREE.Vector3().randomDirection().setY(Math.random() * 0.5).multiplyScalar(1.2) }); } }
      for (const c of chunks) { c.v.y -= 7 * dt; c.c.position.addScaledVector(c.v, dt); if (c.c.position.y < 0.03) { c.c.position.y = 0.03; c.v.multiplyScalar(0.4); c.v.y = Math.abs(c.v.y) * 0.3; } c.c.rotation.x += c.r.x * dt; c.c.rotation.y += c.r.y * dt; }
      for (const d of dust) { d.s.position.addScaledVector(d.v, dt); d.v.multiplyScalar(1 - dt * 2); d.s.scale.multiplyScalar(1 + dt * 0.9); d.s.material.opacity = Math.max(0, 0.7 - (t - d.t0) * 0.7); }
      if (t >= IMP) { ring.visible = t < IMP + 0.8; ring.material.uniforms.k.value = ease(clamp01((t - IMP) / 0.8)); }
    }, hit() { sp.shapes(to, 20, L.fx, { size: size * 0.2, speed: 2.6, life: 1.0 }); sp.burst(to, 12, L.a, 0.1, 2.2, 0.8); sp.burst(to, 12, 0xffffff, 0.07, 1.8, 0.5); fx.flash(L.flash); } };
  },
  // Dream Spiral: a galaxy opens under the foe and whirls faster and faster, pulling in the stars, then collapses in a burst
  Moon(h, sp, fx, from, to, size, L) {
    const gal = ground(GALAXY, L.c, size * 7.5); gal.position.set(to.x, 0.03, to.z); h.g.add(gal);
    const ring = ground(RING, L.a, size * 7); ring.position.set(to.x, 0.02, to.z); h.g.add(ring); ring.visible = false; const IMP = 1.35;
    return { impact: IMP, end: 2.2, step(t) {
      const open = clamp01((t - 0.55) / 0.5), shut = clamp01((t - (IMP - 0.12)) / 0.2); gal.material.uniforms.t.value = t * (1 + 2 * open); gal.material.uniforms.k.value = open * (1 - shut) * 2.1; gal.scale.setScalar(0.3 + 0.7 * ease(open) - 0.25 * shut); gal.rotation.z = -t * 2 * open;
      if (t > 0.7 && t < IMP && Math.random() < 0.9) sp.implode(to.clone().setY(0.1), size * 1.8, 2, L.b, 0.06, 0.5);
      if (t >= IMP) { ring.visible = t < IMP + 0.8; ring.material.uniforms.k.value = ease(clamp01((t - IMP) / 0.8)); }
    }, hit() { sp.shapes(to, 22, L.fx, { size: size * 0.24, speed: 2.4, life: 1.1 }); sp.burst(to, 22, L.a, 0.12, 2.8, 1.0); sp.burst(to, 24, 0xffffff, 0.08, 3.2, 0.7); sp.burst(to, 12, L.b, 0.1, 2, 0.8); fx.flash(L.flash); } };
  },
};

/** A charged attack: the charge-up, then the element's signature move. size: the attacker's height, in the scene. */
export function chargedAttack(scene, sparkles, fx, el, from, to, size, look = null) {
  const L = look || { ...BASE_LOOK[el] || BASE_LOOK.Leaf, fx: el };
  const h = holder(scene), col = look ? L.c : { Leaf: 0x5fd34b, Water: 0x36b6ff, Ember: 0xff6a1a, Spark: 0xffd23f, Stone: 0xd9a35a, Moon: 0x9c5cff }[el] || 0xffffff;
  const charge = chargeUp(h, sparkles, el, from, col, size, L.fx), move = (MOVES[el] || MOVES.Leaf)(h, sparkles, fx, from, to, size, L);
  let t = 0, hit = false;
  fx.vibe([8, 50, 10, 45, 14, 40, 18, 35, 24, 30, 30]); fx.sfx('rise', 0.45); // (a rising rumble as it charges)
  // the aftermath (owner: "give these animations some weight"): for a second after the hit, the move lingers on the foe:
  // it smoulders with rising embers, bubbles float off it, sparks crackle over it, leaves flutter down round it, pebbles
  // drop and bounce, stars drift off it
  const main = typeof L.fx === 'object' ? L.fx.main : (ELEMENT_FX[el] || ELEMENT_FX.Leaf).main, falls = main === 'leaf' || main === 'shard'; // (leaves and stones start up high and fall)
  const toCam = new THREE.Vector3(-to.x, 0, 5 - to.z).normalize(); // (on your side of the foe, so you see it over it)
  const linger = () => sparkles.shapes(to.clone().add(new THREE.Vector3((Math.random() - 0.5) * size * 1.1, (falls ? 0.5 + Math.random() * 0.7 : -0.3 + Math.random() * 0.9) * size, 0)).addScaledVector(toCam, size * (0.35 + Math.random() * 0.3)), 1, L.fx,
    { size: size * 0.32, speed: 0.35, life: 0.9, extra: Math.random() < 0.3 });
  return { impact: move.impact, update(dt) {
    t += dt; charge(t); move.step(t, dt);
    if (!hit && t >= move.impact) { hit = true; move.hit(); fx.shake(18, 650); fx.vibe([90, 30, 160, 40, 240]); }
    if (hit && t < move.impact + 1.3) for (let n = Math.floor(dt * 34 + Math.random()); n > 0; n--) linger();
    if (t > move.end) { h.done(); return false; } return true;
  } };
}
const BASE_LOOK = {
  Ember: { c: 0xff6a1a, a: 0xffe27a, b: 0xff3a0a, q: 0xff8a1f, t: 0xffb000, flash: 'rgba(255,120,30,.75)' },
  Water: { c: 0x7fd0ff, a: 0x36b6ff, b: 0x9fdcff, q: 0x7fd0ff, t: 0xbfeaff, flash: 'rgba(80,190,255,.7)' },
  Leaf: { c: 0x5fd34b, a: 0xffc4e4, b: 0xffe27a, q: 0x7fe05a, t: 0x9fe85a, flash: 'rgba(140,230,120,.65)' },
  Spark: { c: 0xffe27a, a: 0xfff27a, b: 0xffffff, q: 0xfff27a, t: 0xffffff, flash: 'rgba(255,245,170,.85)' },
  Stone: { c: 0x9c8466, a: 0xc9b08a, b: 0xe0b070, q: 0xd9b27a, t: 0xc9b08a, flash: 'rgba(230,190,130,.6)' },
  Moon: { c: 0x9c5cff, a: 0xc9a4ff, b: 0xd9b8ff, q: 0xc9a4ff, t: 0xe2ccff, flash: 'rgba(170,110,255,.75)' },
};
