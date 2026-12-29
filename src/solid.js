/* 덩어리와, 덩어리가 놓인 곳. 벽, 틈, 구멍, 기둥, 건물, 비탈이 모두 "구멍 뚫린 도형을 밀어 낸 것" 하나다. 그리는 면과 부딪히는 면이 같은 도형에서 나온다.
   몸이 땅에 묻는 것은 셋이다: 가장 가까운 면까지의 거리와 그 면이 보는 쪽(gap), 가는 길에 닿는 곳(sweep), 내 높이에서 내려다본 바닥(bed) */
const { hypot, abs, min, max, sin, cos, PI, sqrt } = Math, FAR = 1e9;
export class Solid {
  /* at: 도형의 원점, U V W: 도형의 가로, 세로, 밀어 낸 쪽, shape: 바깥 테두리, holes: 뚫린 테두리, deep: 두께(원점을 가운데로), pad: 겉에 댄 푹신한 것 { deep 두께, firm 한 곳이 버티는 힘(N) } */
  constructor({ at, U, V, W, shape, holes = [], deep, pad = null }) { Object.assign(this, { at, U, V, W, pad, half: deep / 2, /* 바깥 테두리는 왼쪽으로, 구멍은 오른쪽으로 돈다. 그러면 테두리의 오른쪽이 늘 바깥이다 */ loops: [shape, ...holes].map((l, i) => (l.reduce((s, [u, v], k) => s + u * l[(k + 1) % l.length][1] - v * l[(k + 1) % l.length][0], 0) > 0) === !i ? l : [...l].reverse()) }); const P = shape.flatMap(([u, v]) => [this.out([u, v, -deep / 2]), this.out([u, v, deep / 2])]); this.lo = [0, 1, 2].map(i => min(...P.map(p => p[i]))); this.hi = [0, 1, 2].map(i => max(...P.map(p => p[i]))); }
  out([u, v, w]) { const { at, U, V, W } = this; return [0, 1, 2].map(i => at[i] + U[i] * u + V[i] * v + W[i] * w); }
  /* 도형 안에서: 테두리까지의 거리(안쪽은 음수)와 그 쪽 */
  flat(u, v) { let best = FAR, a = 1, b = 0, inside = false, on = false; for (const L of this.loops) for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const x = L[j][0], y = L[j][1], ex = L[i][0] - x, ey = L[i][1] - y, t = min(1, max(0, ((u - x) * ex + (v - y) * ey) / (ex * ex + ey * ey))), dx = u - x - ex * t, dy = v - y - ey * t, q = dx * dx + dy * dy; if (q < best) { best = q; if (q > 1e-18) { a = dx; b = dy; } else { a = ey; b = -ex; } on = q <= 1e-18; } if ((y > v) !== (y + ey > v) && u < x + ex * (v - y) / ey) inside = !inside; } const d = sqrt(best), l = (inside && !on ? -1 : 1) / (hypot(a, b) || 1); return [inside ? -d : d, a * l, b * l]; }
  /* 겉면까지의 거리. 속이면 음수. n 에 그 면이 보는 쪽을 적는다 */
  gap(p, n) { const { at, U, V, W, half } = this, x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2], w = x * W[0] + y * W[1] + z * W[2], [d, a, b] = this.flat(x * U[0] + y * U[1] + z * U[2], x * V[0] + y * V[1] + z * V[2]), e = abs(w) - half, s = w < 0 ? -1 : 1; let k = 1, c = 0, r = d; if (d > 0 && e > 0) { r = hypot(d, e); k = d / r; c = e / r * s; } else if (e > d) { r = e; k = 0; c = s; } for (let i = 0; i < 3; i++) n[i] = (U[i] * a + V[i] * b) * k + W[i] * c; return r; }
  /* 감싼 상자까지의 거리. 이보다 가까울 수는 없다 */
  least(p) { const { lo, hi } = this; return hypot(max(lo[0] - p[0], 0, p[0] - hi[0]), max(lo[1] - p[1], 0, p[1] - hi[1]), max(lo[2] - p[2], 0, p[2] - hi[2])); }
  /* (x, z)를 지나는 곧은 줄에서, y 아래로 처음 만나는 윗면. 속에 있으면 그 덩어리의 윗면. 없으면 -FAR */
  top(x, z, y) { const { lo, hi, at, U, V, W, half } = this; if (x < lo[0] || x > hi[0] || z < lo[2] || z > hi[2] || y < lo[1]) return -FAR; const X = x - at[0], Z = z - at[2], u = X * U[0] + Z * U[2] - at[1] * U[1], v = X * V[0] + Z * V[2] - at[1] * V[1], w = X * W[0] + Z * W[2] - at[1] * W[1]; let a = -FAR, b = FAR; if (abs(W[1]) > 1e-9) { const p = (-half - w) / W[1], q = (half - w) / W[1]; a = min(p, q); b = max(p, q); } else if (abs(w) > half) return -FAR; const T = []; if (hypot(U[1], V[1]) < 1e-9) { if (this.flat(u, v)[0] > 0) return -FAR; T.push(-FAR, FAR); } else { for (const L of this.loops) for (let i = 0, j = L.length - 1; i < L.length; j = i++) { /* 줄을 도형에 비춘 것과 테두리가 만나는 높이 */ const [x0, y0] = L[j], [x1, y1] = L[i], s0 = (x0 - u) * V[1] - (y0 - v) * U[1], s1 = (x1 - u) * V[1] - (y1 - v) * U[1]; if ((s0 > 0) === (s1 > 0)) continue; const k = s0 / (s0 - s1), l = U[1] * U[1] + V[1] * V[1]; T.push(((x0 + (x1 - x0) * k - u) * U[1] + (y0 + (y1 - y0) * k - v) * V[1]) / l); } T.sort((p, q) => p - q); } let best = -FAR; for (let i = 0; i + 1 < T.length; i += 2) { const p = max(a, T[i]), q = min(b, T[i + 1]); if (q > p && p <= y) best = q; } return best; }
}
/* 바닥 하나가 끝없이 평평한 땅 */
export const plain = y => ({ bed: () => y, height: () => y, wet: () => false, inside: () => false, normal: (x, z, o = [0, 0, 0]) => { o[0] = o[2] = 0; o[1] = 1; return o; }, gap: (p, n) => { n[0] = n[2] = 0; n[1] = 1; return p[1] - y; }, clear: (p, n) => { n[0] = n[2] = 0; n[1] = 1; return p[1] - y; }, sweep: (p, d) => p[1] < y ? 0 : p[1] + d[1] < y ? (p[1] - y) / -d[1] : -1 });
/* 땅 위에 덩어리들이 놓인 곳. 땅과 똑같은 질문에 답한다 */
export class Place {
  constructor(base, solids) { this.base = base; this.solids = solids; this.soft = solids.filter(s => s.pad); this.m = [0, 0, 0]; }
  /* 둘레 r 인 것이 푹신한 데 묻혔으면 그 버티는 힘, 아니면 0. n 은 미는 쪽 */ pad(p, r, n) { for (const s of this.soft) if (s.least(p) < s.pad.deep + r && s.gap(p, n) < s.pad.deep + r) return s.pad.firm; return 0; }
  bed(x, z, y = FAR) { let h = this.base.bed(x, z, y); for (const s of this.solids) h = max(h, s.top(x, z, y)); return h; }
  height(x, z, y = FAR) { return max(this.base.height(x, z), this.bed(x, z, y)); }
  wet(x, z) { return this.base.wet(x, z); }
  inside() { return false; }
  gap(p, n, e, water) { return this.least(p, n, this.base.gap(p, n, e, water)); }
  clear(p, n) { return this.least(p, n, this.base.clear(p, n)); }
  /* 이미 d 만큼 가까운 것이 있을 때, 그보다 가까운 덩어리 */ least(p, n, d) { const { m } = this; for (const s of this.solids) if (s.least(p) < max(d, 1e-9)) { const k = s.gap(p, m); if (k < d) { d = k; n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; } } return d; }
  normal(x, z, o = [0, 0, 0], e = 1.5, y = FAR) { const h = this.bed(x, z, y); if (h === this.base.bed(x, z, y)) return this.base.normal(x, z, o, e); this.gap([x, h, z], o); return o; }
  /* 거리만큼은 안심하고 나아갈 수 있다. 그렇게 다가가며 닿는 곳을 찾는다 */
  sweep(p, d, solid) { let t = this.base.sweep(p, d, solid), hit = t < 0 ? 1 : t; const L = hypot(d[0], d[1], d[2]), n = this.m, q = [0, 0, 0]; for (const s of this.solids) { if (s.least(p) > L * hit) continue; for (let k = 0, i = 0; i < 80; i++) { q[0] = p[0] + d[0] * k; q[1] = p[1] + d[1] * k; q[2] = p[2] + d[2] * k; const r = s.gap(q, n); if (r < 1e-4) { hit = t = k; break; } k += r / (L || 1); if (k >= hit) break; } } return t; }
}
/* 도형 짓기. 벽은 세워서 옆으로 밀고, 탑은 바닥 모양을 위로 민다. yaw 0 이면 벽은 남북을 가로막는다 */
export const wall = ({ x, y = 0, z, yaw = 0, ...o }) => new Solid({ at: [x, y, z], U: [cos(yaw), 0, -sin(yaw)], V: [0, 1, 0], W: [sin(yaw), 0, cos(yaw)], ...o });
export const tower = ({ x, y = 0, z, yaw = 0, high, ...o }) => new Solid({ at: [x, y + high / 2, z], U: [cos(yaw), 0, -sin(yaw)], V: [-sin(yaw), 0, -cos(yaw)], W: [0, 1, 0], deep: high, ...o });
export const box = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
export const ring = (u, v, r, n = 16) => Array.from({ length: n }, (_, i) => [u + r * cos(i / n * 2 * PI), v + r * sin(i / n * 2 * PI)]);
