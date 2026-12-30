/* 태블릿이 땅과 바람을 읽는 법. 북쪽이 -z, 동쪽이 +x 다 */
import { Rock } from './prep.js'; const { atan2, hypot, atan, PI, max, min } = Math, D = 180 / PI, turn = a => (a % 360 + 360) % 360;
/* 재는 높이(땅에서 m) */ export const LEVELS = [2, 10, 30, 60, 100, 200, 400, 700, 1000, 1500];
/* 바람이 불어오는 쪽(도, 북에서 시계 방향) */ export const from = (u, w) => turn(atan2(-u, w) * D);
/* 비탈의 기울기와 내려다보는 쪽(도) */ export function lie(g, x, z, e = 6) { const a = (g.height(x + e, z) - g.height(x - e, z)) / 2 / e, b = (g.height(x, z + e) - g.height(x, z - e)) / 2 / e; return { steep: atan(hypot(a, b)) * D, face: turn(atan2(-a, b) * D) }; }
/* 길을 n 점으로 고르게 자른다. d: 걸어온 거리, h: 땅의 높이, way: 그 자리에서 나아가는 쪽 */
export function trace(g, path, n) { const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const far = L.at(-1); let i = 0; return { far, at: Array.from({ length: n }, (_, k) => { const d = far * k / (n - 1); while (i < path.length - 2 && L[i + 1] < d) i++; const a = path[i], b = path[i + 1], l = L[i + 1] - L[i], t = l ? min(1, max(0, (d - L[i]) / l)) : 0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return { d, x, z, h: g.height(x, z), way: l ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : [1, 0], t: i + t }; }) }; }
/* 읽기 쉬운 눈금: 1, 2, 5 의 열 배수로 n 칸쯤 */ export function ticks(a, b, n = 5) { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), k = r / p, d = (k > 7 ? 10 : k > 3.2 ? 5 : k > 1.5 ? 2 : 1) * p, o = []; for (let i = Math.ceil(a / d - 1e-9); i * d <= b + 1e-9; i++) o.push(+(i * d).toFixed(6)); return o; }
/* 등고선 간격(m): 가는 선과 굵은 선. s: 1m 가 화면에서 몇 칸인가 */ export const bands = s => { const a = s < .22 ? 100 : s < .6 ? 50 : s < 1.3 ? 20 : 10; return [a, a * 5]; };
/* 지도의 보이는 부분. 가운데(x, z)와 축척 s(1m 당 화면 칸) */
export class Chart {
  constructor(box, half) { this.half = half; this.x = this.z = 0; this.s = 0; this.fit(box); }
  /* 지도가 놓일 자리가 바뀌어도 보던 곳은 그대로다 */ fit(box) { this.box = box; this.least = min(box.w, box.h) / 2 / this.half; this.most = 2; this.s = max(this.s, this.least); this.keep(); }
  keep() { const { half: h, s, box: { w, h: t } } = this, a = max(0, h - w / 2 / s), b = max(0, h - t / 2 / s); this.x = min(a, max(-a, this.x)); this.z = min(b, max(-b, this.z)); }
  world(a, b) { const { x, y, w, h } = this.box; return [this.x + (a - x - w / 2) / this.s, this.z + (b - y - h / 2) / this.s]; }
  spot(a, b) { const { x, y, w, h } = this.box; return [x + w / 2 + (a - this.x) * this.s, y + h / 2 + (b - this.z) * this.s]; }
  zoom(a, b, k) { const [x, z] = this.world(a, b); this.s = min(this.most, max(this.least, this.s * k)); const [u, w] = this.world(a, b); this.x += x - u; this.z += z - w; this.keep(); }
  pan(dx, dy) { this.x -= dx / this.s; this.z -= dy / this.s; this.keep(); }
  /* 보이는 땅 */ get rect() { const { s, box: { w, h } } = this; return { x: this.x - w / 2 / s, z: this.z - h / 2 / s, w: w / s, h: h / s }; }
}
/* 손으로 찍은 길 */
export class Route {
  constructor(path) { const ok = Array.isArray(path) && path.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)); this.path = ok ? path.map(p => [...p]) : []; }
  add(x, z) { this.path.push([x, z]); } move(i, x, z) { if (this.path[i]) this.path[i] = [x, z]; } back() { this.path.pop(); } clear() { this.path = []; }
}
/* h0 에서 떠나 이 단면의 땅에 끝까지 닿지 않으려면 드는 활공비와, 그것을 정하는 자리. 막 뛰어내린 동안(from 까지)은 아직 날지 못하므로 뺀다 */
export function need({ at }, h0, from) { let ratio = 0, where = 0; for (const { d, h } of at) { if (d < from) continue; const r = h < h0 ? d / (h0 - h) : Infinity; if (r > ratio) { ratio = r; where = d; } } return { ratio, d: where }; }
/* 그 자리에서 보는 쪽으로 d m 나아간 곳이 얼마나 아래인가 */ export function falls(g, x, z, yaw, ds) { const h = g.height(x, z); return ds.map(d => h - g.height(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d)); }
/* 손에서 가볍게 던진 돌이 닿기까지. 게임에서 던지는 돌과 같은 셈이다 */ export function stone(g, x, z, yaw, wind = null, sky) { const s = Math.sin(yaw), c = Math.cos(yaw), r = new Rock([x - s * .5, g.height(x, z) + 1.6, z - c * .5], [-s * 7, 1.5, -c * 7]); for (let i = 0; i < 2400 && !r.hit; i++) r.step(1 / 60, g, wind, sky); return r.hit; }
/* 보이는 땅을 n × n 칸으로 나누어 조금씩 읽는다. 한 바퀴를 다 읽으면 새 것으로 바꾼다. 한 칸에 [동, 위, 남, 기온, 기울기] */
export class Field {
  constructor(n) { this.n = n; this.i = 0; this.now = null; this.next = null; }
  scan(rect, read, count) { const { n } = this, same = r => r && r.x === rect.x && r.z === rect.z && r.w === rect.w && r.h === rect.h; if (!same(this.next?.rect)) { this.next = { rect: { ...rect }, v: new Float32Array(n * n * 5) }; this.i = 0; } for (let c = 0; c < count; c++) { const k = this.i++, i = k % n, j = Math.floor(k / n); this.next.v.set(read(rect.x + (i + .5) / n * rect.w, rect.z + (j + .5) / n * rect.h), k * 5); if (this.i === n * n) { this.i = 0; const old = this.now; this.now = this.next; this.next = { rect: { ...rect }, v: old?.v.length === this.now.v.length ? old.v : new Float32Array(n * n * 5) }; } } }
  /* 새로 읽게 한다 */ stale() { this.next = null; }
  /* 네 칸 사이의 값. 아직 읽은 것이 없으면 null */ at(x, z) { const { n, now } = this; if (!now) return null; const { rect: r, v } = now, a = min(n - 1.001, max(0, (x - r.x) / r.w * n - .5)), b = min(n - 1.001, max(0, (z - r.z) / r.h * n - .5)), i = Math.floor(a), j = Math.floor(b), f = a - i, q = b - j, k = (j * n + i) * 5, o = [0, 0, 0, 0, 0]; for (let l = 0; l < 5; l++) o[l] = (v[k + l] * (1 - f) + v[k + 5 + l] * f) * (1 - q) + (v[k + n * 5 + l] * (1 - f) + v[k + n * 5 + 5 + l] * f) * q; return o; }
}
/* 넘지 않는 가장 큰 1, 2, 5 의 열 배수 */ export function neatest(v) { const p = 10 ** Math.floor(Math.log10(v) + 1e-9), k = v / p + 1e-9; return (k >= 5 ? 5 : k >= 2 ? 2 : 1) * p; }
/* 보는 쪽으로 가다가 땅이 처음으로 50도보다 가파르게 꺼지는 데까지의 거리(m). most 안에 없으면 null */ export function lip(g, x, z, yaw, most = 60) { const at = d => g.height(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d); for (let d = 0; d < most; d += .5) if (at(d) - at(d + 2) > 2.4) return d; return null; }
