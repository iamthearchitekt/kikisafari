// The Spiral Rite at a Rune Circle: the rune pulses to the beat, a ring of UV light closes on it each beat, and you
// tap as it lands. Since Phase 3 circles are won in battle; the Rite attunes you for Sprouts once a day per circle.
// Its look (owner: "the Spiral Rite needs all the cool new shader FX in purple we've added, it's very bland right now"):
// the glowing rune from under the Rune Stone (art.js makeRuneGlow), seen from straight above, pulsing on every beat;
// round it the supply stop's ultraviolet mist (stopfx.js makeFx), its spiral arms winding and its rim brightening as
// your attunement builds. A Perfect sends a ripple of light across the rune and a flash and shockwave through the mist,
// a Good a ripple; a miss dims the light a moment. The closing rings are rings of light. A good attunement ends with the
// purple light swelling to fill the screen (as at a catch); a weak one lets the light die down.
import * as C from './core.js';
import { $, hx, sfx, voice, panel, reducedMotion, audioOut } from './services.js';
import { playMusic, musicName } from './music.js';
import { makeRuneGlow } from './art.js';
import { makeFx } from './stopfx.js';
import { liveStage } from './ui.js';

// Where the closing rings land: the rune's bright outer ring, as a share of the rune picture's half-width.
const LAND = 0.578;

