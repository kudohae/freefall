/* 장비 프리셋. 장비(gear.js)와 계기(instruments.js)의 모든 값을 이름 하나로 묶어 둔다. 0번은 지우지 못하는 처음 값이고, 화면은 locker.js 다 */
import { fix } from './gear.js'; import { rig, HEAR } from './instruments.js';
export const LONG = 16, MANY = 20, BASIC = { id: 0, name: '기본 장비', gear: fix(null), kit: rig(null) };
/* 쓸 수 있는 값만, 늘 같은 차례로 */ export const pack = (gear, kit) => ({ gear: fix(structuredClone(gear)), kit: rig(structuredClone(kit)) });
/* 물건마다 딸린 값. 안내음의 자를 건드리지 않은 것과 처음 값으로 둔 것은 같다 */
export const slice = (k, { gear: g, kit: t }) => { const c = (...n) => n.map(k => g.color[k]); return JSON.stringify({ suit: () => [g.suit, c('main', 'side', 'trim', 'dark', 'zip')], helmet: () => [g.cam, c('helmet')], canopy: () => [g.size, g.pilot, g.mesh, c('canopy', 'stripe', 'rig')], prep: () => g.prep, tone: () => ({ ...t.tone, range: HEAR.map((h, i) => h && (t.tone.range[i] || [h.lo, h.hi])) }) }[k]?.() ?? t[k]); };
export const THINGS = ['suit', 'helmet', 'canopy', 'eye', 'rec', 'tone', 'alarm', 'wrist', 'prep'], same = (a, b) => THINGS.every(k => slice(k, a) === slice(k, b));
const call = s => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, LONG);
export class Presets {
  constructor(store) { this.store = store; const o = store.get('gear-sets', null), seen = new Set([0]); this.all = [BASIC, ...(Array.isArray(o?.all) ? o.all : []).filter(p => Number.isInteger(p?.id) && !seen.has(p.id) && call(p.name) && seen.add(p.id)).slice(0, MANY).map(p => ({ id: p.id, name: call(p.name), ...pack(p.gear, p.kit) }))]; /* 마지막으로 불러오거나 저장한 것 */ this.now = o ? this.of(o.now)?.id ?? null : 0; }
  of(id) { return this.all.find(p => p.id === id); } get full() { return this.all.length > MANY; }
  keep() { this.store.set('gear-sets', { now: this.now, all: this.all.slice(1) }); }
  /* 지금 장비와 똑같은 것. 같은 것이 여럿이면 마지막에 쓴 것 */ match(cur) { const now = this.of(this.now); return now && same(now, cur) ? now : this.all.find(p => same(p, cur)); }
  /* 겹치지 않는 이름 */ free(name = '프리셋', but) { const has = n => this.all.some(p => p.id !== but && p.name === n); name = call(name) || '프리셋'; if (name !== '프리셋' && !has(name)) return name; for (let i = 1; ; i++) { const n = `${name.slice(0, LONG - 3)} ${i}`; if (!has(n)) return n; } }
  add(name, cur) { if (this.full) return null; const p = { id: Math.max(...this.all.map(p => p.id)) + 1, name: this.free(name), ...pack(cur.gear, cur.kit) }; this.all.push(p); this.now = p.id; this.keep(); return p; }
  put(id, cur) { const i = this.all.findIndex(p => p.id === id); if (i < 1) return; this.all[i] = { id, name: this.all[i].name, ...pack(cur.gear, cur.kit) }; this.now = id; this.keep(); }
  rename(id, name) { const i = this.all.findIndex(p => p.id === id); if (i < 1 || !call(name)) return; this.all[i] = { ...this.all[i], name: this.free(name, id) }; this.keep(); }
  drop(id) { if (!id) return; this.all = this.all.filter(p => p.id !== id); if (this.now === id) this.now = null; this.keep(); }
  use(id) { this.now = id; this.keep(); }
  /* 되돌릴 때 쓸 지금 모습과, 그리로 돌아가기 */ mark() { return { now: this.now, all: [...this.all] }; } back(m) { this.now = m.now; this.all = [...m.all]; this.keep(); }
}
