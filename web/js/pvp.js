// Live league battles, the phone's side (owner: "send notifications for league battles so players can play PvP"; the
// server is server/pvp.mjs). From a league: "Live battle" finds an explorer waiting there, or waits up to 2 minutes
// while the others get a notification ("⚔️ Tess wants a live battle! Sprout League: tap to join them now"); the
// notification opens the game straight into that battle (./?pvp=<id>&league=<league>, main.js).
// In the battle both players tap and swipe as usual. Your moves go to the server; theirs come back about three times a
// second and play here as the foe's moves (their charged one shows its "!" so you can dodge it). Each phone is the judge
// of its own Kikis' HP, with its own dodges, and shows the other's as they report it. Someone who goes quiet for 20
// seconds has left: the other player wins.
import * as R from './rules.js';
import { snapshot } from './online.js';
import { $, toast, hx, sfx, panel, settings } from './services.js';
import { LEAGUES } from './social.js';

const GONE = 20e3, WAIT = 120e3;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const leagueName = id => (LEAGUES.find(l => l[0] === id) || [, 'League'])[1];
async function api(app, path, body) {
  const r = await fetch('/api/pvp/' + path, { method: 'POST', headers: { Authorization: 'Bearer ' + await app.online.token(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "The battle server didn't answer."); return j;
}
const teamOf = (app, league) => ((app.progress.leagues || {})[league] || []).map(uid => app.progress.kikis.find(k => k.uid === uid)).filter(Boolean);

/** "Live battle" in a league: battle whoever's waiting, or wait for someone (and invite the others). */
export async function seekLive(app, league) {
  const team = teamOf(app, league); if (!team.length) return toast('Pick a team for this league first.');
  let r; try { r = await api(app, 'seek', { league, name: app.progress.explorer.name, team: team.map(snapshot) }); } catch (e) { return toast(e.message, 3200); }
  return r.match.status === 'live' ? fight(app, r.match, team) : waitFor(app, r.match, team, r.invited);
}
/** From an invite: join that battle (picking a team for the league first if there isn't one). */
export async function joinLive(app, id, league) {
  const { needOnline } = await import('./social.js'); if (!await needOnline(app)) return;
  if (R.levelOf(app.progress.xp) < R.BATTLE_LEVEL) return toast(`Live battles open at explorer level ${R.BATTLE_LEVEL}.`);
  let team = teamOf(app, league);
  if (!team.length && LEAGUES.some(l => l[0] === league)) {
    const [, name, cap] = LEAGUES.find(l => l[0] === league), { chooseTeam } = await import('./battle.js');
    toast(`Pick your ${name} team (quick, the battle's waiting!)`, 2600);
    const picked = await chooseTeam(app, 3, name, k => R.power(k) <= cap, true); if (!picked) return;
    try { await app.online.leagueTeam(league, picked.map(snapshot)); } catch (e) {}
    app.progress.leagues = app.progress.leagues || {}; app.progress.leagues[league] = picked.map(k => k.uid); app.save(); team = picked;
  }
  if (!team.length) return toast('Pick a league team first (Friends ▸ Leagues).');
  let r; try { r = await api(app, 'join', { id, name: app.progress.explorer.name, team: team.map(snapshot) }); } catch (e) { hx.warning(); return toast(e.message, 3200); }
  return fight(app, r.match, team);
}

// waiting for someone to take you on
function waitFor(app, match, team, invited) {
  return new Promise(res => {
    const pn = panel(`<h2>Live battle</h2><div class="pvp-wait"><div class="spin"></div></div>
      <p style="font-size:18px">Looking for an explorer in the <b>${leagueName(match.league)}</b>…</p>
      <p class="d">${invited ? `We've let ${invited} explorer${invited > 1 ? 's' : ''} know you're ready to battle.` : 'Explorers in this league will see you when they look for a live battle.'}</p>
      <div class="stack"><button class="pill small cream" data-x>Stop waiting</button></div>`);
    let on = true; const t0 = Date.now();
    const stop = async msg => { if (!on) return; on = false; clearInterval(tick); pn.close(); try { await api(app, 'cancel', { id: match.id }); } catch (e) {} if (msg) toast(msg, 3600); res(null); };
    pn.root.querySelector('[data-x]').onclick = () => { sfx('button', 0.3); stop(); };
    const tick = setInterval(async () => {
      if (!on) return;
      if (Date.now() - t0 > WAIT) return stop('Nobody joined this time. Try again later, or battle saved teams.');
      try { const r = await api(app, 'tick', { id: match.id }); if (on && r.match.status === 'live') { on = false; clearInterval(tick); pn.close(); sfx('portal', 0.4); hx.success(); res(fight(app, r.match, team)); } } catch (e) {}
    }, 1500);
  });
}

// the battle itself
async function fight(app, match, team) {
  const opp = match.opp, start = Date.now() + Math.max(0, match.startsIn || 0);
  // the countdown, so both phones start together
  const cd = document.createElement('div'); cd.className = 'pvp-count'; $('overlay').appendChild(cd);
  await new Promise(res => { const f = () => { const s = Math.ceil((start - Date.now()) / 1000); cd.innerHTML = s > 0 ? `<small>vs ${esc(opp.name)}</small><b>${s}</b>` : '<b>Go!</b>'; if (s > 0) setTimeout(f, 100); else setTimeout(res, 350); }; f(); });
  cd.remove();
  const live = link(app, match, start), { runBattle } = await import('./battle.js');
  const { result } = await runBattle(app, { mine: team.map(k => R.fighter(k, { full: true })), theirs: opp.team.map((k, i) => R.fighter({ uid: -1 - i, ...k }, { full: true })),
    title: `Live · ${leagueName(match.league)} · vs ${opp.name}`, time: 180, aiQuick: 1e9, aiCharged: 1e9, live });
  const p = app.progress;
  if (result === 'win') { p.stats.wins = (p.stats.wins || 0) + 1; p.liveWins = (p.liveWins || 0) + 1; const ups = R.giveXp(p, 400); toast(`You beat ${opp.name}! +${R.giveCoins(p, R.COINS.win)} coins`, 3000); app.save(); app.did({ type: 'battle' }); (await import('./ui.js')).levelUps(app, ups); }
  return result;
}
function link(app, match, start) {
  const queue = [], incoming = []; let since = 0, seen = 0, mine = 0, report = null, heard = Date.now(), ended = null, theirs = null, busy = false, alive = true, b = null;
  const tick = async () => {
    if (busy) return; busy = true;
    try {
      const body = { id: match.id, acts: queue.splice(0), since, seen, done: ended };
      if (b) { body.hp = b.sides[0].map(f => f.hp); body.cur = b.cur[0]; }
      const r = await api(app, 'tick', body), o = r.opp;
      mine = r.mine; incoming.push(...o.acts); since = o.n; if (o.hp) report = o; heard = Date.now() - (o.quiet || 0); theirs = o.done;
    } catch (e) {}
    busy = false;
  };
  const timer = setInterval(() => { if (alive) tick(); }, 350);
  return {
    act(kind) { queue.push({ k: kind, t: Date.now() - start }); },
    /** Their moves and their HP, as battle events (battle.js runs this every frame). */
    pull(battle) {
      b = battle; const ev = [];
      while (incoming.length && !b.done) { ev.push(...b.remote(incoming.shift()[0])); seen++; }
      // their HP as they have it (they judge their own: dodges and all), once they've taken all your moves
      if (report && report.seen >= mine && !b.done) {
        if (report.cur > b.cur[1]) ev.push(...b.setHp(1, 0)); // (they're already on to their next Kiki)
        else if (report.cur === b.cur[1] && report.hp[report.cur] != null && report.hp[report.cur] !== b.them.hp) ev.push(...b.setHp(1, report.hp[report.cur]));
        report = null;
      }
      // (they ran, or their last Kiki fainted as they judge it: you've won)
      if (!b.done && (theirs === 'run' || theirs === 'lose')) { b.done = 'win'; if (theirs === 'run') toast(`${match.opp.name} left the battle.`, 2600); ev.push({ type: 'end', win: true }); }
      if (!b.done && Date.now() - heard > GONE) { b.done = 'win'; toast(`${match.opp.name} left the battle.`, 2600); ev.push({ type: 'end', win: true }); }
      return ev;
    },
    end(result) { ended = result; tick().finally(() => { alive = false; clearInterval(timer); }); },
  };
}
