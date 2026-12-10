// KIKI SAFARI on the web. Phase 1 (docs/ROADMAP.md): the street map is the home screen, with your explorer walking
// where you walk. Tap a Kiki to catch it (in AR through the camera, or AR off), tap a supply stop to spin it, tap a
// Rune Circle for the Spiral Rite. The camera view ("AR") is still there for looking around. Menus live in ui.js.
import * as THREE from '../vendor/three.module.min.js';
import * as C from './core.js';
import * as R from './rules.js';
import { WorldView, Location, OsmLoader, drawRadar } from './world.js';
import { StreetMap } from './map.js';
import { Encounter } from './encounter.js';
import { portrait, lookOf, encodeLook, preloadExplorer, forgetExplorerPortraits } from './art.js';
import { openMenu, openExplorer, nearbyPanel, stopPanel, levelUps, confirm, openSettings } from './ui.js';
import { runTutorial, spawnStarters } from './tutorial.js';
import { loadWeather, mods, openEvents, did, walked, openEggs, openTasks, openMedals } from './phase2.js';
import { circlePanel, healKiki } from './battle.js';
import { startTitle } from './title.js';
import { initOnline, connect, checkIn, syncProfile, openFriends, openLeagues, openAccount } from './social.js';
import { cosmicCanvas } from './art.js';
import { playMusic, musicName, setMusic } from './music.js';
import { premium, light } from './lux.js';
import { $, toast, panel, hx, sfx, unlockAudio, audioRunning, setSound, settings, loadProgress, saveProgress, tuning, saveTuning, debug, saveDebug, fmtDist, view, noteFrame } from './services.js';

const app = {
  progress: loadProgress(), progressApi: C.progressApi, caught: new Set(), mapMode: true, tasks: new Set(), encounter: null,
  tracking: null, extraThings: [], arOn: true, hatchQueue: [], weather: null, weatherNow: null,
  save() { saveProgress(this.progress); },
  debugNight: () => debug.night,
};
app.loc = new Location();
app.mods = () => mods(app);
app.healKiki = k => healKiki(app, k);
app.did = ev => did(app, ev);
app.open = name => ({ eggs: openEggs, tasks: openTasks, medals: openMedals, events: openEvents, friends: openFriends, leagues: openLeagues, account: openAccount })[name](app);
initOnline(app);
app.checkIn = () => checkIn(app);
app.syncProfile = () => app.online && app.online.signedIn ? syncProfile(app) : null;
app.osm = new OsmLoader();

// ---------- rendering ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: true, stencil: true }); // (stencil: building shadows on the map)
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0); premium(renderer);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; // (only a catch's Kiki casts shadows)
app.world = new WorldView(app);
app.map = new StreetMap(app);
app.osm.listeners.push((cell, area) => app.map.addArea(cell, area));
// The 3D anime explorer: yours loads first (the map avatar and portraits switch over as soon as it is in), then every
// outfit for your body and every hairstyle in the background for the look picker (friends' looks load when shown).
// Nico Sass (the guide, outfit 4) comes along, since she greets new explorers straight away.
const freshPortraits = () => { forgetExplorerPortraits(); document.querySelectorAll('img.who').forEach(im => { im.src = portrait('explorer-full:4:3', 384); }); };
// Every other outfit and hairstyle (several MB) is only loaded when the look picker opens (it shows a loading badge),
// not in the background at every start: that cost data and stutter on the map for a screen most visits never open.
const rue = () => preloadExplorer(lookOf({ outfit: 4, skin: 0 })).then(freshPortraits).catch(() => {});
preloadExplorer(lookOf(app.progress.explorer)).then(() => { freshPortraits(); app.map.setExplorer(); }).catch(() => {})
  .finally(() => { if (app.progress.tutorial === 'done') setTimeout(rue, 6000); else rue(); });
