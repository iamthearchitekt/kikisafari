// Live league battle server test, with stand-ins for Netlify Blobs, the push service and Supabase: node web/test/pvp.test.mjs
import assert from 'node:assert/strict';
import { handlePvp, WAIT, CALL_EVERY, INVITE_EVERY } from '../../server/pvp.mjs';
import { handlePush } from '../../server/push.mjs';
const store = () => { const m = new Map(); return { get: async k => m.has(k) ? JSON.parse(m.get(k)) : null, setJSON: async (k, v) => m.set(k, JSON.stringify(v)), delete: async k => m.delete(k), list: async ({ prefix }) => ({ blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }), m }; };
const sent = []; const webpush = { generateVAPIDKeys: () => ({ publicKey: 'PUB', privateKey: 'PRIV' }), sendNotification: async (sub, payload, o) => { sent.push([sub.endpoint, JSON.parse(payload), o.TTL]); } };
const fetchFn = async (url, init) => { const who = init.headers.Authorization.slice(7); if (url.endsWith('kiki_whoami')) return new Response(JSON.stringify(who)); return new Response('null', { status: 404 }); };
let clock = 1_000_000, ids = 0;
const P = store(), SUBS = store(), opts = { store: P, subs: SUBS, webpush, site: 'https://x', fetchFn, now: () => clock, newId: () => 'match' + (++ids) };
const call = async (path, body, who) => { const r = await handlePvp(new Request('https://x/api/pvp/' + path, { method: 'POST', headers: { authorization: 'Bearer ' + who }, body: JSON.stringify(body) }), opts); return [r.status, await r.json()]; };
const team = [{ sp: 'sprout', lvl: 10, iv: [10, 10, 10] }];
// three players have notifications on; cat turned live battle invites off
const sub = (who, extra = {}) => handlePush(new Request('https://x/api/push/subscribe', { method: 'POST', headers: { authorization: 'Bearer ' + who }, body: JSON.stringify({ subscription: { endpoint: 'https://push/' + who }, ...extra }) }), { store: SUBS, webpush, site: 'https://x', fetchFn });
await sub('ana'); await sub('ben'); await sub('cat', { league: false }); await sub('dee');

