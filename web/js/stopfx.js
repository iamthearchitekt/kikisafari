// The supply stop's big moment (owner: "make the circle supply stop animation happen longer, cause the phone to vibe and
// do a magical shader animation to make it climax").
//
// A swipe sets the rune stone spinning hard. It keeps spinning, then slows, ticking (sound and a buzz) each time a rune
// passes the top, slower and slower, while a vortex of light winds up round it (a shader drawn over the screen, screen-
// blended so it only ever adds light), all in ultraviolet (owner: "not purple and gold, purple ultraviolet"): spiral
// arms of violet mist turning with the stone, a rim of UV light that brightens, sparkles drifting out. In the last
// moments the phone rumbles harder and harder; when the stone stops, the climax: a flash from the centre, an
// ultraviolet shockwave racing out, rays, a heavy buzz and a chime, a shake, and the loot bursts out. Then it all
// settles to a soft afterglow and fades.
import { sfx, vibe, shake } from './services.js';

const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FS = `precision highp float;
uniform vec2 uC; uniform float uR, uT, uCharge, uBurst, uSpin, uFade, uA;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// (noise that wraps round the circle, N cells a turn: plain noise of the angle leaves a seam on the left)
float n(vec2 p, float N){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float a = mod(i.x, N), b = mod(i.x + 1., N); return mix(mix(h(vec2(a, i.y)), h(vec2(b, i.y)), f.x), mix(h(vec2(a, i.y + 1.)), h(vec2(b, i.y + 1.)), f.x), f.y); }
void main(){
  vec2 p = (gl_FragCoord.xy - uC) / uR; float r = length(p), a = atan(p.y, p.x);
  // ultraviolet: deep blue-violet, little red, so screen-blending over the purple sky never turns pink
  vec3 uv = vec3(.36, .02, 1.), violet = vec3(.46, .2, 1.), blue = vec3(.22, .14, 1.), hot = vec3(.62, .52, 1.), white = vec3(.8, .8, 1.);
  // spiral arms of mist winding round the stone, turning with it
  float sw = a + mod(uSpin * .8, 6.2831853) - log(r + .05) * 2.4;
  float arms = pow(.5 + .5 * sin(sw * 3.), 5.);
  float mist = n(vec2(sw * 10. / 6.2831853, r * 3. - uT * .7), 10.) * .75 + n(vec2(sw * 20. / 6.2831853, r * 6. + uT * 1.1), 20.) * .45;
  float around = smoothstep(2.8, .95, r) * smoothstep(.55, .98, r);
  vec3 col = mix(mix(uv, blue, .5 + .5 * sin(sw * 2. - uT)), violet, .5 + .5 * sin(sw + uT)) * arms * mist * around * (.22 + 1.6 * uCharge);
  col += uv * smoothstep(3.5, .8, r) * .16 * uCharge; // an ultraviolet haze filling the screen as it builds
  // the stone's rim, a ring of UV light that brightens as it charges, with runes of light chasing round it
  float rim = exp(-pow((r - 1.) * 13., 2.)) * (.25 + 1.7 * uCharge) * (.65 + .35 * sin(a * 12. - uSpin * 3.));
  col += mix(violet, hot, .5 + .5 * sin(a * 6. + uSpin)) * rim;
  // sparkles drifting outwards
  // (whole cells round the circle)
  vec2 g = vec2((a + 3.14159265) * 9. / 6.2831853, r * 6. - uT * (.5 + 1.4 * uCharge)); vec2 gi = floor(g); float s = h(gi); vec2 gf = fract(g) - .5;
  col += white * smoothstep(.09, 0., length(gf)) * step(.8, s) * (.55 + .45 * sin(uT * 7. + s * 30.)) * smoothstep(3.2, 1.05, r) * uCharge * 1.3;
  // the climax: a flash from the centre, a shockwave racing out, rays
  if (uBurst >= 0.) {
    float w = .9 + uBurst * 5.;
    col += mix(violet, hot, .4) * exp(-pow((r - w) * 2.6, 2.)) * exp(-uBurst * 1.6) * 1.9;
    col += uv * exp(-pow((r - w * .62) * 3.5, 2.)) * exp(-uBurst * 2.2) * 1.8;
    col += white * exp(-r * 1.3) * exp(-uBurst * 6.) * 1.2 + mix(uv, blue, .5) * exp(-r * .6) * exp(-uBurst * 3.) * 1.4;
    col += mix(uv, violet, .6) * pow(.5 + .5 * sin(a * 18. + uBurst * 2.5), 14.) * exp(-uBurst * 2.2) * smoothstep(.3, 1.1, r) * smoothstep(5.5, 1., r) * 1.8;
  }
  // (opaque, for screen-blending; or, with uA, light that is see-through where it's dark: premultiplied, so it adds
  // its light over whatever is under the canvas, like screen, without blending)
  vec3 o = clamp(col * uFade, 0., 1.);
  gl_FragColor = vec4(o, uA > .5 ? max(o.r, max(o.g, o.b)) : 1.);
}`;

/** Spin the stone (`disc`) with the full build-up and climax over `root` (the supply stop screen). `dir` is the swipe's
 *  direction (1 or -1). `onClimax` runs at the peak (show the loot). Resolves when it has settled. */