light(renderer, app.map.scene, 'day', 0.5); light(renderer, app.world.scene, 'day', 0.6); // soft reflections on Kikis, stones and circles
// The camera picture, sky and 3D layers cover the whole screen (CSS: 100lvh). Their real size is measured from the
// canvas: on iOS 26 Safari, innerHeight stops short of the screen under the floating toolbar (owner's friend, iPhone 17:
// "AR mode isn't full screen").
function resize() {
  const c = $('gl'); view.w = c.clientWidth || innerWidth; view.h = c.clientHeight || innerHeight;
  renderer.setSize(view.w, view.h, false);
  for (const cam of [app.world.camera, app.map.camera]) { cam.aspect = view.w / view.h; cam.updateProjectionMatrix(); }
}
addEventListener('resize', resize);
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe($('gl'));
/** Battery saver (Settings): a lighter picture (1× pixels) and 30 frames a second on the map. Catches stay smooth. */
app.applyBattery = () => { renderer.setPixelRatio(settings.get('battery', false) ? 1 : Math.min(2, devicePixelRatio || 1)); resize(); };
app.applyBattery();

// ---------- title ----------
let titleScene = null;
function showTitleScene() { if (!titleScene && !$('title').hidden) titleScene = startTitle($('title-stage')); }
function hideTitleScene() { if (titleScene) { titleScene.stop(); titleScene = null; } }
setTimeout(() => { $('title-bg').querySelector('img').src = cosmicCanvas(768).toDataURL(); showTitleScene(); }, 0);
// One Settings button on the title screen (sound, music, motion and the rest live in Settings).
app.refreshTitle = () => {};
app.setSound = on => setSound(on);
// A tip of the day on the title screen (owner: "let's add a daily tip to the home screen that rotates, with the watch your
// surroundings warning as just one of the tips"): a new one each day, the same for everyone that day.
const TIPS = [
  'Heads up! Watch your surroundings while you play.',
  'Flick the stone as the ring shrinks small for a Great or Excellent throw.',
  'Circle the stone with your finger before you flick it for a spin bonus.',
  'A Honey Leaf makes a Kiki easier to catch on your next throw.',
  'Feed a Kiki a Sun Seed and catch it for double Fluff.',
  'Spin a supply stop every day to keep your streak going.',
  'Walk with a buddy Kiki and it finds Fluff for you along the way.',
  'Eggs hatch as you walk. Keep a nest busy!',
  'Moon and Star Stones catch Kikis more easily than Rune Stones.',
  'Rustling leaves on the map mean a Kiki is hiding there. Walk closer to see it.',
  'Different places have different Kikis: try a park, the water or the woods.',
  'Some Kikis only come out at night.',
  'In battle, Water beats Ember, Ember beats Leaf and Leaf beats Water.',
  'Swipe sideways in a battle to dodge a big attack.',
  'Do the Spiral Rite at a Rune Circle once a day for Sprouts.',
];
{ const d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); $('title-tip').textContent = TIPS[day % TIPS.length]; }
$('title-settings').onclick = () => { unlockAudio(); sfx('button', 0.35); hx.light(); openSettings(app, { fromTitle: true }); };
// Share the game (owner: "add a share button that links the game so you can share with your friends", "make it a small
// button on the main page"): the phone's share sheet with the game's link (and your friend code, if you're online), or,
// with no share sheet, the link copied.
$('title-share').onclick = async () => {
  unlockAudio(); sfx('button', 0.35); hx.light();
  const url = location.origin + location.pathname.replace(/index\.html$/, ''), code = app.online && app.online.player && app.online.player.friend_code;
  const text = `Come catch Kikis with me in KIKI SAFARI! 🌀${code ? ` My friend code is ${code}.` : ''}`;
  if (navigator.share) { try { await navigator.share({ title: 'KIKI SAFARI', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const btn = $('title-share'), say = t => { btn.textContent = t; setTimeout(() => { btn.textContent = '↗ Share'; }, 2200); };
  try { await navigator.clipboard.writeText(`${text} ${url}`); say('✓ Link copied'); } catch (e) { prompt('Copy this link for your friends:', url); }
};
// Music. Browsers (iPhone Safari above all) won't play any sound until the player touches the screen, so the music
// for the current screen is queued now and starts with the very first touch anywhere. iPhone also pauses the game's
// sound when you leave the app; the first touch after coming back starts it again.
playMusic('title');
const wakeAudio = () => { if (audioRunning() && musicName() === null) return; unlockAudio(); playMusic(musicName()); };
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, wakeAudio, { capture: true, passive: true });
// A live battle invite (pvp.js): the notification opens ./?pvp=<id>&league=<league>, or, with the game already open, the
// service worker passes the link on. The battle starts once you're in the game (from the title screen: after Play).
const openInvite = url => { try { const q = new URL(url, location.href).searchParams, id = q.get('pvp'); if (!id) return;
  const v = { id, league: q.get('league') || 'open' }; if (app.started) import('./pvp.js').then(m => m.joinLive(app, v.id, v.league)); else { app.pendingPvp = v; const tip = $('title-tip'); if (tip && !$('title').hidden) { tip.textContent = '⚔️ A live battle is waiting for you: tap Play to join!'; tip.hidden = false; } else toast('A live battle is waiting: tap Play to join!', 4000); } } catch (e) {} };
if (new URLSearchParams(location.search).get('pvp')) { openInvite(location.href); history.replaceState(null, '', location.pathname); }
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.open) openInvite(e.data.open); });
$('play').onclick = () => {
  unlockAudio(); sfx('button', 0.4); hx.light();
  if (localStorage.getItem('kiki-perms') === 'asked') startSensors(); else { $('perms').hidden = false; }
};
$('perms-go').onclick = () => { unlockAudio(); localStorage.setItem('kiki-perms', 'asked'); startSensors(); };

