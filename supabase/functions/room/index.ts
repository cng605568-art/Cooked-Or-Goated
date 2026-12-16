// COOKED OR GOATED? online rooms.
// One endpoint. Loads the room, applies the same rules the page uses, saves,
// and broadcasts the public view to everyone in the room. Who voted for whom
// stays in here and is wiped when the round is counted.
import * as core from './core.js';

// deno-lint-ignore no-explicit-any
type Any = any;
const { cleanCode, cleanName, MAX_PLAYERS, Ops, publicView, Rules } = core as Any;

const BASE = Deno.env.get('SUPABASE_URL')!;
const SECRET = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const AUTH = { apikey: SECRET, authorization: `Bearer ${SECRET}`, 'content-type': 'application/json' };
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

const reply = (body: Any, status = 200) =>
  new Response(JSON.stringify({ now: Date.now(), ...body }), { status, headers: { ...CORS, 'content-type': 'application/json' } });
const no = (err: string) => reply({ ok: false, err });

async function db(fn: string, args: Any = {}) {
  const res = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: AUTH, body: JSON.stringify(args) });
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
async function hash(text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(mac))).slice(0, 32);
}
// Generous limits: a whole school can share one address.
async function allowed(req: Request, what: string, max: number) {
  const ip = (req.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  return await db('throttle_hit', { p_who: `${what}:${await hash(ip)}`, p_max: max, p_secs: 60 });
}

function broadcast(topic: string, state: Any) {
  const send = fetch(`${BASE}/realtime/v1/api/broadcast`, {
    method: 'POST', headers: AUTH,
    body: JSON.stringify({ messages: [{ topic: `room:${topic}`, event: 'room', payload: publicView(state), private: true }] }),
  }).then(async (r) => { if (!r.ok) console.error('broadcast', r.status, await r.text()); })
    .catch((e) => console.error('broadcast', e));
  // answer the player now, finish sending in the background
  (globalThis as Any).EdgeRuntime?.waitUntil?.(send);
}

// Runs `change` on the newest copy and saves it. If someone else saved in
// between, reload and run it again. change => false means nothing to save.
async function withRoom(code: string, change: (state: Any, seats: Any, now: number) => Any) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const row = await db('room_load', { p_code: code });
    if (!row) return { err: 'missing' };
    const now = Date.now();
    const { state, seats } = row;
    Rules.lastSeen = (_r: Any, id: string) => seats[id]?.s ?? 0;
    const out = change(state, seats, now);
    if (out?.err) return out;
    if (out === false) return { row, state };
    if (!state.players.some((p: Any) => !p.bot)) {
      await db('room_delete', { p_code: code });
      return { row, state, closed: true };
    }
    state.rev = row.rev + 1;
    if (await db('room_save', { p_code: code, p_rev: row.rev, p_state: state, p_seats: seats })) {
      broadcast(row.topic, state);
      return { row, state };
    }
    await new Promise((ok) => setTimeout(ok, 15 + Math.random() * 60 * (attempt + 1)));
  }
  return { err: 'busy' };
}

// what one player gets back: the public view plus their own vote
const view = (state: Any, topic: string, id: string) =>
  ({ ok: true, topic: `room:${topic}`, room: publicView(state), mine: state.votes[id] ?? null });