let [st, r] = await call('seek', { league: 'nope', team }, 'ana'); assert.equal(st, 400);
[st, r] = await call('seek', { league: 'sprout', team: [] }, 'ana'); assert.equal(st, 400);
// ana calls for a battle: nobody's waiting, so she waits and the others are invited (not ana herself, not cat)
[st, r] = await call('seek', { league: 'sprout', name: 'Ana<script>', team }, 'ana');
assert.equal(st, 200); assert.equal(r.match.status, 'waiting'); assert.equal(r.invited, 2);
assert.deepEqual(sent.map(s => s[0]).sort(), ['https://push/ben', 'https://push/dee']);
assert.equal(sent[0][1].url, './?pvp=match1&league=sprout'); assert.ok(sent[0][1].title.includes('Anascript')); assert.equal(sent[0][2], WAIT / 1000);
// she can't spam: calling again soon invites nobody
[st, r] = await call('seek', { league: 'bloom', name: 'Ana', team }, 'ana'); assert.equal(r.invited, 0);
// ben taps the invite and joins
[st, r] = await call('join', { id: 'match1', name: 'Ben', team }, 'ben');
assert.equal(st, 200); assert.equal(r.match.status, 'live'); assert.equal(r.match.side, 1); assert.equal(r.match.opp.name, 'Anascript'); assert.ok(!JSON.stringify(r).includes('"ana"')); // (no account ids)
// dee is too late
[st, r] = await call('join', { id: 'match1', name: 'Dee', team }, 'dee'); assert.equal(st, 409);
// ana sees ben arrive
[st, r] = await call('tick', { id: 'match1' }, 'ana'); assert.equal(r.match.status, 'live'); assert.equal(r.match.opp.name, 'Ben');
// before the start, moves don't count; then ana attacks: too-fast quicks and a charged without energy are dropped
[st, r] = await call('tick', { id: 'match1', acts: [{ k: 'quick', t: -100 }] }, 'ana'); assert.equal(r.mine, 0);
clock += 4000;
[st, r] = await call('tick', { id: 'match1', acts: [{ k: 'quick', t: 100 }, { k: 'quick', t: 200 }, { k: 'quick', t: 600 }, { k: 'charged', t: 700 }, { k: 'hack', t: 800 }], hp: [90], cur: 0 }, 'ana');
assert.equal(r.mine, 2);
// ben gets them, reports the HP he has left after them, and sends his own
[st, r] = await call('tick', { id: 'match1', since: 0, acts: [{ k: 'quick', t: 900 }], hp: [70], cur: 0, seen: 2 }, 'ben');
assert.deepEqual(r.opp.acts.map(a => a[0]), ['quick', 'quick']); assert.equal(r.opp.n, 2); assert.deepEqual(r.opp.hp, [90]);
[st, r] = await call('tick', { id: 'match1', since: 0 }, 'ana'); assert.deepEqual(r.opp.hp, [70]); assert.equal(r.opp.seen, 2); assert.equal(r.opp.acts.length, 1);
// enough quicks build energy for a charged one
for (let i = 0; i < 6; i++) { clock += 500; await call('tick', { id: 'match1', acts: [{ k: 'quick', t: 1000 + i * 500 }] }, 'ana'); }
clock += 500; [st, r] = await call('tick', { id: 'match1', acts: [{ k: 'charged', t: 4000 }] }, 'ana'); assert.equal(r.mine, 9);
// (and a move can't claim a time that hasn't happened yet)
clock += 500; [st, r] = await call('tick', { id: 'match1', acts: [{ k: 'quick', t: 99999 }] }, 'ana'); assert.equal(r.mine, 10); assert.equal((await P.get('act/match1/a')).acts.at(-1)[1], 4500);
// strangers can't read or write it
[st, r] = await call('tick', { id: 'match1' }, 'dee'); assert.equal(st, 403);
// waiting for too long: nobody can join; cancelling a wait
[st, r] = await call('seek', { league: 'open', name: 'Dee', team }, 'dee'); const waitId = r.match.id;
clock += WAIT + 1;
[st, r] = await call('join', { id: waitId, name: 'Ben', team }, 'ben'); assert.equal(st, 409);
[st, r] = await call('cancel', { id: waitId }, 'dee'); assert.equal(st, 200);
// two people calling in the same league get matched together
[st, r] = await call('seek', { league: 'open', name: 'Ben', team }, 'ben'); assert.equal(r.match.status, 'waiting');
[st, r] = await call('seek', { league: 'open', name: 'Cat', team }, 'cat'); assert.equal(r.match.status, 'live'); assert.equal(r.match.opp.name, 'Ben');
// invites: each player at most every 20 minutes; cat said no
clock += INVITE_EVERY + CALL_EVERY; sent.length = 0;
[st, r] = await call('seek', { league: 'bloom', name: 'Dee', team }, 'dee'); assert.equal(r.invited, 2); assert.deepEqual(sent.map(s => s[0]).sort(), ['https://push/ana', 'https://push/ben']);
await call('cancel', { id: r.match.id }, 'dee');
clock += CALL_EVERY + 1; sent.length = 0;
[st, r] = await call('seek', { league: 'bloom', name: 'Ana', team }, 'ana'); assert.equal(r.invited, 1); assert.deepEqual(sent.map(s => s[0]), ['https://push/dee']); // (ben was invited 5 minutes ago)
// turning invites off (Settings) and on again
const prefs = (who, b) => handlePush(new Request('https://x/api/push/prefs', { method: 'POST', headers: { authorization: 'Bearer ' + who }, body: JSON.stringify(b) }), { store: SUBS, webpush, site: 'https://x', fetchFn }).then(r => r.json());
assert.deepEqual(await prefs('ben', { league: false }), { ok: true, league: false, surge: true }); assert.equal((await SUBS.get('sub/ben')).league, false);
console.log('pvp server: all checks passed');
