/* 리더보드 서버. Cloudflare Workers 와 D1 에서 돈다. 이 컴퓨터에서는 local.mjs 가 같은 코드를 돌린다.
   사람은 열쇠로 알아본다. 게임이 만든 긴 난수이고, 서버는 그것을 간 값만 적어 둔다. 비밀번호도 메일도 받지 않는다 */
import { VER, HZ, nick, fold, proper, unpack, unseal } from '../src/parcel.js'; import { judge } from '../src/referee.js'; import { WORLDS } from '../src/worlds.js';
/* 순위에 보이는 사람 수, 하루에 올릴 수 있는 횟수, 한 통의 크기, 한 곳에서 한 시간에 만들 수 있는 이름, 받아 주는 녹화의 길이(장) */
export const TOP = 50, DAILY = 100, BIG = 1.5e6, NAMES = 10, FRAMES = 600 * HZ + 1;
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS', 'access-control-max-age': '86400', 'x-content-type-options': 'nosniff' };
class No extends Error { constructor(status, why) { super(why); this.status = status; } }
const json = (o, status = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status, headers: { ...HEAD, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }), hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', typeof b === 'string' ? new TextEncoder().encode(b) : b))].map(v => v.toString(16).padStart(2, '0')).join('');
/* 열쇠를 간 값. 열쇠가 없으면 null */ const who = async q => { const k = /^Bearer ([0-9a-f]{64})$/.exec(q.headers.get('authorization') || '')?.[1]; return k ? hex(k) : null; };
const must = id => { if (!id) throw new No(401, 'key'); return id; };
/* 끝을 정해 두고 읽는다 */ async function body(q, most) { if (+q.headers.get('content-length') > most) throw new No(413, 'big'); const r = q.body?.getReader(), o = []; let n = 0; while (r) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > most) { r.cancel().catch(() => {}); throw new No(413, 'big'); } o.push(value); } const b = new Uint8Array(n); n = 0; for (const c of o) { b.set(c, n); n += c.length; } return b; }
/* 이름을 마구 만드는 것을 늦춘다. 켜져 있는 동안만 기억하므로 완전하지는 않다. 주소는 어디에도 적지 않는다 */
const born = new Map(); function slow(ip, now) { const h = Math.floor(now / 36e5); if (born.size > 5000 || born.get('h') !== h) { born.clear(); born.set('h', h); } const n = (born.get(ip) || 0) + 1; born.set(ip, n); if (n > NAMES) throw new No(429, 'slow'); }
const clash = e => /UNIQUE/i.test(String(e?.message) + String(e?.cause?.message ?? ''));

async function me(q, db, id) { must(id); if (q.method === 'GET') { const p = await db.prepare('SELECT name FROM players WHERE id = ?').bind(id).first(); return json({ name: p?.name ?? null }); }
  let name = null; try { name = nick(JSON.parse(new TextDecoder().decode(await body(q, 1000))).name); } catch (e) { if (e instanceof No) throw e; } if (!name || !fold(name)) throw new No(400, 'name'); const now = Date.now(), has = await db.prepare('SELECT 1 AS yes FROM players WHERE id = ?').bind(id).first(); if (!has) slow(q.headers.get('cf-connecting-ip') || '', now);
  try { await db.prepare('INSERT INTO players (id, name, fold, born) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET name = ?2, fold = ?3').bind(id, name, fold(name), now).run(); } catch (e) { if (clash(e)) throw new No(409, 'taken'); throw e; } return json({ name }); }

/* 한 맵의 순위. 땅과 공중, 시간과 점수의 앞줄을 한꺼번에 준다. 한 사람이 둘까지 두므로 앞에서 TOP 의 두 배를 읽으면 TOP 사람이 다 들어온다 */
async function board(db, id, map, ver) {
  if (!WORLDS.some(w => w.id === map)) throw new No(404, 'map'); const cols = 'SELECT f.id, f.born, f.meta, f.player, p.name FROM flights f JOIN players p ON p.id = f.player WHERE', top = (high, k) => db.prepare(`${cols} f.map = ? AND f.high = ? AND f.ver = ? ORDER BY f.${k} DESC LIMIT ?`).bind(map, high, ver, TOP * 2), ask = [0, 1].flatMap(h => [top(h, 't'), top(h, 'sum')]); if (id) ask.push(db.prepare(`${cols} f.player = ? AND f.map = ? AND f.ver = ?`).bind(id, map, ver));
  const seen = new Set(), rows = []; for (const { results } of await db.batch(ask)) for (const r of results) if (!seen.has(r.id)) { seen.add(r.id); /* meta 는 이미 글이다. 풀었다 다시 적지 않는다 */ rows.push(`{"id":${JSON.stringify(r.id)},"name":${JSON.stringify(r.name)},"when":${r.born},"mine":${r.player === id},"f":${r.meta}}`); } return json(`{"rows":[${rows.join()}]}`);
}

