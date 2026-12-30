/* 스릴 = 살아나는 데 필요한 시간 ÷ 남은 시간 × 부딪히면 다칠 정도. 속도, 스침, 묘기가 모두 이 한 줄에서 나온다. 묘기 목록도 상황별 덤도 없다 */
import { DT } from './flight.js'; import { HURT } from './player.js';
const { hypot, min, max, acos } = Math;
/* 안정되게 날다가 2m 비켜나는 데 드는 시간(초), 도는 빠르기 1rad/s 와 기운 각도 1rad 를 바로잡는 데 더 드는 시간. 몸을 직접 굴려 보고 쟀다 */
export const VEER = 1.2, STEADY = .4, RIGHT = .6;
/* 다치지 않는 빠르기와, 열에 다섯은 죽는 빠르기(약 15m 에서 떨어짐) */ const SOFT = HURT * .05, HALF = 17; /* 몸의 두께. 이보다 가까움은 가를 수 없다 */ const THICK = .25, EVERY = 4;
export const need = f => VEER + STEADY * hypot(...f.w) + RIGHT * acos(min(1, max(-1, f.R[5]))) * (1 - f.hang) * (1 - f.stand);
export const harm = v => { const e = max(0, v * v - SOFT * SOFT); return e / (e + HALF * HALF); };
/* 머리, 두 손, 두 발 가운데 겉면에 가장 가까운 것 */ const TIPS = [0, 5, 8, 11, 14];
/* 보고 나서 몸이 움직이기까지 걸리는 시간(초). 부딪히기까지 남은 시간이 이보다 짧으면 이미 어쩔 수 없는 거리다. 그 안에 든 만큼만 점수로 쌓인다. 시속 160km 면 11m 안쪽이다 */ export const REACT = .25;
export class Thrill {
  constructor() { this.n = [0, 1, 0]; this.reset(); }
  reset() { this.now = this.sum = this.t = this.k = 0; this.d = 1e3; this.peak = { v: 0, d: 0, speed: 0, t: 0 }; }
  step(f, g) { if (++this.k % EVERY) return; const { R, x, v } = f, h = DT * EVERY; let d = 1e9; const m = [0, 0, 0]; for (const j of TIPS) { const c = f.f1, i = j * 3, r = [c.b[i] - c.com[0], c.b[i + 1] - c.com[1], c.b[i + 2] - c.com[2]], k = g.clear([x[0] + R[0] * r[0] + R[1] * r[1] + R[2] * r[2], x[1] + R[3] * r[0] + R[4] * r[1] + R[5] * r[2], x[2] + R[6] * r[0] + R[7] * r[1] + R[8] * r[2]], m); if (k < d) { d = k; this.n = [...m]; } }
    this.d = d = max(THICK, d); const speed = hypot(...v); this.now = need(f) * speed / d * harm(speed) * (1 - f.stand); this.t += h; this.sum += this.now * max(0, 1 - d / (speed * REACT)) * h; if (this.now > this.peak.v) this.peak = { v: this.now, d, speed, t: this.t }; }
}
/* 점수는 쌓은 스릴에 이 수를 곱한 것이다 */ export const POINT = 100;
/* 오르는 점수. 벌고 있는 동안 이번 몫(fresh)이 오르고, LINK 초 동안 더 벌지 못하면 FLOW 초에 걸쳐 총점(got)으로 옮긴다. 둘을 더하면 언제나 쌓은 점수(sum)다.
   seen: 보이는 정도. 옮기고 나서 REST 초 머물다 사라진다. 스쳤는지는 따로 판정하지 않는다 */
const LINK = .8, FLOW = .5, REST = 1.2, FADE = .4;
export class Tally {
  constructor() { this.clear(); }
  clear() { this.got = this.fresh = this.was = this.bank = this.seen = 0; this.idle = 1e3; }
  step(sum, dt) {
    if (sum < this.was) this.clear(); const more = sum - this.was; this.was = sum;
    if (more > 0) { this.fresh += more; this.idle = this.bank = 0; } else if ((this.idle += dt) > LINK && this.fresh > 0) { this.bank ||= this.fresh / FLOW; this.fresh = max(0, this.fresh - this.bank * dt); }
    this.got = sum - this.fresh; this.seen = min(1, max(0, 1 - (this.idle - LINK - FLOW - REST) / FADE)); return this;
  }
}
