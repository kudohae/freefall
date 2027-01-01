/* 몸에 단 계기: 위성 수신기와 가속도계. 물리의 참값을 그대로 보여 주지 않고 실제 장비가 재는 만큼만 안다.
   수신기는 초당 HZ 번 재고 LATE 초 늦게 알려 주며, 하늘이 가려진 만큼 부정확하다. 수신기는 제 속력이 얼마나 틀릴 수 있는지(err, m/s)도 함께 안다. 가속도계는 늦지 않는다.
   진로(v)는 둘을 합친 것이다. 가속도계로 이어 가다가 수신기의 값이 오면 그때의 자리와 견주어 고친다 */
import { G } from './body.js';
const { hypot, sin, cos, atan2, sqrt, log, max, min, exp, PI } = Math, D = 180 / PI;
export const HZ = 10, LATE = .2, /* 기록을 보여 주는 길이(초)와 초당 점 */ SPAN = 12, LOG = 20;
/* 하늘이 트였을 때의 오차: 속도(m/s), 높이(m), 가속도(m/s²) */ const FAST = .12, TALL = 2, SHAKE = .15, /* 벽에 튄 신호가 이어지는 시간(초) */ HOLD = .6, DRIFT = 20, /* 한 번에 고치는 몫 */ TRUST = .3;
/* 그 자리에서 보이는 하늘의 몫. 여덟 쪽으로 가장 높이 솟은 땅의 각도를 본다 */
const FAR = [15, 40, 100, 250, 600, 1500], WAYS = Array.from({ length: 8 }, (_, i) => [cos(i * PI / 4), sin(i * PI / 4)]);
export const sky = ([x, y, z], height) => WAYS.reduce((s, [a, b]) => { let m = 0; for (const r of FAR) { const h = height(x + a * r, z + b * r) - y; if (h > 0) m = max(m, h / hypot(h, r)); } return s + 1 - m; }, 0) / WAYS.length;
export class Kit {
  constructor(rnd = Math.random) { this.rnd = rnd; this.reset(); }
  reset() { this.t = this.next = this.mark = 0; this.v = null; this.was = null; this.err = FAST; this.due = []; this.off = [0, 0, 0, 0]; this.g = 1; this.log = { g: [], speed: [], angle: [] }; this.fix = { v: [0, 0, 0], speed: 0, alt: 0 }; }
  bell() { return sqrt(-2 * log(1 - this.rnd())) * cos(2 * PI * this.rnd()); }
  /* v: 몸의 속도, y: 높이, open: 보이는 하늘의 몫 */
  step(dt, v, y, open = 1) {
    if (!this.v) { this.v = [...v]; this.fix = { v: [...v], speed: hypot(...v), alt: y }; } if (this.was && dt > 0) { const a = v.map((c, i) => (c - this.was[i]) / dt + (i === 1 ? G : 0) + SHAKE * this.bell()), k = 1 - exp(-dt / .08); for (let i = 0; i < 3; i++) this.v[i] += (a[i] - (i === 1 ? G : 0)) * dt; this.g += (hypot(...a) / G - this.g) * k; } this.was = [...v]; this.t += dt;
    /* 위성이 덜 보일수록 오차가 커지고, 오차는 잠시 이어진다 */ if (this.t >= this.next) { this.next = max(this.next + 1 / HZ, this.t); const wide = 1 / max(open, .15) ** 2; this.err = FAST * wide; for (let i = 0; i < 4; i++) { const k = exp(-1 / HZ / (i < 3 ? HOLD : DRIFT)); this.off[i] = this.off[i] * k + (i < 3 ? FAST : TALL) * wide * sqrt(1 - k * k) * this.bell(); } this.due.push({ t: this.t + LATE, v: [0, 1, 2].map(i => v[i] + this.off[i]), alt: y + this.off[3], at: [...this.v] }); }
    while (this.due[0]?.t <= this.t) { const f = this.due.shift(), e = f.v.map((c, i) => (c - f.at[i]) * TRUST); for (let i = 0; i < 3; i++) { this.v[i] += e[i]; for (const d of this.due) d.at[i] += e[i]; } this.fix = { v: f.v, speed: hypot(...f.v), alt: f.alt }; }
    for (; this.mark <= this.t; this.mark += 1 / LOG) { const { v: u, speed } = this.fix, L = this.log; L.g.push(this.g); L.speed.push(speed * 3.6); L.angle.push(speed > .5 ? atan2(u[1], hypot(u[0], u[2])) * D : 0); if (L.g.length > SPAN * LOG) for (const k in L) L[k].shift(); }
  }
  /* 앞으로 1 떨어질 때 나아가는 거리. 거의 떨어지지 않으면 없다 */ get ratio() { const [x, y, z] = this.fix.v; return y < -3 ? hypot(x, z) / -y : null; }
}