// ---------- camera ----------
// The camera is a live viewfinder only: no microphone, nothing is recorded, saved or uploaded; frames go straight
// from the camera to the <video> behind the 3D. It's only on during AR catches and the AR view, and switched off
// everywhere else (map, menus, title screen, app in the background) so the iPhone's green camera dot goes away too.
const CAMERA = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
let stream = null, camWanted = false, camTapToResume = false;
function camOn() {
  camWanted = true;
  if (stream && stream.getVideoTracks().some(t => t.readyState === 'live')) return Promise.resolve(stream);
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);
  return navigator.mediaDevices.getUserMedia(CAMERA).then(s => {
    if (!camWanted) { for (const t of s.getTracks()) t.stop(); return null; } // switched off while it was starting
    camOff(); camWanted = true;
    stream = s; const v = $('cam'); v.srcObject = s; v.play().catch(() => {});
    app.world.orient.recalibrate(); // line up with north once, then hold still (see Orientation in world.js)
    return s;
  }).catch(() => null);
}
function camOff() {
  camWanted = false;
  if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; }
  $('cam').srcObject = null;
}
const night = () => C.isNight(app.loc.fix || { lat: 40, lon: -74 }, new Date()) || debug.night;
/** Does what's on screen need the camera? */
const cameraWanted = () => !$('game').hidden && (app.encounter ? app.arOn : !app.mapMode);
/** Show the camera, or the sky-and-meadow stand-in, behind the 3D. */
function layers() {
  const live = !!stream && cameraWanted();
  if (app.mapMode && !app.encounter) { $('cam').hidden = true; $('sky').hidden = true; if (app.world.ground) app.world.ground.visible = false; }
  else app.world.setStandIn(!live, night());
}
function resumeCam() {
  if (!cameraWanted()) { camOff(); layers(); return Promise.resolve(null); }
  return camOn().then(s => {
    layers();
    if (s || !cameraWanted()) return s;
    if (app.encounter) { app.setEncounterAR(false); toast("Couldn't start the camera, so AR is off for this catch.", 3200); }
    else { camTapToResume = true; toast('Tap the screen to turn the camera back on.', 3500); }
    return null;
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { camOff(); } else resumeCam(); });

/** Must run inside a tap: iPhone only shows the motion prompt for a user gesture. The camera is asked for at the first AR catch. */
function startSensors() {
  $('perm-status').textContent = 'Asking your phone…';
  const pOri = (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function')
    ? DeviceOrientationEvent.requestPermission().catch(() => 'denied') : Promise.resolve('granted');
  const pLoc = app.loc.start();
  pOri.then(ori => {
    hideTitleScene(); $('title').hidden = true; $('perms').hidden = true; $('game').hidden = false;
    app.mapMode = true; applyMode(); refreshHud(true);
    if (ori !== 'granted') toast("No motion access: the map won't turn with you. Drag to turn it.", 4200);
    runTutorial(app); playMusic('map'); app.started = true;
    connect(app); // online features (Phase 4); the game works without them
    if (app.pendingPvp) { const v = app.pendingPvp; app.pendingPvp = null; setTimeout(() => import('./pvp.js').then(m => m.joinLive(app, v.id, v.league)), 1200); } // (opened from a live battle invite)
  });
  const wx = () => { if (app.loc.fix) loadWeather(app); };
  setTimeout(wx, 3000); if (!app.wxTimer) app.wxTimer = setInterval(wx, 10 * 60e3);
  pLoc.then(ok => { if (!ok) toast(app.loc.problem || "Couldn't get your location.", 5000); });
}

app.goHome = function goHome() {
  if (app.encounter) return;
  camOff(); camTapToResume = false;
  $('game').hidden = true; $('title').hidden = false; app.mapMode = true; applyMode(); showTitleScene(); playMusic('title');
};
$('btn-view').onclick = () => { app.mapMode = !app.mapMode; applyMode(); sfx('button', 0.35); hx.light(); };
$('btn-north').onclick = () => { app.map.north(); sfx('button', 0.3); };
$('btn-menu').onclick = () => { sfx('button', 0.4); hx.light(); openMenu(app); };
$('btn-me').onclick = () => { sfx('button', 0.35); openExplorer(app); };
$('btn-nearby').onclick = () => { sfx('button', 0.35); nearbyPanel(app); };
$('on-chip').onclick = () => { sfx('button', 0.35); openEvents(app); };
function applyMode() {
  const m = app.mapMode;
  $('btn-view').textContent = m ? 'AR' : 'Map'; $('btn-view').setAttribute('aria-label', m ? 'Switch to the camera view' : 'Switch to the map');
  $('btn-north').hidden = !m; $('ar-bits').hidden = m; $('attribution').hidden = !m; $('hud').classList.toggle('ar', !m);
  app.world.setVisible(!m);
  resumeCam();
}

// ---------- interactions ----------
app.interact = t => {
  if (app.loc.locked) return toast(C.MOVING_FAST);
  const d = C.distance(app.loc.fix, t.where);
  if (d > (t.reach || C.ACTION)) { hx.light(); return toast(`${t.kind === 'stop' ? 'That supply stop' : t.kind === 'circle' ? t.name : 'That Kiki'} is ${fmtDist(d)} away. Get inside the white circle.`); }
  if (t.kind === 'kiki') startEncounter(t);
  else if (t.kind === 'stop') { sfx('button', 0.35); hx.light(); stopPanel(app, t); }
  else circlePanel(app, t);
};
app.rustleTap = t => { hx.light(); app.tracking = t.id; refreshHud(true); toast('Something is rustling in the leaves… Walk closer! (Tracking it for you.)', 3200); };
app.pinHome = () => {
  const h = app.world.orient.facing * Math.PI / 180;
  localStorage.setItem('kiki-home', JSON.stringify(C.fromLocal(app.loc.fix, Math.sin(h) * 7, Math.cos(h) * 7)));
  app.world.nextPlan = 0;
};
/** The nearest named place, for "caught near …" (stays on this phone). */
app.placeName = () => { const t = app.world.things.find(x => (x.kind === 'stop' || x.kind === 'circle') && x.distance < 150 && !/^(Supply Stop|Circle Supply Stop)$/.test(x.name)); return t ? t.name : ''; };
app.refreshHud = () => refreshHud(true);
app.onStopSpun = null;

/** AR on or off during a catch. Off: the camera picture is replaced by the sky and meadow, but the view still follows
 *  the phone as you turn and tilt it (owner: "when I turn AR off the digital world is static, I can't move the camera");
 *  only a device with no motion sensors gets a fixed view (drag to look). */
app.setEncounterAR = async on => {
  settings.set('ar', on);
  if (on) { const s = await camOn(); if (!s) { toast("Couldn't start the camera, so AR stays off.", 3000); on = false; } }
  app.arOn = on; const o = app.world.orient; o.locked = false;
  if (!on) camOff();
  layers();
};

/** Catch a raid boss you just beat: a set number of Raid Stones. */
app.raidCatch = (raid, stones) => { const v = C.variant(raid.sp); startEncounter({ kind: 'kiki', id: 'raid:' + raid.id, name: v.name, variant: v, where: { ...app.loc.fix }, raid: { raid, stones } }); };
/** A Kiki from a task or the story, right where you are (it can't run away). */
app.rewardEncounter = sp => { const v = C.variant(sp); startEncounter({ kind: 'kiki', id: 'reward:' + sp + ':' + Date.now(), name: v.name, variant: v, where: { ...app.loc.fix }, reward: true }); };

async function startEncounter(t) {
  if (app.encounter) return;
  if (app.progress.kikis.length >= R.kikiMax(app.progress)) { hx.warning(); return toast(`Your collection is full (${R.kikiMax(app.progress)}). Send some Kikis home, or get more room in the Shop.`, 3600); }
  if (!t.raid && !R.STONES.some(id => app.progress.items[id] > 0)) { hx.warning(); return toast('Out of stones! Spin a supply stop to get more.', 3200); }
  hx.medium(); sfx('pickup', 0.35);
  app.encounter = { pending: true }; playMusic('encounter');
  app.world.setVisible(false);
  await app.setEncounterAR(settings.get('ar', true));
  app.encounter = new Encounter(app, t, async why => {
    const enc = app.encounter; app.encounter = null; app.world.orient.locked = false; playMusic('map');
    if (why === 'caught' && !t.starter) app.caught.add(t.id);
    app.world.setVisible(!app.mapMode); app.world.nextPlan = 0; app.save(); resumeCam(); refreshHud(true);
    if (why === 'fled') toast(`${/ Kiki$/.test(t.name) ? 'The ' + t.name : t.name} ran away!`, 2800);
    if (why === 'caught' && enc.ups && enc.ups.length) await levelUps(app, enc.ups);
    if (why === 'caught' && t.starter && app.onStarterCaught) app.onStarterCaught();
  }, { starter: !!t.starter });
}

// ---------- testing tools (Settings ▸ Testing tools) ----------
app.tuningPanel = function tuningPanel() {
  const sliders = [['strength', 'Throw strength', 0.3, 3, 0.05], ['aimAssist', 'Aim assist', 0, 1, 0.05], ['odds', 'Catch odds ×', 0.1, 5, 0.05], ['gravity', 'Gravity (m/s²)', 2, 20, 0.1], ['hitRadius', 'Hit size (m)', 0.1, 1, 0.01]];
  const toggles = [['night', 'Force night (Moonbeam)'], ['surge', 'Force Portal Surge'], ['home', 'Home test Rune Circle'], ['sparkle', 'Sparkle Kikis 1 in 3']];
  const p = panel(`<h2>Testing tools</h2><div class="tune">${sliders.map(([k, l, a, b, s]) => `<label>${l}: <b id="tv-${k}">${tuning[k]}</b><input type="range" min="${a}" max="${b}" step="${s}" value="${tuning[k]}" data-k="${k}"></label>`).join('')}</div>
    <div class="stack">${toggles.map(([k, l]) => `<button class="pill small cream" data-t="${k}">${l}: ${debug[k] ? 'on' : 'off'}</button>`).join('')}
    <button class="pill small pink" id="t-pin">Move test Rune Circle here</button>
    <div class="row"><button class="pill small sky" id="t-stones">+30 stones</button><button class="pill small sky" id="t-xp">+5,000 XP</button><button class="pill small sky" id="t-res">+50 Fluff, +5k Sprouts</button></div>
    <div class="row"><button class="pill small sky" id="t-km">Walk 1 km</button><button class="pill small sky" id="t-eggs">+3 eggs</button><button class="pill small sky" id="t-wx"></button></div>
    <p class="d" style="font-size:13px;margin:0;color:#4d5aa6;overflow-wrap:anywhere">Map: ${app.osm.data.covers(app.loc.fix || { lat: 0, lon: 0 }) ? 'loaded here' : 'not loaded here'} · ${app.osm.data.cells.size} areas${app.osm.server ? ' · server ' + app.osm.server : ''}${app.osm.lastError ? ' · last problem: ' + app.osm.lastError.replace(/[<>&]/g, '') : ''} · version ${window.KIKI_VERSION || '?'}</p>
    <button class="pill small sky" id="t-map">Try the map again now</button>
    <div class="row"><button class="pill small cream" id="t-reset">Reset sliders</button><button class="pill small cream" id="t-wipe">Start over</button><button class="pill small" id="t-done">Done</button></div></div>`);
  p.root.querySelectorAll('input[type=range]').forEach(i => i.oninput = () => { tuning[i.dataset.k] = +i.value; p.root.querySelector('#tv-' + i.dataset.k).textContent = i.value; saveTuning(); });
  p.root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; debug[k] = !debug[k]; saveDebug(); b.textContent = `${toggles.find(x => x[0] === k)[1]}: ${debug[k] ? 'on' : 'off'}`; app.world.nextPlan = 0; });
  p.root.querySelector('#t-pin').onclick = () => { app.pinHome(); toast('Test Rune Circle moved here.'); };
  p.root.querySelector('#t-stones').onclick = () => { R.addItems(app.progress, { rune: 30 }, true); app.save(); toast('+30 Rune Stones'); };
  p.root.querySelector('#t-xp').onclick = async () => { const ups = R.giveXp(app.progress, 5000); app.save(); refreshHud(true); p.close(); await levelUps(app, ups); };
  p.root.querySelector('#t-res').onclick = () => { for (const v of C.VARIANTS) app.progress.fluff[v.family] = (app.progress.fluff[v.family] || 0) + 50; app.progress.sprouts += 5000; app.save(); toast('+50 of every Fluff, +5,000 Sprouts'); };
  p.root.querySelector('#t-km').onclick = () => { app.progress.stats.km += 1; walked(app, 1); toast('Walked 1 km (pretend)'); };
  p.root.querySelector('#t-eggs').onclick = () => { for (let i = 0; i < 3; i++) R.newEgg(app.progress); app.save(); toast('+3 eggs'); };
  const wxs = [null, ...Object.keys(R.WEATHER)], wxb = p.root.querySelector('#t-wx'), wxl = () => { wxb.textContent = 'Weather: ' + (debug.weather ? R.WEATHER[debug.weather].name : 'real'); };
  wxl(); wxb.onclick = () => { debug.weather = wxs[(wxs.indexOf(debug.weather || null) + 1) % wxs.length]; saveDebug(); wxl(); app.world.nextPlan = 0; };
  p.root.querySelector('#t-reset').onclick = () => { Object.assign(tuning, { strength: 1, ringPeriod: 2.4, aimAssist: 0.35, odds: 1, gravity: 9.81, hitRadius: 0.26 }); saveTuning(); p.close(); app.tuningPanel(); };
  p.root.querySelector('#t-wipe').onclick = async () => { p.close(); if (await confirm('Start over? This deletes your explorer, Kikis and items on this phone.', 'Delete everything')) { localStorage.removeItem('kiki-safari-progress'); location.reload(); } };
  p.root.querySelector('#t-map').onclick = () => { app.osm.retry.clear(); app.osm.fails.clear(); if (app.loc.fix) app.osm.need(app.loc.fix); toast('Loading the map…'); p.close(); };
  p.root.querySelector('#t-done').onclick = p.close;
};

