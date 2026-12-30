/* 스릴 = 살아나는 데 필요한 시간 ÷ 남은 시간 × 부딪히면 다칠 정도. 속도, 스침, 묘기가 모두 이 한 줄에서 나온다. 묘기 목록도 상황별 덤도 없다 */
import { DT } from './flight.js'; import { HURT } from './player.js';
const { hypot, min, max, acos } = Math;
/* 안정되게 날다가 2m 비켜나는 데 드는 시간(초), 도는 빠르기 1rad/s 와 기운 각도 1rad 를 바로잡는 데 더 드는 시간. 몸을 직접 굴려 보고 쟀다 */
export const VEER = 1.2, STEADY = .4, RIGHT = .6;
/* 다치지 않는 빠르기와, 열에 다섯은 죽는 빠르기(약 15m 에서 떨어짐) */ const SOFT = HURT * .05, HALF = 17; /* 몸의 두께. 이보다 가까움은 가를 수 없다 */ const THICK = .25, EVERY = 4;
export const need = f => VEER + STEADY * hypot(...f.w) + RIGHT * acos(min(1, max(-1, f.R[5]))) * (1 - f.hang) * (1 - f.stand);
export const harm = v => { const e = max(0, v * v - SOFT * SOFT); return e / (e + HALF * HALF); };
/* 머리, 두 손, 두 발 가운데 겉면에 가장 가까운 것 */ const TIPS = [0, 5, 8, 11, 14];
export class Thrill {
  constructor() { this.n = [0, 1, 0]; this.reset(); }
  reset() { this.now = this.sum = this.t = this.k = 0; this.d = 1e3; this.peak = { v: 0, d: 0, speed: 0, t: 0 }; }
  step(f, g) { if (++this.k % EVERY) return; const { R, x, v } = f, h = DT * EVERY; let d = 1e9; const m = [0, 0, 0]; for (const j of TIPS) { const c = f.f1, i = j * 3, r = [c.b[i] - c.com[0], c.b[i + 1] - c.com[1], c.b[i + 2] - c.com[2]], k = g.clear([x[0] + R[0] * r[0] + R[1] * r[1] + R[2] * r[2], x[1] + R[3] * r[0] + R[4] * r[1] + R[5] * r[2], x[2] + R[6] * r[0] + R[7] * r[1] + R[8] * r[2]], m); if (k < d) { d = k; this.n = [...m]; } }
    this.d = d = max(THICK, d); const speed = hypot(...v); this.now = need(f) * speed / d * harm(speed) * (1 - f.stand); this.t += h; this.sum += this.now * h; if (this.now > this.peak.v) this.peak = { v: this.now, d, speed, t: this.t }; }
}
/* 점수는 쌓은 스릴에 이 수를 곱한 것이다 */ export const POINT = 100;
/* 오르는 점수. 막 쌓은 스릴은 fresh 에 모였다가 FLOW 초에 걸쳐 got 으로 흘러간다. 둘을 더하면 언제나 쌓은 스릴(sum)이다. 스쳤는지 따로 판정하지 않는다. 가까이 스치면 스릴이 빨리 쌓여 저절로 부푼다 */
const FLOW = .8;
export class Tally {
  constructor() { this.got = this.fresh = this.was = 0; }
  step(sum, dt) { if (sum < this.was) this.fresh = this.was = 0; if (dt > 0) { const k = Math.exp(-dt / FLOW); this.fresh = this.fresh * k + (sum - this.was) / dt * FLOW * (1 - k); this.was = sum; } this.got = this.was - this.fresh; return this; }
}
