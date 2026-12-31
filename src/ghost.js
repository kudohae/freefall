/* 고스트: 지난 비행이 녹화한 자리에서 그대로 다시 움직인다. 여럿을 놓고 저마다 따로 돌리고 멈춘다 */
import { Reel } from './tape.js'; import { time } from './log.js';
const { min, max, round } = Math, clamp = (x, a, b) => min(b, max(a, x)); export const MOST = 8, SPEEDS = [.25, .5, 1, 2, 4];
/* 순서와 시간만 안다. 그리는 것은 아래의 Cast 가 한다 */
export class Troupe {
  /* fetch(비행): 녹화를 가져온다, tell(글): 알린다 */ constructor(fetch, tell = () => {}) { Object.assign(this, { fetch, tell, all: [], set: [], sel: null, /* 내가 발을 떼는 순간 함께 떠난다 */ sync: false }); }
  /* 이 맵에서 고를 수 있는 것. 새것부터 */ stock(all, map) { /* 데려온 남의 고스트는 내 기록에 없어도 그 산에 있는 동안 남는다 */ const far = [...new Set([this.sel, ...this.set.map(g => g.f)])].filter(f => f?.world && f.map === map && !all.includes(f)); this.all = all = [...all, ...far]; this.set = this.set.filter(g => all.includes(g.f)); if (!all.includes(this.sel)) this.sel = this.set[0]?.f ?? null; }
  of(f) { return this.set.find(g => g.f === f); } get now() { return this.sel && this.of(this.sel); }
  name(f) { if (f.world) return `${f.name} ${f.spot} ${time(f.t)}`; const d = new Date(f.when); return `${f.p ? `P${f.p} ` : ''}${d.getMonth() + 1}.${d.getDate()} ${f.spot} ${time(f.t)}`; }
  pick(d) { const n = this.all.length; if (!n) { this.tell('고스트 없음. \\ 녹화'); return; } const i = this.all.indexOf(this.sel); this.sel = this.all[i < 0 ? 0 : (i + d + n) % n]; this.tell(`고스트 ${this.all.indexOf(this.sel) + 1}/${n}  ${this.name(this.sel)}`); }
  async add(f) { const old = this.of(f); if (old) return old; if (this.set.length >= MOST) { this.tell(`고스트는 ${MOST}개까지`); return null; } const g = { f, reel: null, t: 0, play: false, speed: 1 }; this.set.push(g); try { g.reel = new Reel(await this.fetch(f)); } catch (e) { this.set = this.set.filter(x => x !== g); this.tell('고스트 불러오기 실패'); return null; } return g; }
  /* 고른 것을 놓거나 거둔다 */ async drop() { const f = this.sel; if (!f) { this.pick(1); return; } const g = this.of(f); if (g) { this.set.splice(this.set.indexOf(g), 1); this.tell('고스트 거둠'); } else if (await this.add(f)) this.tell('고스트 배치'); }
  /* 고른 것을 돌리거나 멈춘다. 놓지 않은 것이면 놓고 돌린다. 끝까지 간 것은 처음부터 */
  async toggle() { const f = this.sel; if (!f) { this.pick(1); return; } const g = this.of(f) || await this.add(f); if (!g?.reel) return; if (!g.play && g.t >= g.reel.far) g.t = 0; g.play = !g.play; this.tell(g.play ? '고스트 재생' : '고스트 일시정지'); }
  seek(s) { const g = this.now; if (g?.reel) g.t = clamp(g.t + s, 0, g.reel.far); } home() { const g = this.now; if (g) g.t = 0; }
  pace(d) { const g = this.now; if (!g) return; g.speed = SPEEDS[clamp(SPEEDS.indexOf(g.speed) + d, 0, SPEEDS.length - 1)]; this.tell(`고스트 속도 ${g.speed}배`); }
  all3(what) { if (!this.set.length) { this.tell('배치된 고스트 없음'); return; } if (what === 'play') { const on = !this.set.some(g => g.play); for (const g of this.set) { if (on && g.reel && g.t >= g.reel.far) g.t = 0; g.play = on; } this.tell(on ? '모든 고스트 재생' : '모든 고스트 일시정지'); } if (what === 'home') { for (const g of this.set) g.t = 0; this.tell('모든 고스트 처음으로'); } if (what === 'clear') { this.set = []; this.tell('모든 고스트 거둠'); } }
  together() { this.sync = !this.sync; this.tell(this.sync ? '함께 출발 켜짐' : '함께 출발 꺼짐'); if (this.sync) this.ready(); }
  /* 다시 섰다: 함께 떠날 것들은 발을 떼기 직전에서 기다린다 */ ready() { if (this.sync) for (const g of this.set) { g.t = g.f.off || 0; g.play = false; g.speed = 1; } }
  /* 내가 발을 뗐다 */ leave() { if (this.sync) for (const g of this.set) { g.t = g.f.off || 0; g.play = true; } }
  step(dt) { for (const g of this.set) if (g.play && g.reel && (g.t += dt * g.speed) >= g.reel.far) { g.t = g.reel.far; g.play = false; } }
}
/* 고스트의 키. 모두 다른 일에 쓰지 않는 키다. 참이면 여기서 쓴 것이다 */
export function press(t, code) { const act = { BracketLeft: () => t.pick(-1), BracketRight: () => t.pick(1), Quote: () => t.drop(), Semicolon: () => t.toggle(), Comma: () => t.seek(-1), Period: () => t.seek(1), Slash: () => t.home(), Minus: () => t.pace(-1), Equal: () => t.pace(1), F6: () => t.together(), F7: () => t.all3('play'), F8: () => t.all3('home'), F9: () => t.all3('clear') }[code]; act?.(); return !!act; }
/* 누르고 있으면 계속 감는다. held: 누른 시간(초) */ export const wind = (key, dt, held) => held < .35 ? 0 : ((key.has('Period') ? 1 : 0) - (key.has('Comma') ? 1 : 0)) * dt * 8;