export function stopClimax(root, disc, { dir = 1, reduced = false, onClimax = () => {} } = {}) {
  return new Promise(resolve => {
    const T = reduced ? 1.6 : 3.6, AFTER = reduced ? 0.8 : 1.6; // spin time, afterglow
    const fx = makeFx(root);
    // (the same purple behind the screen while it spins: the screen shakes, and its edges used to show the map underneath;
    // owner: "the spin of the shop rune causes the edges to show a screen beneath when it vibrates", "I liked the animation")
    const back = document.createElement('div'); back.className = 'stop-backdrop'; root.parentNode.insertBefore(back, root);
    disc.style.transition = 'none'; root.classList.add('charging');
    let t = 0, last = performance.now(), angle = 0, lastNotch = 0, lastTick = 0, climaxed = false, rumble = false, spinFx = 0, kicked = false;
    // a snappy launch (owner: "the rune spin has to be a little more energetic"): a flash and a jolt as it takes off
    sfx('rise', 0.5); sfx('throw', 0.45, 1.3); vibe([30, 24, 40]); disc.classList.remove('burst'); void disc.offsetWidth; disc.classList.add('burst'); if (!reduced) shake(root, 7, 320);
    const frame = now => {
      if (!root.isConnected) { fx && fx.dispose(); back.remove(); return resolve(); } // the screen was closed
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      // speed (turns a second): it whips up to full speed in a blink, roars round, then winds down to a stop
      const k = Math.min(1, t / T), top = 5.4 + 0.35 * Math.sin(t * 23); // (a little flutter at full tilt)
      const v = t < T ? (t < 0.14 ? top * t / 0.14 : k < 0.42 ? top : top * Math.pow(1 - (k - 0.42) / 0.58, 2.1)) : 0;
      angle += dir * v * 360 * dt; spinFx += v * dt * 6.283;
      // the stone swells as it charges, and shudders while it's going fast
      const jit = reduced ? 0 : Math.min(1, v / 5) * 2.2, jx = (Math.random() - 0.5) * jit, jy = (Math.random() - 0.5) * jit;
      if (t <= T) disc.style.transform = `translate(${jx}px, ${jy}px) rotate(${angle}deg) scale(${1 + 0.09 * Math.sin(Math.min(1, k * 1.2) * Math.PI) + 0.025 * Math.sin(t * 31) * (v / 5.4)})`;
      if (!kicked && t > T * 0.45 && !reduced) { kicked = true; shake(root, 4, 400); vibe([18, 30, 22]); } // a second surge as it peaks
      // a tick each time a rune passes the top (12 round the stone), never faster than the phone can buzz
      const notch = Math.floor(Math.abs(angle) / 30);
      if (notch !== lastNotch && now - lastTick > 55 && t < T) { lastNotch = notch; lastTick = now; sfx('tick', 0.18 + 0.25 * k, 0.8 + 0.6 * k); vibe(6 + Math.round(6 * k)); }
      // the last moments: the phone rumbles harder and harder
      if (!rumble && t > T - 0.9 && !reduced) { rumble = true; vibe([14, 40, 18, 32, 24, 26, 30, 20, 38, 14, 46, 10, 60]); }
      if (!climaxed && t >= T) {
        climaxed = true; root.classList.remove('charging'); root.classList.add('climax');
        disc.style.transition = 'transform .5s cubic-bezier(.2,1.6,.4,1)'; disc.style.transform = `rotate(${angle}deg) scale(1)`;
        disc.classList.remove('burst'); void disc.offsetWidth; disc.classList.add('burst');
        sfx('climax', 0.7); sfx('burst', 0.5); vibe(reduced ? 40 : [70, 30, 110, 40, 180]); if (!reduced) shake(root, 16, 600);
        onClimax();
        setTimeout(() => root.classList.remove('climax'), 1200);
      }
      if (fx) fx.draw(t, Math.min(1, 0.25 + Math.pow(k, 0.9) * 0.85), climaxed ? t - T : -1, spinFx, t < T + AFTER * 0.4 ? 1 : Math.max(0, 1 - (t - T - AFTER * 0.4) / (AFTER * 0.6)), disc);
      if (t < T + AFTER) requestAnimationFrame(frame);
      else { fx && fx.dispose(); back.remove(); resolve(); }
    };
    requestAnimationFrame(frame);
  });
}

/** The shader overlay: a canvas over the whole screen, screen-blended (black adds nothing). Also used by the catch
 *  (encounter.js), centred on the portal. */
export function makeFx(root, cls = 'stop-fx', { alpha = false } = {}) {
  const c = document.createElement('canvas'); c.className = cls; root.appendChild(c);
  const gl = c.getContext('webgl', { alpha, antialias: false, premultipliedAlpha: alpha, powerPreference: 'high-performance' });
  if (!gl) { c.remove(); return null; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { c.remove(); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), u = { C: U('uC'), R: U('uR'), T: U('uT'), Ch: U('uCharge'), B: U('uBurst'), S: U('uSpin'), F: U('uFade'), A: U('uA') };
  const scale = Math.min(1.25, (devicePixelRatio || 1) * 0.6); // soft light needs few pixels
  gl.uniform1f(u.A, alpha ? 1 : 0);
  return {
    draw(t, charge, burst, spin, fade, disc) {
      const w = Math.round(c.clientWidth * scale), h = Math.round(c.clientHeight * scale);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
      const cr = c.getBoundingClientRect(), dr = disc.getBoundingClientRect();
      gl.uniform2f(u.C, (dr.left + dr.width / 2 - cr.left) * scale, h - (dr.top + dr.height / 2 - cr.top) * scale);
      gl.uniform1f(u.R, dr.width / 2 * scale); gl.uniform1f(u.T, t); gl.uniform1f(u.Ch, charge); gl.uniform1f(u.B, burst); gl.uniform1f(u.S, spin); gl.uniform1f(u.F, fade);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { const ext = gl.getExtension('WEBGL_lose_context'); c.remove(); if (ext) ext.loseContext(); },
  };
}