// ---------- input on the 3D view ----------
const gl = $('gl'), pointers = new Map(); let press = null, pinch = 0;
gl.addEventListener('pointerdown', e => { if (camTapToResume) { camTapToResume = false; resumeCam(); } pointers.set(e.pointerId, [e.clientX, e.clientY]); press = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, ly: e.clientY, moved: false }; });
addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (app.encounter || !press) return;
  if (pointers.size >= 2 && app.mapMode) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) app.map.zoom(pinch / d); pinch = d; press.moved = true; return;
  }
  const dx = e.clientX - press.lx, dy = e.clientY - press.ly; press.lx = e.clientX; press.ly = e.clientY;
  if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) press.moved = true;
  if (app.mapMode) app.map.rotate(dx); else app.world.orient.drag(dx, dy);
});
addEventListener('pointerup', e => {
  pointers.delete(e.pointerId); if (pointers.size < 2) pinch = 0;
  if (!press || app.encounter) { press = null; return; }
  if (!press.moved && performance.now() - press.t < 500) (app.mapMode ? app.map : app.world).tap(e.clientX, e.clientY);
  press = null;
});
gl.addEventListener('wheel', e => { if (app.mapMode) app.map.zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: true });
const keys = {};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.key.toLowerCase()] = true; if (e.key === 'Shift') keys.shift = true; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') keys.shift = false; });

