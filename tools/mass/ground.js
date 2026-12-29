/* 땅에 묻는 말은 게임과 같다. 다만 한 자리에 바닥이 여럿일 수 있어, 어느 높이에서 내려다보는지(from)를 함께 묻는다. 막는 땅과 보이는 땅이 같은 바위다 */
import { Rock, nature } from './rock.js'; const { min, max, floor, hypot } = Math; export const HOME = globalThis.SPOT ?? { x: 0, z: 0, yaw: 0 };
export class Ground {
  constructor(P) { this.P = P; this.rock = new Rock(P); this.half = 3000; this.n = 420; this.cell = 2 * this.half / this.n; }
  /* 지도에 쓰는 위에서 본 높이 */ get near() { if (!this.map) { const { n, cell, half } = this, H = this.map = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = this.bed((i + .5) * cell - half, (j + .5) * cell - half); } return this.map; }
  inside() { return true; }
  f(x, y, z) { return this.rock.at(x, y, z, 0); }
  /* from 에서 아래로 처음 만나는 겉. 바위 속에서 물으면 위로 가장 가까운 겉 */
  bed(x, z, from = 1e9) { const R = this.rock, r = R.roof(x, z); let y = min(from, r), f = R.at(x, y, z, 0); if (f < 0) { let hi = y; for (let i = 0; i < 60 && f < 0; i++) { hi += max(.05, -f * 1.05); f = R.at(x, hi, z, 0); } return this.root(x, z, y, hi); } for (let i = 0; i < 400; i++) { const s = max(.04, min(f * .6, 60)); const q = y - s, g = R.at(x, q, z, 0); if (g < 0) return this.root(x, z, q, y); y = q; f = g; if (y < -200) return -200; } return y; }
  root(x, z, lo, hi) { for (let i = 0; i < 40 && hi - lo > 1e-4; i++) { const m = (lo + hi) / 2; if (this.rock.at(x, m, z, 0) < 0) lo = m; else hi = m; } return hi; }
  height(x, z, from) { return max(0, this.bed(x, z, from)); }
  wet(x, z, from) { return this.bed(x, z, from) < 0; }
  /* 겉의 방향. y 를 주면 그 높이에서, 안 주면 위에서 본 겉에서 */
  normal(x, z, o = [0, 0, 0], e = 1.5, y = this.bed(x, z)) { const R = this.rock, a = R.at(x + e, y, z, 0) - R.at(x - e, y, z, 0), b = R.at(x, y + e, z, 0) - R.at(x, y - e, z, 0), c = R.at(x, y, z + e, 0) - R.at(x, y, z - e, 0), n = hypot(a, b, c) || 1; o[0] = a / n; o[1] = b / n; o[2] = c / n; return o; }
  /* 겉까지의 거리만큼씩 나아가므로 얇은 벽도 건너뛰지 않는다 */
  sweep(p, d, solid) { const R = this.rock, L = hypot(d[0], d[1], d[2]); if (L < 1e-9) return R.at(p[0], p[1], p[2], 0) < 0 ? 0 : -1; let t = 0, was = 0; const sea = !solid && d[1] < 0 ? max(0, -p[1] / d[1]) : 2; for (let i = 0; i < 4000; i++) { const T = min(t, L), k = T / L, f = R.at(p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k, 0); if (f < 0) { let a = was / L, b = k; if (!T) return sea < 0 ? sea : 0; for (let e = 0; e < 14; e++) { const m = (a + b) / 2; if (R.at(p[0] + d[0] * m, p[1] + d[1] * m, p[2] + d[2] * m, 0) < 0) b = m; else a = m; } return min(b, sea); } if (T >= L) break; was = T; t = T + max(.05, f * .6); } return sea <= 1 ? sea : -1; }
}
export { nature };
