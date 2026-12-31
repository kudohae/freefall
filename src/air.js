/* 어느 자리, 어느 때의 바람. flow.js 가 푼 큰 흐름을 읽고, 칸보다 작은 소용돌이를 얹고, 땅에 가까울수록 느려지게 한다. 몸, 낙하산, 돌, 떠다니는 먼지가 모두 이 하나를 묻는다 */
import { NX, NY, NZ, STEP, WAY, PLAIN, day, dice, stable } from './flow.js';
const { min, max, floor, hypot, log, cos, sin, PI } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 땅에 쓸려 느려지는 두께(m)와 땅의 거칠기(m) */ const SKIN = 30, GRIT = .1, EDDIES = 18;
/* 고른 바람(dir: 불어오는 쪽, speed: 해발 3000m 에서의 세기, fall: 기온감률, heat: 햇볕)을 푸는 쪽이 쓰는 말로. 숨결과 돌아감은 씨앗에서 온다. low: 가장 낮은 땅 */
export function gale(seed, { dir, speed, fall, heat }, low) { const h = (3000 - low) / 1000, a = dir * PI / 180; return { ...day(seed), to: Math.atan2(cos(a), -sin(a)) - .18 * (h - 1), speed: speed / h ** .16, calm: stable(fall), heat }; }
export class Air {
  constructor(ground, seed, box = PLAIN, D = day(seed)) {
    this.g = ground; this.box = box; this.day = D; this.t = 0; this.shots = new Map(); this.grow = 0; /* 푼 만큼(0~1) */ this.done = 0; /* 다 풀릴 때까지 대신 읽을 바람: { s 장면, big 칸이 몇 배로 큰가 }. beat: 새 바람이 온 횟수 */ this.draft = null; this.beat = 0;
    /* 소용돌이: 여러 크기의 물결. 물결은 나아가는 쪽과 직각으로만 흔들려 공기를 모으거나 흩지 않는다. 클수록 세다(콜모고로프) */
    const r = dice(seed ^ 0x51f), E = Array.from({ length: EDDIES }, (_, i) => { const L = 14 * 11 ** (i / (EDDIES - 1)), k = 2 * PI / L, c = 2 * r() - 1, a = 2 * PI * r(), s = Math.sqrt(1 - c * c), n = [s * cos(a), c, s * sin(a)], h = [r() - .5, r() - .5, r() - .5], d = h[0] * n[0] + h[1] * n[1] + h[2] * n[2], p = h.map((x, j) => x - d * n[j]), l = hypot(...p); return { k: n.map(x => x * k), w: k * (.6 + .8 * r()), p: 2 * PI * r(), a: p.map(x => x / l * L ** (1 / 3)) }; }), all = Math.sqrt(E.reduce((s, e) => s + e.a[0] ** 2 + e.a[1] ** 2 + e.a[2] ** 2, 0) / 6); for (const e of E) e.a = e.a.map(x => x / all); this.eddies = E; const { to, speed } = this.day; this.drift = [speed * cos(to), speed * sin(to)];
    this.wind = (x, y, z) => this.at(x, y, z);
  }
  /* 앞으로 필요한 장면. 푸는 쪽에 이만큼 앞서 풀어 두라고 한다 */ get want() { return floor(this.t / STEP) + 3; }
  put(n, s) { this.shots.set(n, s); }
  /* 푸는 쪽이 보낸 것: [장면 번호, 장면] 또는 [null, 푼 만큼] */ hear([n, s]) { if (n === 'draft') { if (!this.ready) { this.draft = { s, big: 2 }; this.beat++; } return; } const had = this.ready; if (n === null) this.done = max(this.done, s); else this.put(n, s); if (this.ready) { this.done = 1; if (!had) { this.draft = null; this.beat++; } } }
  /* 앞의 바람을 새 바람이 올 때까지 대신 읽는다 */ lend(o) { if (o.draft || o.ready) this.draft = o.ready ? { s: o.shots.get(floor(o.t / STEP)), big: 1 } : o.draft; this.grow = o.grow; }
  /* 어림으로라도 읽을 바람이 있는가 */ get felt() { return this.ready || !!this.draft; }
  /* 기다렸다가 여는 곳에서는 처음부터 다 분다 */ open() { this.grow = 1; }
  get ready() { return this.shots.has(floor(this.t / STEP)) && this.shots.has(floor(this.t / STEP) + 1); }
  run(dt) { /* 어림한 바람에서는 시간이 흐르지 않는다 */ if (!this.ready) return; /* 첫 바람은 2초에 걸쳐 든다 */ this.grow = min(1, this.grow + dt / 2); const was = floor(this.t / STEP), t = this.t + dt, n = floor(t / STEP); if (n !== was && !this.shots.has(n + 1)) return; this.t = t; if (n !== was) for (const k of this.shots.keys()) if (k < n) this.shots.delete(k); }
  /* 둘레보다 얼마나 더운가(도) */ warm(x, y, z) { return this.ready ? this.read(x, y, z, [0, 0, 0, 0, 0])[4] * this.grow : 0; }
  /* 두 장면 사이, 여덟 칸 사이의 값 */
  read(x, y, z, o) {
    const { y0 } = this.box, d = this.ready ? null : this.draft, g = d ? d.big : 1, HX = this.box.hx * g, HY = this.box.hy * g, A = NX / g + 2, SZ = A, SY = A * (NZ / g + 2), n = floor(this.t / STEP), f = this.t / STEP - n, a = d ? d.s : this.shots.get(n), b = d ? d.s : this.shots.get(n + 1), X = clamp(x / HX + NX / g / 2 + .5, 0, A - 1.001), Y = clamp((y - y0) / HY + .5, 0, NY / g - .001), Z = clamp(z / HX + NZ / g / 2 + .5, 0, NZ / g + .999), i = X | 0, j = Y | 0, k = Z | 0, fx = X - i, fy = Y - j, fz = Z - k, m = (i + SZ * k + SY * j) * WAY;
    for (let c = 0; c < 8; c++) { const w = (c & 1 ? fx : 1 - fx) * (c & 2 ? fz : 1 - fz) * (c & 4 ? fy : 1 - fy); if (!w) continue; const q = m + ((c & 1) + (c & 2 ? SZ : 0) + (c & 4 ? SY : 0)) * WAY; for (let l = 0; l < WAY; l++) o[l] += w * (a[q + l] * (1 - f) + b[q + l] * f); } return o;
  }
  /* small 이 거짓이면 칸보다 작은 소용돌이를 뺀 고른 바람 */
  at(x, y, z, small = true) {
    if (!this.felt) return [0, 0, 0]; const all = this.read(x, y, z, [0, 0, 0, 0, 0]), o = [all[0], all[1], all[2]]; let rough = all[3];
    /* 땅에 가까울수록 느리고, 땅을 뚫지 않고 비탈을 따라 흐른다. 쓸리며 생기는 거친 결은 세기의 7분의 1쯤 */
    const h = max(0, y - this.g.height(x, z, y)); if (h < SKIN) { const N = this.g.normal(x, z, [0, 0, 0], 12, y), d = (o[0] * N[0] + o[1] * N[1] + o[2] * N[2]) * (1 - h / SKIN), s = log(1 + h / GRIT) / log(1 + SKIN / GRIT); rough = hypot(rough * s, .14 * hypot(...o) * min(1, h / 3)); for (let l = 0; l < 3; l++) o[l] = (o[l] - d * N[l]) * s; }
    if (small) { const T = this.t, px = x - this.drift[0] * T, pz = z - this.drift[1] * T; for (const e of this.eddies) { const s = rough * sin(e.k[0] * px + e.k[1] * y + e.k[2] * pz + e.w * T + e.p); o[0] += e.a[0] * s; o[1] += e.a[1] * s; o[2] += e.a[2] * s; } } for (let l = 0; l < 3; l++) o[l] *= this.grow; return o;
  }
}
