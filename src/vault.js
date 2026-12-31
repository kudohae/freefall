/* 비행을 두는 곳. 요약은 켤 때 모두 읽어 두고, 큰 녹화는 볼 때만 꺼낸다. 브라우저가 저장을 막으면 켜 둔 동안만 간직한다 */
const { max } = Math;
/* 브라우저의 큰 저장소 */
export const disk = (name = 'freefall') => new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { for (const s of ['flights', 'tapes']) r.result.createObjectStore(s); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('막힘')); r.onsuccess = () => { const db = r.result, run = (s, mode, f) => new Promise((ok, no) => { const t = db.transaction(s, mode), q = f((n) => t.objectStore(n)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); db.onversionchange = () => db.close(); ok({ all: () => run(['flights'], 'readonly', s => s('flights').getAll()), tape: id => run(['tapes'], 'readonly', s => s('tapes').get(id)), put: (f, t) => run(['flights', 'tapes'], 'readwrite', s => { if (t) s('tapes').put(t, f.id); return s('flights').put(f, f.id); }), drop: id => run(['flights', 'tapes'], 'readwrite', s => { s('tapes').delete(id); return s('flights').delete(id); }) }); }; });
export const memory = () => { const F = new Map(), T = new Map(); return { all: async () => [...F.values()], tape: async id => T.get(id), put: async (f, t) => { F.set(f.id, f); if (t) T.set(f.id, t); }, drop: async id => { F.delete(id); T.delete(id); } }; };
/* 완주하지 못한 녹화는 맵마다 이만큼만 남긴다 */ export const SCRAPS = 20;
export class Vault {
  /* open(): 저장소를 연다. fail(): 저장하지 못한다 */ constructor(open = disk, fail = () => {}) { this.list = []; this.fail = fail; this.hot = new Map(); this.safe = true; this.ready = (async () => { try { this.db = await open(); const old = (await this.db.all()).filter(f => f?.id && f.map && Number.isFinite(f.when) && Number.isFinite(f.t)); this.list.unshift(...old.filter(f => !this.list.some(g => g.id === f.id))); } catch (e) { this.db = memory(); this.safe = false; } })(); }
  /* 그 맵의 비행, 새것부터 */ of(map) { return this.list.filter(f => f.map === map).sort((a, b) => b.when - a.when); }
  taped(map) { return this.of(map).filter(f => f.taped); } paths(map) { return this.of(map).filter(f => f.p).sort((a, b) => a.p - b.p); }
  async write(f, t) { await this.ready; try { await this.db.put(f, t); } catch (e) { this.safe = false; this.fail(e); } }
  add(f, t) { let id = f.when.toString(36); while (this.list.some(g => g.id === id)) id += '_'; f.id = id; this.list.push(f); if (t) this.keep(id, t); const done = this.write(f, t); if (!f.done) for (const o of this.taped(f.map).filter(g => !g.done && !g.p).slice(SCRAPS)) this.drop(o); return done; }
  /* 방금 본 녹화는 잠시 들고 있는다 */ keep(id, t) { this.hot.delete(id); this.hot.set(id, t); if (this.hot.size > 10) this.hot.delete(this.hot.keys().next().value); }
  async tape(f) { const h = this.hot.get(f.id); if (h) { this.keep(f.id, h); return h; } await this.ready; const t = await this.db.tape(f.id); if (!t) throw new Error('녹화 없음'); this.keep(f.id, t); return t; }
  /* 내 루트로. 번호는 맵마다 매기고, 지워도 나머지 번호는 그대로다 */ route(f) { if (!f.p && f.taped && f.done) { f.p = max(0, ...this.of(f.map).map(g => g.p || 0)) + 1; this.write(f); } return f.p || 0; }
  unroute(f) { delete f.p; return this.write(f); }
  async drop(f) { const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); await this.ready; try { await this.db.drop(f.id); } catch (e) { this.fail(e); } }
  /* 지운 것을 되돌린다 */ back(f, t) { if (!this.list.includes(f)) this.list.push(f); return this.write(f, t); }
}
