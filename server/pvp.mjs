// Live league battles (owner: "send notifications for league battles so players can play PvP"). League battles were
// against other explorers' saved teams, played by the game; these are two real players at once. Run as a Netlify
// Function next to the push server, keeping its state in Netlify Blobs, so it needs no database change:
//   seek   {league, name, team}  join a waiting explorer in that league, or wait for one; waiting sends invites
//   join   {id, name, team}      join a battle from an invite (the notification opens ./?pvp=<id>)
//   tick   {id, acts, hp, cur, seen, since, done}   your moves and your team's HP in; the other player's back
//   cancel {id}                  stop waiting
// Who is asking comes from the game's Supabase sign-in (kiki_whoami), as for push. Each player writes only their own
// record of a battle (no two writes to one record). Each side is the judge of its own Kikis' HP (it applies the hits
// it takes, with its own dodges) and the other side shows that. The server timestamps moves and holds them to the
// game's pace (a quick move at most every 0.4 s; a charged one only with the energy for it), so a tampered phone
// can't machine-gun. Invites: someone waiting calls at most every 5 minutes; each player is invited at most every
// 20 minutes, and an invite lasts 2 minutes; Settings can turn them off.
import { asPlayer, send } from './push.mjs';
import { QUICK, CHARGED } from '../web/js/rules.js';
import { randomUUID } from 'node:crypto';