async function handle(req: Request) {
  const raw = await req.text();
  if (raw.length > 2000) return no('bad');
  let q: Any;
  try { q = JSON.parse(raw); } catch { return no('bad'); }
  const { a, id, key, args } = q ?? {};
  const code = cleanCode(q?.code);

  if (a === 'hello') return reply({ ok: true, live: await db('room_count') });

  if (a === 'peek') {
    if (code.length !== 4) return no('bad');
    if (!(await allowed(req, 'peek', 90))) return no('slow');
    const row = await db('room_load', { p_code: code });
    return reply({ ok: true, found: !!row, players: row?.state.players.length ?? 0, locked: !!row?.state.locked });
  }

  if (typeof id !== 'string' || !/^[a-z0-9]{8,24}$/.test(id)) return no('bad');
  if (typeof key !== 'string' || !/^[a-z0-9]{20,64}$/.test(key) || code.length !== 4) return no('bad');
  const k = await hash(`${id}:${key}`);

  if (a === 'create') {
    if (!(await allowed(req, 'create', 40))) return no('slow');
    const state = Rules.blank(code);
    const seat = Rules.seat(state, { id, name: cleanName(q.name) || 'New Kid' });
    state.rev = 0;
    const row = await db('room_create', { p_code: code, p_state: state, p_seats: { [id]: { k, s: Date.now() } } });
    return row ? reply({ ...view(state, row.topic, id), name: seat.name }) : no('taken');
  }

  if (a === 'join') {
    if (!(await allowed(req, 'join', 60))) return no('slow');
    let name = '';
    const got: Any = await withRoom(code, (r, seats, now) => {
      const known = seats[id];
      if (known && known.k !== k) return { err: 'bad' };
      if (r.out.includes(id)) return { err: 'removed' };
      if (r.locked && !known) return { err: 'locked' };
      const fresh = !r.players.some((p: Any) => p.id === id);
      const seat = Rules.seat(r, { id, name: cleanName(q.name) || 'New Kid' });
      if (!seat) return { err: 'full' };
      if (!known && Object.keys(seats).length >= MAX_PLAYERS * 4) return { err: 'full' };
      name = seat.name;
      seats[id] = { k, s: now };
      if (fresh) Rules.say(r, null, `${name} joined`, 'sys');
      Rules.advance(r, now);
    });
    return got.err ? no(got.err) : reply({ ...view(got.state, got.row.topic, id), name });
  }

  // everything below needs a seat
  const member = (r: Any, seats: Any) => {
    if (!seats[id] || seats[id].k !== k) return 'bad';
    if (r.out.includes(id)) return 'removed';
    return r.players.some((p: Any) => p.id === id) ? '' : 'unseated';
  };

  if (a === 'sync') {
    let due = false;
    const row = await db('room_load', { p_code: code });
    if (!row) return no('missing');
    const err = member(row.state, row.seats);
    if (err) return no(err);
    const now = Date.now();
    row.seats[id].s = now;
    Rules.lastSeen = (_r: Any, who: string) => row.seats[who]?.s ?? 0;
    const back = row.state.players.find((p: Any) => p.id === id).away;
    due = !!back || Rules.isDue(row.state, now);
    if (!due) {
      await db('room_seen', { p_code: code, p_id: id, p_at: now });
      return reply(view(row.state, row.topic, id));
    }
    const got: Any = await withRoom(code, (r, seats, t) => {
      const e = member(r, seats);
      if (e) return { err: e };
      seats[id].s = t;
      const p = r.players.find((x: Any) => x.id === id);
      const was = p.away;
      p.away = 0;
      const moved = Rules.advance(r, t);
      return was || moved ? true : false;
    });
    return got.err ? no(got.err) : reply(view(got.state, got.row.topic, id));
  }

  if (a === 'do' && Object.hasOwn(Ops, q.op)) {
    const got: Any = await withRoom(code, (r, seats, now) => {
      const e = member(r, seats);
      if (e) return { err: e };
      seats[id].s = now;
      const moved = Rules.advance(r, now);
      const did = (Ops as Any)[q.op](r, now, id, args && typeof args === 'object' ? args : {});
      return did === false && !moved ? false : true;
    });
    if (got.err) return no(got.err);
    return reply(got.closed ? { ok: true, closed: true } : view(got.state, got.row.topic, id));
  }
  return no('bad');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return reply({ ok: false, err: 'bad' }, 405);
  try { return await handle(req); } catch (e) {
    console.error(e);
    return reply({ ok: false, err: 'down' }, 500);
  }
});