// ---------- full-screen pages ----------
// A page with its own opaque background covering the whole screen (Kikis, a Kiki, the bag, the shop, a battle, the
// caught screen…) hides the game completely, so the map or camera view isn't drawn underneath it. (It used to be: the
// map at full cost every frame behind every page, and in battles behind the battle's own 3D stage.)
let covered = false, coverTick = 0;
function checkCovered() {
  covered = false;
  for (const el of $('overlay').children) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.99) continue;
    const r = el.getBoundingClientRect(); if (r.left > 1 || r.top > 1 || r.right < view.w - 1 || r.bottom < view.h - 1) continue;
    if (cs.backgroundImage !== 'none' || /^rgb\(/.test(cs.backgroundColor)) { covered = true; return; } // rgba(…) is see-through
  }
}
new MutationObserver(checkCovered).observe($('overlay'), { childList: true });

// ---------- loop ----------
let last = performance.now(), time = 0, hudTick = 0, walkFix = null;
function frame(now) {
  // battery saver: 30 frames a second on the map and in AR (catches and battles stay at full speed)
  if (settings.get('battery', false) && !app.encounter && !app.inBattle && now - last < 30) { requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000); noteFrame((now - last) / 1000); last = now; time += dt;
  for (const task of [...app.tasks]) if (task(dt)) app.tasks.delete(task);
  if (!$('game').hidden && app.loc.fix) {
    app.loc.simWalk(keys, app.mapMode ? (app.map.yaw || 0) : app.world.orient.heading, dt);
    // AR with the camera live: the view is drawn as the phone was held when the picture on screen was taken, and pinned
    // to the picture so nothing drifts (world.js Orientation, vtrack.js)
    const o = app.world.orient, v = $('cam'), live = !!(stream && cameraWanted() && o.have && !o.locked && v.readyState >= 2 && !covered);
    o.delayed = live;
    app.world.update(dt);
    if ((coverTick -= dt) <= 0) { coverTick = 0.25; checkCovered(); } // (pages fade and slide in: look again now and then)
    if (live) app.world.vlock.update(v, view.w, view.h); else if (app.world.vlock.on && !covered) app.world.vlock.stop();
    if (app.encounter && app.encounter.update) app.encounter.update(dt, time);
    if (covered) { /* nothing to see under the page */ }
    else if (app.mapMode && !app.encounter) { app.map.update(dt, time, app.loc.fix, app.world.orient.facing, app.world.things); renderer.render(app.map.scene, app.map.camera); }
    else renderer.render(app.world.scene, app.world.camera);
    if ((hudTick -= dt) <= 0) { hudTick = 0.1; hud(); }
  } else if (!$('game').hidden) {
    app.world.update(dt); renderer.clear();
    $('status').hidden = false; $('status').textContent = app.loc.problem || 'Finding where you are…';
  }
  requestAnimationFrame(frame);
}