async function send(q, db, id) {
  must(id); const now = Date.now(), today = Math.floor(now / 864e5), p = await db.prepare('SELECT name, day, used FROM players WHERE id = ?').bind(id).first(); if (!p) throw new No(403, 'name'); if (p.day === today && p.used >= DAILY) throw new No(429, 'daily');
  const mail = await body(q, BIG); /* 틀린 것을 보내도 한 번으로 친다. 검사하는 데 품이 든다 */ await db.prepare('UPDATE players SET used = CASE WHEN day = ?1 THEN used + 1 ELSE 1 END, day = ?1 WHERE id = ?2').bind(today, id).run();
  let f, tape, t; try { const o = unseal(mail); if (o.f?.ver !== VER) throw new No(409, 'old'); f = proper(o.f); tape = o.tape; t = await unpack(tape, FRAMES); } catch (e) { throw e instanceof No ? e : new No(400, 'broken'); } if (!f) throw new No(400, 'broken');
  const got = judge(f, t); if (got.why) throw new No(422, 'odd:' + got.why); Object.assign(f, got); const high = f.high ? 1 : 0, hash = await hex(new Uint8Array(t.P.buffer)), fid = crypto.randomUUID();
  const { results: old } = await db.prepare('SELECT id, t, sum, hash FROM flights WHERE player = ? AND map = ? AND high = ? AND ver = ?').bind(id, f.map, high, VER).all(), same = old.find(o => o.hash === hash); if (same) return json({ id: same.id, ...await rank(db, f.map, high, same.t, same.sum) });
  /* 가장 오래 난 것과 점수가 가장 높은 것만 남는다 */ const all = [...old, { id: fid, t: f.t, sum: f.sum }], best = k => all.reduce((a, b) => b[k] > a[k] ? b : a).id, keep = new Set([best('t'), best('sum')]); if (!keep.has(fid)) throw new No(409, 'lower');
  const gone = old.filter(o => !keep.has(o.id)).flatMap(o => [db.prepare('DELETE FROM flights WHERE id = ?').bind(o.id), db.prepare('DELETE FROM tapes WHERE id = ?').bind(o.id)]);
  try { await db.batch([db.prepare('INSERT INTO flights (id, player, map, high, ver, t, sum, born, hash, meta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(fid, id, f.map, high, VER, f.t, f.sum, now, hash, JSON.stringify(f)), db.prepare('INSERT INTO tapes (id, data) VALUES (?, ?)').bind(fid, tape.buffer), ...gone]); } catch (e) { if (clash(e)) throw new No(409, 'copy'); throw e; }
  return json({ id: fid, ...await rank(db, f.map, high, f.t, f.sum) });
}
/* 나보다 나은 사람의 수 + 1 */
async function rank(db, map, high, t, sum) { const ask = (k, v) => db.prepare(`SELECT COUNT(DISTINCT player) AS n FROM flights WHERE map = ? AND high = ? AND ver = ? AND ${k} > ?`).bind(map, high, VER, v), [a, b] = await db.batch([ask('t', t), ask('sum', sum)]); return { rank: { t: a.results[0].n + 1, sum: b.results[0].n + 1 } }; }

async function tape(db, fid) { const r = await db.prepare('SELECT data FROM tapes WHERE id = ?').bind(fid).first(); if (!r) throw new No(404, 'gone'); return new Response(new Uint8Array(r.data), { headers: { ...HEAD, 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=86400' } }); }
async function drop(db, id, fid) { must(id); const r = await db.prepare('SELECT 1 AS yes FROM flights WHERE id = ? AND player = ?').bind(fid, id).first(); if (!r) throw new No(404, 'gone'); await db.batch([db.prepare('DELETE FROM flights WHERE id = ?').bind(fid), db.prepare('DELETE FROM tapes WHERE id = ?').bind(fid)]); return json({}); }

export default {
  async fetch(q, env) {
    try {
      if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEAD }); const u = new URL(q.url), [, v, what, arg, more] = u.pathname.split('/'), m = q.method, db = env.DB; if (v !== 'v1' || more !== undefined) throw new No(404, 'path'); const id = await who(q);
      if (what === 'me' && arg === undefined && (m === 'GET' || m === 'PUT')) return await me(q, db, id);
      if (what === 'board' && arg && m === 'GET') return await board(db, id, arg, Number(u.searchParams.get('ver')) | 0);
      if (what === 'flights' && arg === undefined && m === 'POST') return await send(q, db, id);
      if (what === 'flights' && arg && m === 'DELETE') return await drop(db, id, arg);
      if (what === 'tapes' && arg && m === 'GET') return await tape(db, arg);
      throw new No(404, 'path');
    } catch (e) { if (e instanceof No) return json({ error: e.message }, e.status); console.error(e); return json({ error: 'server' }, 500); }
  },
};
