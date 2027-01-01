/* 어느 자리, 어느 때의 바람. flow.js 가 푼 큰 흐름을 읽고, 칸보다 작은 소용돌이를 얹고, 땅에 가까울수록 느려지게 한다. 몸, 낙하산, 돌, 떠다니는 먼지가 모두 이 하나를 묻는다 */
import { whole } from './halves.js'; import { NX, NY, NZ, STEP, WAY, PLAIN, day, dice, stable } from './flow.js';
const { min, max, floor, hypot, log, cos, sin, PI } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 땅에 쓸려 느려지는 두께(m)와 땅의 거칠기(m) */ export const SKIN = 30, GRIT = .1, EDDIES = 18, /* 상자 위의 하늘을 적는 층 */ LOFT = 24;
/* 고른 바람(dir: 불어오는 쪽, speed: 해발 3000m 에서의 세기, fall: 기온감률, heat: 햇볕, warm: { d 골짜기가 하루 평균보다 더운 정도, z0 골짜기 바닥 })을 푸는 쪽이 쓰는 말로. 숨결과 돌아감은 씨앗에서 온다. low: 가장 낮은 땅 */
export function gale(seed, { dir, speed, fall, heat, warm }, low) { const h = (3000 - low) / 1000, a = dir * PI / 180; return { ...day(seed), to: Math.atan2(cos(a), -sin(a)) - .18 * (h - 1), speed: speed / h ** .16, calm: warm ? { ...warm, fall } : stable(fall), heat }; }
/* 땅에서 h 떨어진 데의 바람은 위의 몇 할인가. w: 숲이 빽빽한 정도(0~1), hc: 나무의 키. 숲에서는 나무 꼭대기께가 새 땅이 되고(그 위로 다시 느려진다), 수관 속으로 들수록 잎에 걸려 급히 준다. 나무가 없으면 땅의 거칠기만 남는다 */
export const lid = (w, hc) => SKIN + .7 * hc * w, rubbed = (h, w, hc) => { const d = .7 * hc * w, z0 = GRIT + (.08 * hc - GRIT) * w * (hc > 0 ? 1 : 0), over = y => log(1 + max(0, y - d) / z0) / log(1 + SKIN / z0), top = hc * w; return h >= top ? over(h) : over(top) * Math.exp(-2.6 * w * (1 - h / top)) * min(1, log(1 + h / GRIT) / log(1 + min(3, top) / GRIT)); };
/* 땅에 쓸리며 생기는 소용돌이의 세기가 위 바람의 몇 할인가. 겉면이 거칠수록 세다(마찰 속도에 비례한다). 그래서 숲 위에서는 바람이 느린 대신 돌풍이 크다 */
export const rolled = (h, w, hc) => { const z0 = GRIT + (.08 * hc - GRIT) * w * (hc > 0 ? 1 : 0), top = hc * w; return .8 / log(1 + SKIN / z0) * min(1, h / 3) * (h < top ? Math.exp(-1.3 * w * (1 - h / top)) : 1); };
export class Air {
  constructor(ground, seed, box = PLAIN, D = day(seed)) {
    this.g = ground; this.box = box; /* 물이 있는 가장 높은 데 */ this.roof = box.y0 + box.hy * 39.5; this.day = D; this.t = 0; this.shots = new Map(); /* 그림카드가 읽을 같은 장면(breeze.js) */ this.gpu = new Map(); /* 공기 속의 물: 칸마다 [빛을 가리는 정도 1/km, 비 g/m³, 눈 g/m³, 드는 햇빛] */ this.wet = new Map(); this.grow = 0; /* 푼 만큼(0~1) */ this.done = 0; /* 다 풀릴 때까지 대신 읽을 바람: { s 장면, big 칸이 몇 배로 큰가 }. beat: 새 바람이 온 횟수 */ this.draft = null; this.beat = 0;
    /* 소용돌이: 여러 크기의 물결. 물결은 나아가는 쪽과 직각으로만 흔들려 공기를 모으거나 흩지 않는다. 클수록 세다(콜모고로프) */
    const r = dice(seed ^ 0x51f), E = Array.from({ length: EDDIES }, (_, i) => { const L = 14 * 11 ** (i / (EDDIES - 1)), k = 2 * PI / L, c = 2 * r() - 1, a = 2 * PI * r(), s = Math.sqrt(1 - c * c), n = [s * cos(a), c, s * sin(a)], h = [r() - .5, r() - .5, r() - .5], d = h[0] * n[0] + h[1] * n[1] + h[2] * n[2], p = h.map((x, j) => x - d * n[j]), l = hypot(...p); return { k: n.map(x => x * k), w: k * (.6 + .8 * r()), p: 2 * PI * r(), a: p.map(x => x / l * L ** (1 / 3)) }; }), all = Math.sqrt(E.reduce((s, e) => s + e.a[0] ** 2 + e.a[1] ** 2 + e.a[2] ** 2, 0) / 6); for (const e of E) e.a = e.a.map(x => x / all); this.eddies = E; const { to, speed } = this.day; this.drift = [speed * cos(to), speed * sin(to)];
    /* 눈사태가 일으키는 바람(surge.js) */ this.surge = null; this.wind = (x, y, z) => this.surge?.on ? this.surge.push(this.at(x, y, z), x, y, z) : this.at(x, y, z);
  }
  /* 바람을 푸는 상자 위의 하늘. 거기에는 산이 없으므로 그날의 하늘(almanac.js 의 veil)이 고르게 펼쳐진다. 구름이 있는 데까지만, 높아도 end 까지만 본다 */ vault(veil, end) { const y = this.box.y0 + this.box.hy * 39.5; let top = y; for (let z = y; z < end; z += 50) if (veil(z)[0] > .05) top = min(end, z + 50); const step = (top - y) / (LOFT - 1) || 1; this.roof = top; this.loft = { y, step, d: Array.from({ length: LOFT }, (_, i) => veil(y + i * step)) }; }
  /* 앞으로 필요한 장면. 푸는 쪽에 이만큼 앞서 풀어 두라고 한다 */ get want() { return floor(this.t / STEP) + 3; }
  put(n, s, g, w) { this.shots.set(n, s); if (g) this.gpu.set(n, g); if (w) this.wet.set(n, w); }
  /* 푸는 쪽이 보낸 것: [장면 번호, 장면] 또는 [null, 푼 만큼] */ hear([n, s, , g, w]) { if (n === 'draft') { if (!this.ready) { this.draft = { s, big: 2 }; this.beat++; } return; } const had = this.ready; if (n === null) this.done = max(this.done, s); else this.put(n, s, g, w); if (this.ready) { this.done = 1; if (!had) { this.draft = null; this.beat++; } } }
  /* 앞의 바람을 새 바람이 올 때까지 대신 읽는다 */ lend(o) { if (o.draft || o.ready) this.draft = o.ready ? { s: o.shots.get(floor(o.t / STEP)), big: 1 } : o.draft; this.grow = o.grow; }
  /* 어림으로라도 읽을 바람이 있는가 */ get felt() { return this.ready || !!this.draft; }
  /* 기다렸다가 여는 곳에서는 처음부터 다 분다 */ open() { this.grow = 1; }
  /* 돌풍의 결을 뺀, 다 불 때의 바람. 아직 열지 않은 산에서 묻는다 */ full(x, y, z) { const g = this.grow; this.grow = 1; const w = [...this.at(x, y, z, false)]; this.grow = g; return w; }
  /* 한자리에 서 있는 것이 겪는 물결: 지금의 위상과, 바뀌는 빠르기 */ waves(x, y, z) { const T = this.t, px = x - this.drift[0] * T, pz = z - this.drift[1] * T; return this.eddies.map(e => ({ a: e.a, w: e.w - e.k[0] * this.drift[0] - e.k[2] * this.drift[1], p: e.k[0] * px + e.k[1] * y + e.k[2] * pz + e.w * T + e.p })); }
  get ready() { return this.shots.has(floor(this.t / STEP)) && this.shots.has(floor(this.t / STEP) + 1); }
  run(dt) { this.surge?.step(dt, (x, y, z) => this.at(x, y, z)); /* 어림한 바람에서는 시간이 흐르지 않는다 */ if (!this.ready) return; /* 첫 바람은 2초에 걸쳐 든다 */ this.grow = min(1, this.grow + dt / 2); const was = floor(this.t / STEP), t = this.t + dt, n = floor(t / STEP); if (n !== was && !this.shots.has(n + 1)) return; this.t = t; if (n !== was) for (const k of this.shots.keys()) if (k < n) { this.shots.delete(k); this.gpu.delete(k); this.wet.delete(k); } }
  /* 둘레보다 얼마나 더운가(도) */ warm(x, y, z) { return this.ready ? this.read(x, y, z, [0, 0, 0, 0, 0])[4] * this.grow : 0; }
  /* 두 장면 사이, 여덟 칸 사이의 값 */
  read(x, y, z, o) {
    const { y0 } = this.box, d = this.ready ? null : this.draft, g = d ? d.big : 1, HX = this.box.hx * g, HY = this.box.hy * g, A = NX / g + 2, SZ = A, SY = A * (NZ / g + 2), n = floor(this.t / STEP), f = this.t / STEP - n, a = d ? d.s : this.shots.get(n), b = d ? d.s : this.shots.get(n + 1), X = clamp(x / HX + NX / g / 2 + .5, 0, A - 1.001), Y = clamp((y - y0) / HY + .5, 0, NY / g - .001), Z = clamp(z / HX + NZ / g / 2 + .5, 0, NZ / g + .999), i = X | 0, j = Y | 0, k = Z | 0, fx = X - i, fy = Y - j, fz = Z - k, m = (i + SZ * k + SY * j) * WAY;
    for (let c = 0; c < 8; c++) { const w = (c & 1 ? fx : 1 - fx) * (c & 2 ? fz : 1 - fz) * (c & 4 ? fy : 1 - fy); if (!w) continue; const q = m + ((c & 1) + (c & 2 ? SZ : 0) + (c & 4 ? SY : 0)) * WAY; for (let l = 0; l < WAY; l++) o[l] += w * (a[q + l] * (1 - f) + b[q + l] * f); } return o;
  }
  /* 그 자리 공기 속의 물: [가리는 정도 1/km, 비 g/m³, 눈 g/m³, 드는 햇빛 0~1] */
  water(x, y, z, o = [0, 0, 0, 0]) {
    o[0] = o[1] = o[2] = 0; o[3] = 1; if (y > this.roof) return o; const n = floor(this.t / STEP), f = this.t / STEP - n, a = this.wet.get(n), b = this.wet.get(n + 1); if (!a || !b) return o; const { hx, hy, y0 } = this.box, A = NX + 2, SY = A * (NZ + 2), X = clamp(x / hx + NX / 2 + .5, 0, A - 1.001), Y = clamp((y - y0) / hy + .5, 0, NY - .001), Z = clamp(z / hx + NZ / 2 + .5, 0, NZ + .999), i = X | 0, j = Y | 0, k = Z | 0, fx = X - i, fy = Y - j, fz = Z - k, m = (i + A * k + SY * j) * 4; o[3] = 0;
    for (let c = 0; c < 8; c++) { const w = (c & 1 ? fx : 1 - fx) * (c & 2 ? fz : 1 - fz) * (c & 4 ? fy : 1 - fy), q = m + ((c & 1) + (c & 2 ? A : 0) + (c & 4 ? SY : 0)) * 4; if (w) for (let l = 0; l < 4; l++) o[l] += w * (whole(a[q + l]) * (1 - f) + whole(b[q + l]) * f); } /* 상자 위 */ const L = this.loft, up = L ? (y - L.y) / L.step : 0; if (up > 0) { const i = min(LOFT - 2, up | 0), g = min(1, up - i), m = min(1, up); for (let l = 0; l < 4; l++) o[l] += (L.d[i][l] * (1 - g) + L.d[i + 1][l] * g - o[l]) * m; } return o;
  }
  /* 칸보다 작은 소용돌이를 뺀 고른 바람과, 그 자리의 거친 정도 */
  mean(x, y, z) {
    const o = this.read(x, y, z, [0, 0, 0, 0, 0]); let rough = o[3]; const w = this.g.wood?.(x, z) || 0, hc = w ? this.g.canopy(x, z) : 0, top = lid(w, hc);
    /* 땅에 가까울수록 느리고, 땅을 뚫지 않고 비탈을 따라 흐른다. 쓸리며 생기는 거친 결은 세기의 7분의 1쯤 */
    const h = max(0, y - this.g.height(x, z, y)); if (h < top) { /* 물 위에서는 바닥이 아니라 겉면을 따라 흐른다 */ const N = (this.g.deep ? this.g.face(x, z, [0, 0, 0], 12) : this.g.normal(x, z, [0, 0, 0], 12, y)), d = (o[0] * N[0] + o[1] * N[1] + o[2] * N[2]) * (1 - h / top), s = rubbed(h, w, hc); rough = hypot(rough * s, rolled(h, w, hc) * hypot(o[0], o[1], o[2])); for (let l = 0; l < 3; l++) o[l] = (o[l] - d * N[l]) * s; } o[3] = rough; return o;
  }
  at(x, y, z, small = true) {
    if (!this.felt) return [0, 0, 0]; const all = this.mean(x, y, z), o = [all[0], all[1], all[2]], rough = all[3];
    if (small) { const T = this.t, px = x - this.drift[0] * T, pz = z - this.drift[1] * T; for (const e of this.eddies) { const s = rough * sin(e.k[0] * px + e.k[1] * y + e.k[2] * pz + e.w * T + e.p); o[0] += e.a[0] * s; o[1] += e.a[1] * s; o[2] += e.a[2] * s; } } for (let l = 0; l < 3; l++) o[l] *= this.grow; return o;
  }
}
