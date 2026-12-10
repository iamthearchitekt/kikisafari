// Saves, settings, haptics, sound and small UI helpers for the web version.
import { migrate } from './rules.js';

// ---------- saves (this phone only) ----------
const SAVE = 'kiki-safari-progress';
export function loadProgress() {
  try { return migrate(JSON.parse(localStorage.getItem(SAVE))); } catch (e) { return migrate(null); }
}
export const saveProgress = p => { try { p.savedAt = Date.now(); localStorage.setItem(SAVE, JSON.stringify(p)); } catch (e) {} };

export const settings = {
  get(k, d) { try { const v = localStorage.getItem('kiki-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kiki-' + k, JSON.stringify(v)); } catch (e) {} },
};
/** Reduced motion: 'auto' follows the phone's setting. */
export function reducedMotion() {
  const m = settings.get('motion', 'auto');
  return m === 'reduced' || (m === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
export const tuning = Object.assign({ strength: 1, ringPeriod: 2.4, aimAssist: 0.35, odds: 1, gravity: 9.81, hitRadius: 0.26 }, settings.get('tuning', {}));
export const saveTuning = () => settings.set('tuning', tuning);
/** The size of the 3D view on screen (the whole screen, measured from the canvas; main.js keeps it current). Use this,
 * not innerWidth/innerHeight, which on iOS 26 Safari stop short of the screen under the floating toolbar. */
export const view = { w: typeof innerWidth === 'number' ? innerWidth : 390, h: typeof innerHeight === 'number' ? innerHeight : 844 };
export const debug = Object.assign({ night: false, surge: false, home: true }, settings.get('debug', {}));
export const saveDebug = () => settings.set('debug', debug);

// ---------- haptics (the treatment's seven patterns; every haptic has a matching visual) ----------
// Android browsers: the Vibration API. iPhone Safari has none, so a hidden iOS switch gives a light tap (iOS 18+),
// which only works during the player's own tap, so the first pulse fires immediately. Same approach as Big Plush.
function iosTap() {
  try { const label = document.createElement('label'), input = document.createElement('input'); label.style.display = 'none'; input.type = 'checkbox'; input.setAttribute('switch', ''); label.appendChild(input); document.head.appendChild(label); label.click(); label.remove(); } catch (e) {}
}
function buzz(pattern) {
  const p = Array.isArray(pattern) ? pattern : [pattern];
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    else { iosTap(); let t = p[0] + (p[1] || 0); for (let i = 2; i < p.length; i += 2) { setTimeout(iosTap, t); t += p[i] + (p[i + 1] || 0); } }
  } catch (e) {}
}
/** A buzz pattern of its own (ms on, off, on…); a light tap on iPhone. */
export const vibe = pattern => buzz(pattern);
export const hx = {
  tick: () => buzz(6), light: () => buzz(10), medium: () => buzz(22), heavy: () => buzz(40),
  success: () => buzz([18, 70, 36]), warning: () => buzz([40, 80, 40]), error: () => buzz([60, 50, 60, 50, 90]),
  play(kind) { if (kind && hx[kind] && kind !== 'play') hx[kind](); },
};

// ---------- sound: chiptune blips (square and triangle waves) made on the fly ----------
let ac = null, master = null;
const voices = {};
export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.connect(ac.destination);
    master.gain.value = settings.get('sound', true) ? 1 : 0;
    for (const v of ['yay', 'awww']) fetch(`assets/${v}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { voices[v] = buf; }).catch(() => {});
    // iPhone sometimes only lets sound out after something has actually played inside a touch: a silent blip.
    try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
  }
  // "suspended" before the first touch; "interrupted" on iPhone after the app was in the background or a call came in
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
/** Is sound actually playing (not waiting for a touch)? */
export const audioRunning = () => !!ac && ac.state === 'running';
// How much detail the effects use (owner: "can we upgrade all the shader animations without overtaxing the game system?"):
// less with Battery saver; otherwise by how smoothly this phone has been drawing (the render loops note every frame).
// 1 is full, 0.75 a little less, 0.5 half. (Settings key 'fx' can force a level, for testing.)
let frameDt = 1 / 60;
export const noteFrame = dt => { if (dt > 0 && dt < 0.5) frameDt += (dt - frameDt) * 0.03; };
export function fxTier() { const f = settings.get('fx', null); if (f != null) return f; if (settings.get('battery', false)) return 0.45; return frameDt < 1 / 48 ? 1 : frameDt < 1 / 32 ? 0.75 : 0.5; }
/** For the music player: the shared audio context and master volume (null until the first tap). */
export const audioOut = () => (ac ? { ac, master } : null);
export function setSound(on) { settings.set('sound', on); if (master) master.gain.value = on ? 1 : 0; }
const NOTES = {
  tick: [['square', 1800, 1800, .02, .4]], button: [['square', 880, 1320, .05, .5]], throw: [['triangle', 300, 900, .16, 1]],
  hit: [['square', 1200, 1700, .05, .6], ['triangle', 2400, 2600, .08, .5]], portal: [['triangle', 200, 500, .4, .7]],
  suck: [['triangle', 900, 180, .7, .7]], seal: [['square', 520, 1040, .08, .5], ['triangle', 1040, 1040, .12, .5]],
  wobble: [['triangle', 230, 150, .13, 1], ['noise', 0, 0, .03, .25]], burst: [['square', 1047, 1047, .06, .6], ['square', 1319, 1319, .06, .6], ['square', 1568, 1568, .06, .6], ['square', 2093, 2093, .18, .6]],
  stamp: [['noise', 0, 0, .04, .5], ['square', 160, 110, .12, .8]], count: [['square', 2000, 2000, .015, .3]], breakout: [['square', 700, 300, .22, .6]],
  rise: [['triangle', 180, 260, .6, .5], ['triangle', 260, 520, 1.2, .55], ['triangle', 520, 900, 1.6, .6]], // the stone winding up
  climax: [['noise', 0, 0, .05, .5], ['triangle', 523, 523, .06, .7], ['triangle', 784, 784, .06, .7], ['triangle', 1047, 1047, .06, .7], ['triangle', 1568, 1568, .07, .7], ['square', 2093, 2093, .4, .45]],
  // the twinkle as the purple light washes over the screen between the catch and the caught screen (owner: "one extra
  // whimsical sfx between the capture and the Kiki reveal", then "too loud, and it kind of sucks": picked option A of
  // three, "but invert it, make it go up"): four soft fairy tings rising, each ringing on under the next. (A note's sixth
  // number, when there is one: seconds until the next note starts; 0 plays it with the next.)
  whimsy: [['sine', 1319, 1330, .7, .35, .11], ['sine', 1760, 1775, .7, .35, .11], ['sine', 2093, 2110, .7, .35, .11], ['sine', 2637, 2660, 1, .35]],
  // the Rune Stone hitting Kiki (owner: "a little bonk noise"; picked: a soft low thump and a rubbery boink, together)
  bonk: [['sine', 98, 58, .17, 1.2, 0], ['noise', 300, 120, .05, .3, 0], ['sine', 950, 280, .13, 1], ['sine', 280, 380, .06, .6]],
  // winning a battle (owner: "a tiny little victory sound, like after he gets the flag with a special bonus"): a tiny
  // chiptune fanfare of our own, and a bonus sparkle
  win: [['square', 392, 392, .09, .5], ['square', 523, 523, .09, .5], ['square', 659, 659, .09, .5], ['square', 784, 784, .18, .55], ['square', 659, 659, .09, .5], ['square', 784, 784, .36, .6],
    ['triangle', 2093, 2093, .06, .5], ['triangle', 2637, 2637, .06, .5], ['triangle', 3136, 3136, .06, .5], ['triangle', 4186, 4186, .35, .45]],
  // the Spiral Rite's taps (owner: "the tap sucks", picked option C of three): a quick glint up and a ring for a Perfect,
  // a softer glint for a Good
  tapPerfect: [['sine', 2093, 2600, .06, .5], ['sine', 3136, 3136, .32, .45]], tapGood: [['sine', 1760, 1900, .1, .4]],
  bounce: [['triangle', 320, 190, .09, 1]], fizzle: [['noise', 0, 0, .3, .35]], pickup: [['square', 784, 784, .05, .5], ['square', 1175, 1175, .05, .5], ['square', 1568, 1568, .1, .5]],
};
export function sfx(name, vol = 0.5, pitch = 1) {
  if (!ac || !NOTES[name]) return;
  let t = ac.currentTime;
  for (const [wave, f0, f1, dur, v, gap] of NOTES[name]) {
    const g = ac.createGain(); g.connect(master);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol * 0.3, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    if (wave === 'noise') {
      const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = b; s.start(t);
      // (with a pitch, noise goes through a low-pass from f0 to f1: a thump or a crunch, not a hiss)
      if (f0 > 0) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0 * pitch, t); f.frequency.linearRampToValueAtTime(f1 * pitch, t + dur); s.connect(f); f.connect(g); } else s.connect(g);
    } else {
      const o = ac.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f0 * pitch, t); o.frequency.linearRampToValueAtTime(f1 * pitch, t + dur); o.connect(g); o.start(t); o.stop(t + dur + 0.02);
    }
    t += gap ?? dur;
  }
}
/**
 * The rune stone's spin (owner: "if the player is spinning a rune stone before throwing, play a magical sound that
 * endures the spin"): a soft glowing hum (a chord with a gentle shimmer) with little chimes twinkling over it, for as
 * long as the spin lasts. It brightens and lifts as you spin faster and fades away if you stop; thrown, it ends in a
 * rising sparkle. speed(radians a second) as you spin; end(thrown) when you let go. (ctx/out: for rendering a sample.)
 */
export function spinSound(ctx = ac, out = master) {
  if (!ctx || !out) return { speed() {}, end() {} };
  const T = () => ctx.currentTime, bus = ctx.createGain(); bus.gain.value = 0; bus.connect(out);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.6; lp.connect(bus);
  // (an echo gives the chimes their shimmer)
  const echo = ctx.createDelay(0.6), fb = ctx.createGain(), wet = ctx.createGain(); echo.delayTime.value = 0.16; fb.gain.value = 0.42; wet.gain.value = 0.55;
  echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(bus);
  const BASE = 329.63, voices = [[1, 'sine', 0.5], [1.5, 'sine', 0.26], [2, 'triangle', 0.13], [3.005, 'sine', 0.05], [4.01, 'sine', 0.03]].map(([m, type, v]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = BASE * m; g.gain.value = v; o.connect(g); g.connect(lp); o.start(); return [o, m]; });
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 5.2; lfoG.gain.value = 7; lfo.connect(lfoG); for (const [o] of voices) lfoG.connect(o.detune); lfo.start(); // (a gentle vibrato)
  // (air: a soft breath of high noise that swishes with the spin)
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain(); noise.buffer = nb; noise.loop = true; bp.type = 'bandpass'; bp.frequency.value = 6000; bp.Q.value = 1.4; ng.gain.value = 0;
  noise.connect(bp); bp.connect(ng); ng.connect(bus); noise.start();
  const CHIMES = [1318.5, 1480, 1661.2, 1975.5, 2217.5, 2637], chime = (f, at, v) => { // (a little bell: two partials, a quick fade)
    for (const [m, vv] of [[1, 1], [2.76, 0.25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * vv, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, at + 0.55); o.connect(g); g.connect(bus); g.connect(echo); o.start(at); o.stop(at + 0.6); } };
  let k = 0, target = 0, heard = T(), next = T() + 0.05, done = false;
  const step = () => {
    if (done) return; const now = T();
    if (now - heard > 0.12) target *= 0.8; // (no spin coming in: it fades)
    k += (target - k) * 0.3;
    bus.gain.setTargetAtTime(0.15 * Math.pow(k, 0.7), now, 0.06); lp.frequency.setTargetAtTime(900 + 3800 * k, now, 0.08);
    for (const [o, m] of voices) o.frequency.setTargetAtTime(BASE * m * (1 + 0.12 * k), now, 0.1);
    ng.gain.setTargetAtTime(0.06 * k, now, 0.08); bp.frequency.setTargetAtTime(5000 + 4500 * k + 900 * Math.sin(now * 9), now, 0.05);
    if (k > 0.05 && now >= next) { chime(CHIMES[Math.floor(Math.random() * CHIMES.length)] * (1 + 0.06 * k), now + 0.01, 0.06 + 0.07 * k); next = now + (0.24 - 0.13 * k) * (0.7 + Math.random() * 0.6); }
  };
  const timer = setInterval(step, 40);
  return {
    speed(rad) { target = Math.min(1, Math.max(target * 0.6, Math.abs(rad) / 12)); heard = T(); },
    end(thrown) {
      if (done) return; done = true; clearInterval(timer); const now = T();
      if (thrown) [1975.5, 2637, 3322.4].forEach((f, i) => chime(f, now + i * 0.07, 0.11)); // (a rising sparkle as it leaves your hand)
      bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(0, now + (thrown ? 0.9 : 0.35));
      const stop = now + 1.4; for (const [o] of voices) o.stop(stop); lfo.stop(stop); noise.stop(stop);
      setTimeout(() => { try { bus.disconnect(); } catch (e) {} }, 1600);
    },
  };
}
/** The "yay" and "awww" clips: quiet, and only about half the time. */
export function voice(name, chance = 0.5) {
  if (!ac || !voices[name] || Math.random() > chance) return;
  const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.14; s.buffer = voices[name]; s.connect(g); g.connect(master); s.start(); // (turned down, owner: "turn the yay and awww down")
}

// ---------- small UI helpers ----------
export const $ = id => document.getElementById(id);
export function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'sticker toast'; t.textContent = msg; $('toasts').appendChild(t); setTimeout(() => t.remove(), ms);
}
export function pop(text, color = '#ff5d8f') {
  const p = $('pop'); p.textContent = text; p.style.color = color; p.classList.add('show');
  clearTimeout(pop._t); pop._t = setTimeout(() => p.classList.remove('show'), 1100);
}
/** A panel over the game; returns {root, close}. */
export function panel(html, onClose) {
  const dim = document.createElement('div'); dim.className = 'panel-dim';
  dim.innerHTML = `<div class="sticker panel">${html}</div>`;
  $('overlay').appendChild(dim);
  const close = () => { dim.remove(); onClose && onClose(); };
  return { root: dim, close };
}
export function shake(el, px = 14, ms = 400) {
  const t0 = performance.now();
  const step = now => { const k = (now - t0) / ms; if (k >= 1) { el.style.transform = ''; return; } el.style.transform = `translate(${(Math.random() * 2 - 1) * px * (1 - k)}px, ${(Math.random() * 2 - 1) * px * (1 - k)}px)`; requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
// ---------- units (Phase 5): kilometres or miles ----------
export const miles = () => settings.get('units', 'km') === 'mi';
export function fmtDist(m) { if (!miles()) return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; const ft = m * 3.281; return ft < 1000 ? Math.round(ft) + ' ft' : (m / 1609.34).toFixed(1) + ' mi'; }
export const fmtKm = (km, d = 1) => miles() ? (km / 1.60934).toFixed(d) + ' mi' : km.toFixed(d) + ' km';
