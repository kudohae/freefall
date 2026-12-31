/* D1 을 흉내 낸다. 같은 SQLite 이고 쓰는 법만 맞춘다. 시험과 local.mjs 가 쓴다 */
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs';
export function d1(file = ':memory:') {
  const db = new DatabaseSync(file); db.exec(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')); const give = r => r && Object.fromEntries(Object.entries(r).map(([k, v]) => /* D1 은 덩어리를 숫자의 줄로 돌려준다 */ [k, v instanceof Uint8Array ? [...v] : v])), take = v => v instanceof ArrayBuffer ? new Uint8Array(v) : v;
  const st = (sql, args = []) => { const run = () => { const s = db.prepare(sql), rows = s.all(...args); return { success: true, results: rows.map(give) }; }; return { bind: (...a) => { if (a.some(v => v === undefined)) throw new Error('D1_TYPE_ERROR'); return st(sql, a.map(take)); }, run, sync: run, all: async () => run(), first: async () => run().results[0] ?? null }; };
  return { raw: db, prepare: sql => { const s = st(sql), wrap = s => ({ ...s, bind: (...a) => wrap(s.bind(...a)), run: async () => s.sync() }); return wrap(s); }, /* 하나라도 틀리면 모두 되돌린다 */ batch: async list => { db.exec('BEGIN'); try { const o = list.map(s => s.sync()); db.exec('COMMIT'); return o; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
