/* 한 비행을 지켜보고 적는다. 발이 떨어질 때 시작하고, 낙하산을 던질 때까지가 비행 시간이고, 낙하산으로 살아서 내려서면 완주다.
   완주는 녹화가 없어도 요약이 남는다. 이륙 전부터 내려설 때까지 녹화한 완주만 내 루트가 되고, 나머지 녹화는 고스트로만 쓴다 */
import { DT } from './flight.js'; import { Tape } from './tape.js'; import { POINT } from './thrill.js';
const { hypot, max, min, round } = Math;
/* 이보다 짧게 떠 있었으면 걸음이다. 스치듯 닿은 것은 이만큼 머물러야 내려선 것으로 친다. 막 뛰어내려 절벽 곁에 있는 동안은 최소 이격을 재지 않는다. 가만히 이만큼 있으면 내려선 것이다 */
const HOP = 2, REST = 1, CLEAR = 3, CALM = .9; /* 저절로 켜진 녹화는 이만큼은 날아야 남긴다 */ export const LEAST = 5;
export class Log {
  /* save(비행, 녹화 | null): 적을 것이 생겼다 */
  constructor(save) { this.save = save; this.tape = null; this.auto = false; this.reset(null); }
  /* 새로 섰다. about: 이 비행에 함께 적어 둘 것(맵, 자리, 날씨, 장비). null 이면 적지 않는 곳이다. up: 공중에서 떠난다 */
  reset(about, { up = false, always = false } = {}) { this.cut(); this.about = about; this.up = up; this.clear(); this.done = this.last = null; if (about && always) this.start(true); }
  clear() { this.fly = null; }
  get rolling() { return !!this.tape; }
  start(auto = false) { if (!this.about || this.tape) return false; this.tape = new Tape(); this.auto = auto; this.whole = !this.fly && !this.done; return true; }
  /* 녹화를 끝낸다. 완주하지 못한 것도 고스트로 남는다. 남겼으면 그 비행 */
  cut() { const { tape: t, fly: f } = this; this.tape = null; if (!t || !this.about || t.t < 1 || this.auto && !(f && f.t >= LEAST)) return null; return this.put({ done: false, t: f ? f.time ?? f.t : t.t, ...f && this.sum(f), off: f?.off ?? 0 }, t); }
  sum(f) { const { x0, x1 } = f; return { t: f.time ?? f.t, sum: round(f.sum * POINT), fast: f.fast * 3.6, far: f.far, ratio: f.far / max(1, x0[1] - x1[1]), near: f.near?.d ?? null, at: f.near ? f.near.v * 3.6 : null }; }
  put(o, t) { const n = { ...this.about, when: Date.now(), ...o, taped: !!t, long: t ? t.t : 0, line: t ? thin(t) : null }; this.last = n; this.save(n, t ? t.pack() : null); return n; }
  /* 물리 한 걸음. 완주한 걸음에는 그 비행을 돌려준다 */
  step(player, thrill) {
    if (!this.about || player.over) return null; const p = player.f, { x, v, chute: c } = p, on = player.on; if (this.tape) { this.tape.step(p); if (this.tape.full) this.cut(); } if (this.done) return null; let f = this.fly;
    if (!f) { /* 이미 펴 둔 낙하산으로 떠오른 것은 비행이 아니다 */ if (on || c.out) return null; f = this.fly = { t: 0, off: this.tape?.t ?? 0, x0: [...x], x1: [...x], was: [...x], fast: 0, far: 0, near: null, time: null, sum: 0, from: thrill.sum, down: 0, calm: 0 }; }
    f.t += DT; /* 점수는 화면에 뜨는 것과 같이 내려설 때까지 센다 */ f.sum = thrill.sum - f.from; if (f.time === null) { f.far += hypot(x[0] - f.was[0], x[2] - f.was[2]); f.was = [...x]; f.x1 = [...x]; f.fast = max(f.fast, hypot(...v)); if (f.t > CLEAR && !on && thrill.d < (f.near?.d ?? 900)) f.near = { d: thrill.d, v: hypot(...v) }; if (c.out) f.time = f.t; }
    f.down = on ? f.down + DT : 0; if (f.time === null) { if (on && (f.t < HOP || f.down > REST)) { /* 걷다 뜬 것이나, 낙하산 없이 내려선 것이다. 다음 이륙부터 새로 센다 */ this.clear(); if (this.tape && this.auto) { this.tape = null; this.start(true); } } return null; }
    f.calm = on && hypot(...v) < .4 ? f.calm + DT : 0; if (f.calm < CALM) return null; const t = this.whole ? this.tape : null; if (!t && this.tape) this.cut(); this.tape = null; this.done = this.put({ done: true, ...this.sum(f), off: f.off }, t); return this.done;
  }
}
/* 맵에 그릴 길. 1초에 한 점 */ export const thin = t => { const o = []; for (let i = 0; i < t.n; i += 20) o.push([0, 1, 2].map(k => +t.P[i * 6 + k].toFixed(1))); const l = [0, 1, 2].map(k => +t.P[(t.n - 1) * 6 + k].toFixed(1)); if (o.length < 2 || hypot(...l.map((v, k) => v - o.at(-1)[k])) > 1) o.push(l); return o; };
/* 비행 시간을 적는 법 */ export const time = t => { const s = round(max(0, t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
