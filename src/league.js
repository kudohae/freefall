/* 리더보드와 주고받는 일. 주소가 없으면 게임은 리더보드 없이 그대로 돈다 */
import { VER, pack, unpack, proper, seal, nick } from './parcel.js';
/* 서버를 열면 그 주소를 여기 적는다(server/README.md). 시험할 때는 저장소의 freefall.server 로 바꾼다 */ export const SERVER = 'https://freefall-board.kudohoi21.workers.dev';
/* 서버의 말을 화면의 말로 */ const WHY = { name: '닉네임은 2~12자. 한글, 영문, 숫자', taken: '이미 있는 닉네임', lower: '리더보드의 내 기록이 더 좋음', copy: '이미 올라간 녹화', daily: '오늘 올릴 수 있는 횟수를 넘음', slow: '잠시 뒤에 다시', big: '녹화가 너무 김', broken: '올릴 수 없는 녹화', old: '새 버전의 게임에서 업로드 가능', gone: '이미 내려간 기록', key: '이 닉네임의 기록이 아님', net: '리더보드 연결 실패', server: '리더보드 오류' };
export const why = e => WHY[e?.message] ?? (e?.message?.startsWith('odd:') ? `기록 확인 실패: ${e.message.slice(4)}` : WHY.server);
/* 한 번 받은 순위는 이만큼 그대로 쓴다(ms) */ const FRESH = 6e4;
export class League {
  /* tell(): 순위가 새로 왔다 */
  constructor(store, tell = () => {}, { url = store.get('server', SERVER), ask = (...a) => fetch(...a) } = {}) { Object.assign(this, { store, tell, url: url.replace(/\/+$/, ''), ask }); this.boards = new Map(); this.tapes = new Map(); }
  get on() { return !!this.url; } get me() { return this.store.get('me', null); } get name() { return this.me?.name ?? null; }
  /* 열쇠는 처음 이름을 정할 때 만든다 */ key() { let m = this.me; if (!m?.key) { m = { key: [...crypto.getRandomValues(new Uint8Array(32))].map(v => v.toString(16).padStart(2, '0')).join(''), name: null }; this.store.set('me', m); } return m.key; }
  async call(method, path, body) {
    let r; try { r = await this.ask(`${this.url}/v1/${path}`, { method, headers: this.me?.key ? { authorization: 'Bearer ' + this.me.key } : {}, ...body ? { body } : {}, signal: AbortSignal.timeout(2e4) }); } catch { throw new Error('net'); } if (!r.ok) throw new Error((await r.json().catch(() => null))?.error ?? 'server'); return r;
  }
  async rename(s) { const name = nick(s); if (!name) throw new Error('name'); this.key(); const o = await (await this.call('PUT', 'me', JSON.stringify({ name }))).json(); this.store.set('me', { ...this.me, name: o.name }); this.stale(); return o.name; }
  /* 그 맵의 순위. 아직 없으면 받으러 보내고, 오면 tell 을 부른다. 다시 받는 동안에는 있던 것을 보인다 */
  board(map) { let b = this.boards.get(map); if (!b) this.boards.set(map, b = { rows: [], state: 'wait', at: -Infinity }); if (!b.busy && performance.now() - b.at > FRESH) this.load(map, b); return b; }
  async load(map, b) {
    const turn = b.busy = {}; let rows = null; try { const o = await (await this.call('GET', `board/${map}?ver=${VER}`)).json(); rows = o.rows.flatMap(r => { const f = proper(r.f); return f ? [{ ...f, line: path(r.f.line), id: r.id, name: String(r.name), when: r.when, world: true, other: !r.mine, done: true, taped: true, p: 0 }] : []; }); } catch { }
    if (b.busy !== turn) return; b.busy = null; b.at = performance.now(); /* 같은 기록은 같은 물건으로 둔다. 펼쳐 둔 것이 닫히지 않는다 */ if (rows) { b.rows = rows.map(n => b.rows.find(o => o.id === n.id && o.name === n.name && o.other === n.other) ?? n); b.state = 'ok'; } else b.state = 'lost'; this.tell(map);
  }
  stale() { for (const b of this.boards.values()) { b.at = -Infinity; b.busy = null; } }
  /* 올린다. 순위를 돌려준다 */ async send(f, tape) { const o = await (await this.call('POST', 'flights', seal({ ...proper(f), ver: VER }, await pack(tape)))).json(); this.stale(); return o; }
  async drop(id) { await this.call('DELETE', 'flights/' + id); this.stale(); }
  async tape(f) { let t = this.tapes.get(f.id); if (!t) { t = await unpack(new Uint8Array(await (await this.call('GET', 'tapes/' + f.id)).arrayBuffer())); this.tapes.set(f.id, t); if (this.tapes.size > 10) this.tapes.delete(this.tapes.keys().next().value); } return t; }
}
/* 한 사람은 한 줄. 줄 세운 뒤에 부른다 */ export const each = (rows, most = 50) => { const seen = new Set(), o = []; for (const f of rows) if (!seen.has(f.name)) { seen.add(f.name); o.push(f); } return o.filter((f, i) => i < most || !f.other); };
export const path = l => Array.isArray(l) && l.length > 1 && l.length < 2000 && l.every(p => Array.isArray(p) && p.length === 3 && p.every(v => Number.isFinite(v) && Math.abs(v) < 12000)) ? l : null;