// ---------- updates ----------
// Check for a new version whenever the game comes back to the front, and switch to it at a quiet moment (title screen,
// or the map with nothing open), so fixes reach the Home Screen app without having to close it by hand.
document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
setInterval(() => {
  if (!window.kikiUpdateReady) return;
  // (never in the middle of the opening on the title screen: that made it start over)
  const quiet = (!$('title').hidden && !window.kikiIntroPlaying) || ($('title').hidden && !app.encounter && !app.inBattle && !$('overlay').children.length);
  if (quiet) { window.kikiUpdateReady = false; app.save(); toast('Updating KIKI SAFARI…', 1500); setTimeout(() => location.reload(), 900); }
}, 2000);
if (window.caches) caches.keys().then(k => { const v = k.find(x => x.startsWith('kiki-safari-')); if (v) window.KIKI_VERSION = v.slice(12, 18); }).catch(() => {});

// ---------- HUD ----------
let hudSig = '';
function refreshHud(force) {
  const p = app.progress, L = R.levelOf(p.xp), lo = R.xpFor(L), hi = R.xpFor(L + 1);
  const sig = encodeLook(lookOf(p.explorer));
  if (force || $('me-face').dataset.sig !== sig) { $('me-face').src = portrait(`explorer:${sig}`, 160); $('me-face').dataset.sig = sig; }
  $('me-lvl').textContent = L; $('me-xp').style.width = (L >= R.MAX_LEVEL ? 100 : (p.xp - lo) / (hi - lo) * 100) + '%';
  if (force) hudSig = '';
}
function hud() {
  const p = app.progress, facing = app.world.orient.facing, things = app.world.things;
  if (!app.mapMode) drawRadar($('radar'), things, app.world.orient.heading);
  // Nearby button: the three closest Kikis (silhouettes until caught), or the one you're tracking.
  const kikis = things.filter(t => t.kind === 'kiki'), tracked = app.tracking && kikis.find(t => t.id === app.tracking);
  if (app.tracking && !tracked && things.length) app.tracking = null; // it's gone
  const show = tracked ? [tracked] : kikis.slice(0, 3);
  const sig = show.map(t => t.id + (p.caught[t.variant.id] ? 1 : 0)).join('|') + (tracked ? '#' + Math.round(tracked.distance / 5) : '');
  if (sig !== hudSig) {
    hudSig = sig;
    $('near-mini').innerHTML = show.map(t => `<img src="${portrait('kiki:' + t.variant.id, 96)}" alt="" class="${p.caught[t.variant.id] ? '' : 'sil'}">`).join('');
    $('near-label').textContent = tracked ? `Tracking · ${fmtDist(tracked.distance)}` : kikis.length ? 'Nearby' : 'None nearby';
    $('btn-nearby').classList.toggle('tracking', !!tracked);
  }
  // starters wander off if you walk away: bring them back around you
  if (app.extraThings.length && app.loc.fix && app.extraThings.every(t => C.distance(app.loc.fix, t.where) > 60)) spawnStarters(app);
  // What's on: weather and events (refreshed once a second)
  if ((hud.slow = (hud.slow || 0) - 0.1) <= 0) {
    hud.slow = 1; const m = app.mods(); app.weatherNow = m.weather;
    const w = m.weather && R.WEATHER[m.weather], ev = m.events[0];
    const txt = (w ? w.icon + ' ' + w.boost.join(' · ') : '') + (ev ? (w ? ' | ' : '') + ev.name : '');
    $('on-chip').hidden = !txt; $('on-chip').textContent = txt;
  }
  // Portal Surge chip
  const now = Math.floor(Date.now() / 1000), circleNear = things.some(t => t.kind === 'circle');
  const surge = circleNear && (C.surgeActive(now) || debug.surge);
  $('surge-chip').hidden = !surge; if (surge) $('surge-chip').textContent = `Portal Surge! ${Math.max(1, Math.ceil(C.surgeLeft(now) / 60))} min`;
  // km walked (only good GPS, walking speeds)
  const f = app.loc.fix;
  if (f && (app.loc.simulated || app.loc.accuracy <= 30) && !app.loc.locked) {
    if (!walkFix) walkFix = f; const d = C.distance(walkFix, f);
    if (d > 10) { if (d < 150) { p.stats.km += d / 1000; walked(app, d / 1000); } walkFix = f; }
  }
  let status = null;
  if (app.loc.locked) status = C.MOVING_FAST;
  else if (app.loc.problem && !app.loc.fix) status = app.loc.problem;
  else if (!app.loc.simulated && app.loc.accuracy > 50) status = 'Weak GPS. Things may wander a bit.';
  else if (app.mapMode && !app.osm.data.covers(app.loc.fix)) status = app.osm.problem || app.osm.loading || 'Loading the map…';
  $('status').hidden = !status; if (status) $('status').textContent = status;
}
requestAnimationFrame(frame);
window.kiki = app; // handy for testing in the browser console