export function spiralRite(app, circle, onDone) {
  const rite = new C.SpiralRite(), el = document.createElement('div'); el.className = 'rite';
  el.innerHTML = `<div class="rite-mist"></div><div class="rite-rune"></div><div class="rite-disc"></div>
    <h2>The Spiral Rite</h2><div class="keeper">${circle.name}</div>
    <canvas width="720" height="720"></canvas><div class="judge"></div><div class="score">Attunement 0</div><div class="beats">${'<i></i>'.repeat(rite.beats)}</div>
    <div class="tip">Tap anywhere as each ring lands on the rune</div>`;
  $('overlay').appendChild(el);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), judge = el.querySelector('.judge'), score = el.querySelector('.score'), dots = el.querySelectorAll('.beats i');
  const t0 = performance.now() / 1000, clock = () => performance.now() / 1000 - t0, reduced = reducedMotion();
  // its own music, quiet, in step with the rings (two beats before the first one), and back to the map's after
  const back = musicName() === 'rite' ? spiralRite.back || 'map' : musicName() || 'map'; spiralRite.back = back;
  { const a = audioOut(); playMusic('rite', { vol: 0.19, at: a ? a.ac.currentTime + rite.leadIn - 2 * rite.interval : null }); }
  let pulse = 0, lastBeat = -1, done = false, last = performance.now();
  // The light: the rune's brightness (k), a flare after each beat and hit, a dip after a miss, the mist's last flash
  // (when it started), how far its arms have turned (and a kick to turn them faster), and its fade.
  const L = { k: 1.1, flare: 0, dim: 0, burstAt: -9, spin: 0, kick: 0, fade: 1 };

  // the mist over the whole screen (see-through where it's dark, so the map still shows faintly behind the Rite, as
  // before), centred on the rune's ring
  const fx = reduced ? null : makeFx(el.querySelector('.rite-mist'), 'rite-fx', { alpha: true }), disc = el.querySelector('.rite-disc');
  // the rune, seen from straight above (its outer ring is where the closing rings land)
  let rune = null;
  const stage = liveStage(el.querySelector('.rite-rune'), (scene, cam) => {
    rune = makeRuneGlow(2 * LAND / 0.5, { alpha: true }); scene.add(rune);
    cam.position.set(0, 1 / Math.tan(15 * Math.PI / 180), 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    return { update: () => { rune.userData.update(clock()); rune.userData.k = L.k; rune.scale.setScalar(1 + pulse); } };
  });
  const close = () => { stage.stop(); if (fx) fx.dispose(); el.remove(); playMusic(back); };

  const onTap = e => {
    if (done) return; e.preventDefault();
    const r = rite.tap(clock());
    if (r) mark(r.beat, r.judgement);
  };
  el.addEventListener('pointerdown', onTap);

  function mark(i, j) {
    const t = clock();
    if (j === 'perfect') {
      dots[i].style.background = '#c77dff'; judge.textContent = 'Perfect!'; judge.style.color = '#ffcf2e'; hx.medium(); sfx('tapPerfect', 0.45); pulse = 0.16;
      L.flare = 1; L.kick = 1; L.burstAt = t; if (rune) rune.userData.pulse(t);
    } else if (j === 'good') {
      dots[i].style.background = '#36b6ff'; judge.textContent = 'Good'; judge.style.color = '#36b6ff'; hx.light(); sfx('tapGood', 0.45); pulse = 0.09;
      L.flare = Math.max(L.flare, 0.6); L.kick = Math.max(L.kick, 0.4); if (rune) rune.userData.pulse(t);
    } else { dots[i].style.background = 'rgba(255,255,255,.08)'; judge.textContent = ''; L.dim = 0.55; }
  }

  // the classic spiral glowing in the middle of the rune (owner: "it still needs the classic spiral glowing in the
  // middle", then "the spiral reads crudely, refine it"): the Rite's old spiral, two and a half turns, drawn as a fine
  // ribbon of light that starts as a thread at the centre and widens as it winds out, both ends fading softly: a wide
  // soft glow, a softer one, the violet line and a thin bright core. Built once (shapes and colours by distance from the
  // centre); each frame it swells with the beat and is as bright as the rune.
  const SPIRAL = (() => {
    const cx = 360, cy = 360, R = 165, N = 260, pt = t => { const a = t * 2.5 * Math.PI * 2, r = R * (0.06 + 0.94 * t); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    const ribbon = W => {
      const L = [], Rt = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, [x, y] = pt(t), [x1, y1] = pt(Math.min(1, t + 1e-3)), [x0, y0] = pt(Math.max(0, t - 1e-3)), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
        const w = W * (0.12 + 0.88 * Math.pow(t, 0.7)) / 2, nx = -dy / l * w, ny = dx / l * w; L.push([x + nx, y + ny]); Rt.push([x - nx, y - ny]);
      }
      const p = new Path2D(); L.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); for (let i = Rt.length - 1; i >= 0; i--) p.lineTo(...Rt[i]);
      // a round tip at the outer end
      const [ex, ey] = pt(1), [ax, ay] = L[N], ang = Math.atan2(ay - ey, ax - ex); p.moveTo(ax, ay); p.arc(ex, ey, Math.hypot(ax - ex, ay - ey), ang, ang + Math.PI, true); p.closePath(); return p;
    };
    // colour by distance from the centre (the spiral's radius grows steadily along it): fades in at the centre, out at the end
    const shade = stops => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.08); for (const [o, c] of stops) gr.addColorStop(o, c); return gr; };
    return [
      [ribbon(72), shade([[0, 'rgba(110,20,255,0)'], [0.2, 'rgba(110,20,255,.12)'], [0.88, 'rgba(110,20,255,.18)'], [1, 'rgba(110,20,255,0)']])],
      [ribbon(38), shade([[0, 'rgba(130,50,255,0)'], [0.15, 'rgba(130,50,255,.28)'], [0.88, 'rgba(130,50,255,.36)'], [1, 'rgba(130,50,255,0)']])],
      [ribbon(18), shade([[0, 'rgba(150,80,255,0)'], [0.1, 'rgba(150,80,255,.9)'], [0.88, 'rgba(140,60,255,.95)'], [1, 'rgba(140,60,255,0)']])],
      [ribbon(6), shade([[0, 'rgba(255,250,255,0)'], [0.08, 'rgba(255,250,255,1)'], [0.86, 'rgba(240,224,255,.95)'], [1, 'rgba(240,224,255,0)']])],
    ];
  })();
  function spiral(cx, cy, s, b) {
    g.save(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(1, b); for (const [p, fill] of SPIRAL) { g.fillStyle = fill; g.fill(p); }
    if (b > 1) { g.globalAlpha = Math.min(1, b - 1); g.fillStyle = SPIRAL[3][1]; g.fill(SPIRAL[3][0]); g.fill(SPIRAL[2][0]); } // (a flare: brighter still)
    g.restore();
  }
  // a ring of light closing on the rune: a soft violet glow round a bright core (layered strokes: cheap on a phone)
  function ring(cx, cy, R, a) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [w, c, o] of [[34, '120,50,255', 0.14], [22, '140,70,255', 0.22], [12, '178,107,255', 0.4], [4, '242,228,255', 1]]) { g.strokeStyle = `rgba(${c},${a * o})`; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); }
    g.restore();
  }

  function frame() {
    if (!el.isConnected) { stage.stop(); if (fx) fx.dispose(); if (musicName() === 'rite') playMusic(back); return; }
    const ms = performance.now(), dt = Math.min(0.05, (ms - last) / 1000); last = ms;
    const t = clock(), S = 720, cx = S / 2, cy = S / 2;
    if (!done) {
      const beat = Math.floor((t - rite.leadIn) / rite.interval + 1e-4);
      if (beat >= 0 && beat < rite.beats && beat !== lastBeat) { lastBeat = beat; sfx('wobble', 0.35, 1.25); pulse = Math.max(pulse, 0.06); L.flare = Math.max(L.flare, 0.35); }
      for (const m of rite.advance(t)) mark(m, 'miss');
    }
    pulse = Math.max(0, pulse - dt); L.flare = Math.max(0, L.flare - dt * 2.2); L.dim = Math.max(0, L.dim - dt * 1.5); L.kick = Math.max(0, L.kick - dt * 1.5);
    L.spin += dt * (0.9 + 5 * L.kick);
    if (!done) L.k = (1.1 + L.flare * 2.4) * (1 - L.dim);
    const charge = Math.min(1, 0.18 + 0.72 * rite.attunement / 100 + 0.25 * L.flare) * (1 - L.dim * 0.6), age = t - L.burstAt;
    if (fx) fx.draw(t, charge, age >= 0 && age < 2.5 ? age : -1, L.spin, L.fade, disc);
    g.clearRect(0, 0, S, S);
    spiral(cx, cy, 1 + pulse, Math.max(0.25, Math.min(1.5, L.k / 1.1)) * L.fade);
    if (!done) {
      // closing rings for the next three beats
      let shown = 0;
      for (let i = 0; i < rite.beats && shown < 3; i++) {
        if (rite.results[i]) continue;
        const until = rite.beatTime(i) - t; if (until > rite.interval * 3 || until < -0.16) continue;
        const k = Math.max(0, Math.min(1, until / (rite.interval * 3)));
        ring(cx, cy, Math.min(352, S / 2 * LAND * (1 + k * 2.2)), 1 - k * 0.85); shown++;
      }
      if (t < rite.leadIn) { const n = Math.ceil((rite.leadIn - t) / rite.interval); if (n >= 1 && n <= 3) { g.fillStyle = '#ffcf2e'; g.font = '160px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#18237a'; g.strokeText(n, cx, cy); g.fillText(n, cx, cy); } }
      score.textContent = 'Attunement ' + rite.attunement;
      if (t >= rite.duration) finish();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ease the light from where it is to (k, fade) over ms
  const settle = (k, fade, ms) => new Promise(res => { const k0 = L.k, f0 = L.fade, s = performance.now(); const f = () => { const e = Math.min(1, (performance.now() - s) / ms), q = e * (2 - e); L.k = k0 + (k - k0) * q; L.fade = f0 + (fade - f0) * q; if (e < 1 && el.isConnected) requestAnimationFrame(f); else res(); }; f(); });

  // the purple light swelling out of the rune to fill the screen (the catch's light, encounter.js bloomFrom)
  function swell(ms) {
    const b = document.createElement('div'); b.className = 'rite-bloom'; el.appendChild(b);
    const er = el.getBoundingClientRect(), dr = disc.getBoundingClientRect(), x = dr.left + dr.width / 2 - er.left, y = dr.top + dr.height / 2 - er.top, R = Math.hypot(er.width, er.height) * 1.8;
    const draw = r => { b.style.background = `radial-gradient(circle ${r}px at ${x}px ${y}px, #f1e2ff 0, #c38bff ${r * 0.05}px, #9d4dff ${r * 0.2}px, #8a3dff ${r * 0.6}px, rgba(122,44,240,.5) ${r * 0.8}px, rgba(122,44,240,0) ${r}px)`; };
    if (reduced) { draw(R); return b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, fill: 'forwards' }).finished.then(() => b); }
    const s = performance.now(), r0 = dr.width / 2 / R;
    return new Promise(res => { const f = () => { const k = Math.min(1, (performance.now() - s) / ms); draw(R * (r0 + (1 - r0) * k * k * k)); if (k < 1) requestAnimationFrame(f); else res(b); }; f(); });
  }

  async function finish() {
    done = true; el.removeEventListener('pointerdown', onTap);
    const att = rite.attunement;
    if (att >= 60) {
      hx.success(); sfx('burst', 0.55); voice('yay'); L.burstAt = clock(); L.kick = 1.5; if (rune) rune.userData.pulse(clock());
      settle(4, 1, 650); const b = await swell(650);
      settle(1.4, 0.8, 900); // (a soft afterglow behind the result)
      b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, delay: 100, easing: 'ease-out', fill: 'forwards' }).finished.then(() => b.remove());
    } else {
      hx.warning(); sfx('breakout', 0.45); voice('awww');
      await settle(0.35, 0.25, 800); // the light dies down
    }
    const p = panel(`<h2 style="color:#7a00ff">${att >= 85 ? 'Perfectly attuned!' : att >= 60 ? 'Nicely attuned!' : 'A little out of tune'}</h2>
      <p style="font-size:20px">Attunement <b>${att}</b></p>
      <div class="stack"><button class="pill" id="rite-ok">Done</button><button class="pill small cream" id="rite-again">Try again</button></div>`);
    p.root.querySelector('#rite-ok').onclick = () => { p.close(); close(); onDone(att); };
    p.root.querySelector('#rite-again').onclick = () => { p.close(); close(); spiralRite(app, circle, onDone); };
  }
}
