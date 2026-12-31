/* 내려가는 눈사태와 거기서 이는 눈구름. 길과 빠르기는 땅의 장부(slide.js)가 정했고, 여기서는 지금 어디까지 왔는지와 둘레의 공기를 본다.
   빨리 흐르는 마른 눈은 겉이 뜯겨 공기에 뜬다. 뜬 눈뭉치는 둘레의 공기를 끌어들여 커지며 느려지고, 끝내는 그 자리의 바람을 따라가다 가라앉는다 */
import { FLOW } from './slide.js';
const { min, max, hypot, exp, floor, random, PI } = Math, BALL = 4 / 3 * PI;
/* 가루눈 1kg 이 가리는 넓이(m²). 굵기 0.1mm 의 얼음알갱이다 */ export const HIDE = 16;
/* 한 번에 그리는 눈뭉치 */ export const MANY = 64;
/* 끌어들이는 공기: 둘레와의 빠르기 차이에 견준 커지는 빠르기 */ const DRAW = .13, /* 가루가 가라앉는 빠르기(m/s) */ SINK = .9, STILL = [0, 0, 0];
/* 겉이 뜯기는 빠르기(1/s, 30m/s 일 때). 공기가 겉을 쓰는 힘은 빠르기의 제곱이다 */ const STRIP = .004;
export class Surge {
  constructor(ground) { this.g = ground; this.runs = []; this.puffs = []; this.on = false; this.rest = 0; }
  add(r) { /* 한꺼번에 여섯까지. 넘치면 작은 것을 놓는다 */ if (this.runs.length > 5) { const s = this.runs.reduce((a, b) => a.mass < b.mass ? a : b); if (s.mass > r.mass) return; this.runs.splice(this.runs.indexOf(s), 1); } this.runs.push({ ...r, t: 0, m: 0, last: null, at: [...r.path[0]], v: [0, 0, 0] }); this.on = true; }
  /* 지금의 앞머리와 그 빠르기 */ head(r) { const i = min(r.path.length - 1.001, r.t * 2), k = max(0, floor(i)), f = i - k, a = r.path[k], b = r.path[min(k + 1, r.path.length - 1)]; for (let l = 0; l < 3; l++) { r.at[l] = a[l] + (b[l] - a[l]) * f; r.v[l] = (b[l] - a[l]) * 2; } r.at[1] = this.g.height(r.at[0], r.at[2]); r.speed = hypot(...r.v); }
  step(dt, wind) {
    if (!this.on || (this.rest += dt) < 1 / 30) return; dt = this.rest; this.rest = 0;
    for (const r of this.runs) { r.t += dt; this.head(r); const v = r.speed; if (r.soggy || v < 8) continue; r.m += r.mass * STRIP * (v / 30) ** 2 * dt; const s = min(45, max(5 + r.deep * 4, r.wide * .2)), far = r.last ? hypot(r.at[0] - r.last[0], r.at[2] - r.last[2]) : 1e9; if (far < s * .42) continue; r.last = [...r.at]; const l = hypot(r.v[0], r.v[2]) || 1, o = (random() - .5) * max(0, r.wide - s), x = r.at[0] - r.v[2] / l * o, z = r.at[2] + r.v[0] / l * o; if (this.puffs.length >= MANY) this.melt(); this.puffs.push({ x: [x, this.g.height(x, z) + s * .3, z], v: r.v.map(k => k * .9), r: s * (.75 + .5 * random()), m: r.m, id: random() }); r.m = 0; }
    for (const p of this.puffs) { const w = wind?.(...p.x) || STILL, d = p.v.map((k, i) => k - w[i]), grow = DRAW * hypot(...d) + .25; p.r += grow * dt; const k = min(1, 3 * grow / p.r * dt); for (let i = 0; i < 3; i++) { p.v[i] -= d[i] * k; p.x[i] += p.v[i] * dt; } p.m *= exp(-SINK / p.r * dt); /* 땅에 깔린다 */ const y = this.g.height(p.x[0], p.x[2]) + p.r * .3; if (p.x[1] < y) p.x[1] = y; }
    this.puffs = this.puffs.filter(p => this.thick(p) * HIDE * p.r > .04); this.runs = this.runs.filter(r => r.t * 2 < r.path.length - 1); this.on = !!(this.runs.length || this.puffs.length);
  }
  /* 자리가 모자라면 가장 겹친 이웃 둘을 하나로 합친다. 눈과 부피와 빠르기는 그대로다 */ melt() { const { puffs: P } = this; let best = 1e9, k = 0; for (let i = 0; i < P.length - 6; i++) { const a = P[i], b = P[i + 1], d = hypot(a.x[0] - b.x[0], a.x[1] - b.x[1], a.x[2] - b.x[2]) / (a.r + b.r) + (a.r + b.r) / 400; if (d < best) { best = d; k = i; } } const a = P[k], b = P[k + 1], m = a.m + b.m, u = a.m / m; for (let l = 0; l < 3; l++) { a.x[l] = a.x[l] * u + b.x[l] * (1 - u); a.v[l] = a.v[l] * u + b.v[l] * (1 - u); } a.r = Math.cbrt(a.r ** 3 + b.r ** 3); a.m = m; P.splice(k + 1, 1); }
  /* 눈뭉치에 든 눈(kg/m³) */ thick(p) { return p.m / (BALL * p.r ** 3); }
  /* 그 자리를 흐르는 눈. 앞머리부터 꼬리까지 */ core(x, y, z) { for (const r of this.runs) { for (let i = min(r.path.length - 1, floor(r.t * 2)), far = 0; i > 0 && far < r.long; i--) { const a = r.path[i], b = r.path[i - 1]; far += hypot(a[0] - b[0], a[2] - b[2]); if (hypot(x - a[0], z - a[2]) < r.wide / 2 && y - this.g.height(x, z) < r.deep) return [(a[0] - b[0]) * 2, (a[1] - b[1]) * 2, (a[2] - b[2]) * 2]; } } return null; }
  /* 바람 o 에 눈구름과 흐르는 눈이 끄는 몫을 더한다 */ push(o, x, y, z) { let k = 0, q = null; for (const p of this.puffs) { const d = 1 - ((x - p.x[0]) ** 2 + (y - p.x[1]) ** 2 + (z - p.x[2]) ** 2) / (p.r * p.r); if (d > k) { k = d; q = p; } } if (q) for (let i = 0; i < 3; i++) o[i] += (q.v[i] - o[i]) * min(1, k * 1.5); const c = this.runs.length ? this.core(x, y, z) : null; if (c) for (let i = 0; i < 3; i++) o[i] = c[i]; return o; }
  /* 그 자리에 더해지는 무게(kg/m³) */ load(x, y, z) { let s = 0; for (const p of this.puffs) { const d = 1 - ((x - p.x[0]) ** 2 + (y - p.x[1]) ** 2 + (z - p.x[2]) ** 2) / (p.r * p.r); if (d > 0) s += this.thick(p) * d; } if (this.runs.length && this.core(x, y, z)) s += FLOW; return s; }
  /* 귀에 들리는 우르릉거림(0~1). 가까울수록, 크고 빠를수록 */ roar(x, y, z) { let s = 0; for (const r of this.runs) s += (min(4e7, r.mass) / 1e7) ** .4 * min(1.5, r.speed / 25 || 0) / (1 + hypot(x - r.at[0], y - r.at[1], z - r.at[2]) / 350); return min(1, s); }
  /* 그림카드가 읽을 것. 가까운 것부터 */ fill(P, C, eye) { const L = this.puffs.map(p => [hypot(p.x[0] - eye.x, p.x[1] - eye.y, p.x[2] - eye.z), p]).sort((a, b) => a[0] - b[0]); L.forEach(([, p], i) => { P[i].set(...p.x, p.r); C[i].set(this.thick(p) * HIDE, p.id); }); return L.length; }
}