export const LEAGUE_NAMES = { sprout: 'Sprout League', bloom: 'Bloom League', open: 'Open League' };
export const WAIT = 120e3, CALL_EVERY = 5 * 60e3, INVITE_EVERY = 20 * 60e3, MAX_INVITES = 40, GONE = 20e3;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const clean = s => String(s || 'Explorer').replace(/[<>&"'`]/g, '').trim().slice(0, 20) || 'Explorer';
const teamOk = t => Array.isArray(t) && t.length >= 1 && t.length <= 3 && t.every(k => k && typeof k.sp === 'string' && Number.isFinite(+k.lvl)) && JSON.stringify(t).length < 6000;
const side = (m, me) => (m.a && m.a.id === me ? 'a' : m.b && m.b.id === me ? 'b' : null);
/** A battle as one player sees it (no account ids). */
const view = (m, me, t) => { const s = side(m, me), o = s === 'a' ? m.b : m.a;
  return { id: m.id, league: m.league, status: m.status, startsIn: m.startAt ? m.startAt - t : null, side: s === 'a' ? 0 : 1, me: { name: m[s].name, team: m[s].team }, opp: o ? { name: o.name, team: o.team } : null }; };

async function invite(subs, webpush, site, me, name, league, id, now) {
  const last = await subs.get('pvpcall/' + me, { type: 'json' }); if (last && now - last.at < CALL_EVERY) return 0;
  await subs.setJSON('pvpcall/' + me, { at: now });
  const { blobs } = await subs.list({ prefix: 'sub/' }), who = [];
  for (const b of blobs) {
    const pid = b.key.slice(4); if (pid === me) continue;
    const sub = await subs.get(b.key, { type: 'json' }); if (!sub || sub.league === false) continue;
    const seen = await subs.get('pvpinv/' + pid, { type: 'json' }); if (seen && now - seen.at < INVITE_EVERY) continue;
    who.push([pid, sub]);
  }
  who.sort((x, y) => (y[1].at || 0) - (x[1].at || 0)); let n = 0;
  for (const [pid, sub] of who.slice(0, MAX_INVITES)) {
    const ok = await send(subs, webpush, site, pid, sub, { title: `⚔️ ${name} wants a live battle!`, body: `${LEAGUE_NAMES[league]}: tap to join them now.`, url: `./?pvp=${id}&league=${league}`, ttl: WAIT / 1000 });
    if (ok) { n++; await subs.setJSON('pvpinv/' + pid, { at: now }); }
  }
  return n;
}
async function join(store, m, me, name, team, now) {
  m.b = { id: me, name, team }; m.status = 'live'; m.startAt = now + 3500; await store.setJSON('match/' + m.id, m);
  const open = await store.get('open/' + m.league, { type: 'json' }); if (open && open.id === m.id) await store.delete('open/' + m.league);
  return m;
}

export async function handlePvp(req, { store, subs, webpush, site, fetchFn = fetch, now = () => Date.now(), newId = () => randomUUID().replace(/-/g, '').slice(0, 12) }) {
  const path = new URL(req.url).pathname.replace(/^.*\/api\/pvp\/?/, '');
  try {
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    const body = await req.json().catch(() => ({})), me = await asPlayer(fetchFn, req.headers.get('authorization'), 'kiki_whoami', {}), t = now();
    if (path === 'seek') {
      if (!LEAGUE_NAMES[body.league]) return json({ error: 'unknown league' }, 400);
      if (!teamOk(body.team)) return json({ error: 'pick a team first' }, 400);
      const name = clean(body.name), open = await store.get('open/' + body.league, { type: 'json' });
      if (open && open.by !== me && t - open.at < WAIT) { // someone's waiting: battle them
        const m = await store.get('match/' + open.id, { type: 'json' });
        if (m && m.status === 'waiting') return json({ match: view(await join(store, m, me, name, body.team, t), me, t) });
      }
      const m = { id: newId(), league: body.league, status: 'waiting', at: t, a: { id: me, name, team: body.team } };
      await store.setJSON('match/' + m.id, m); await store.setJSON('open/' + m.league, { id: m.id, at: t, by: me });
      const invited = await invite(subs, webpush, site, me, name, m.league, m.id, t).catch(() => 0);
      return json({ match: view(m, me, t), invited });
    }
    const m = body.id && /^[a-z0-9]{6,32}$/.test(body.id) ? await store.get('match/' + body.id, { type: 'json' }) : null;
    if (!m) return json({ error: "That battle isn't there any more." }, 404);
    if (path === 'join') {
      if (side(m, me)) return json({ match: view(m, me, t) }); // (already in it)
      if (m.status !== 'waiting' || t - m.at > WAIT) return json({ error: m.status === 'live' ? 'Someone else got to that battle first.' : 'That battle has ended.' }, 409);
      if (!LEAGUE_NAMES[m.league] || !teamOk(body.team)) return json({ error: 'pick a team first' }, 400);
      return json({ match: view(await join(store, m, me, clean(body.name), body.team, t), me, t) });
    }
    const s = side(m, me); if (!s) return json({ error: "You're not in that battle." }, 403);
    if (path === 'cancel') {
      if (m.status === 'waiting' && s === 'a') { m.status = 'cancelled'; await store.setJSON('match/' + m.id, m); const open = await store.get('open/' + m.league, { type: 'json' }); if (open && open.id === m.id) await store.delete('open/' + m.league); }
      return json({ ok: true });
    }
    if (path === 'tick') {
      if (m.status === 'waiting') return json({ match: view(m, me, t) });
      const key = `act/${m.id}/${s}`, own = (await store.get(key, { type: 'json' })) || { acts: [], energy: 0, lastQuick: -1e9, lastT: 0 };
      if (m.status === 'live') {
        const clock = t - m.startAt;
        for (const a of clock >= 0 && Array.isArray(body.acts) ? body.acts.slice(0, 12) : []) { // (nothing counts before the countdown ends)
          const k = a && a.k, at = Math.max(own.lastT, Math.min(clock, Number.isFinite(+a.t) ? +a.t : clock));
          if (at < 0) continue;
          if (k === 'quick') { if (at - own.lastQuick < 400) continue; own.lastQuick = at; own.energy = Math.min(100, own.energy + QUICK.energy); }
          else if (k === 'charged') { if (own.energy < CHARGED.cost) continue; own.energy -= CHARGED.cost; }
          else continue;
          own.acts.push([k, Math.round(at)]); own.lastT = at;
        }
        if (Array.isArray(body.hp) && body.hp.length <= 3) own.hp = body.hp.map(h => Math.max(0, Math.round(+h) || 0));
        if (Number.isInteger(body.cur)) own.cur = body.cur; if (Number.isInteger(body.seen)) own.seen = body.seen;
        if (body.done) own.done = String(body.done).slice(0, 10);
        own.at = t; await store.setJSON(key, own);
      }
      const opp = (await store.get(`act/${m.id}/${s === 'a' ? 'b' : 'a'}`, { type: 'json' })) || { acts: [] }, since = Math.max(0, +body.since || 0);
      return json({ match: view(m, me, t), mine: own.acts.length, opp: { acts: opp.acts.slice(since), n: opp.acts.length, hp: opp.hp || null, cur: opp.cur || 0, seen: opp.seen || 0, done: opp.done || null, quiet: opp.at ? t - opp.at : t - (m.startAt || t) } });
    }
    return json({ error: 'not found' }, 404);
  } catch (e) { return json({ error: e.message }, 400); }
}
