/* 몸의 움직임을 초당 20번 적은 것. 고스트, 내 루트, 리더보드가 모두 이것을 쓴다. 바람은 따로 도는 일꾼이 풀어서 입력만으로는 같은 비행이 다시 나오지 않으므로, 입력이 아니라 움직임을 적는다.
   자리는 m(Float32), 나머지는 정수로 줄여 적는다. 한 장: 몸의 자리 3, 천의 자리 3 / 몸의 방향 4, 관절 14, 천의 방향 4, 부풂, 줄 둘, 옷의 부풂, 천의 상태 */
import { DT } from './flight.js'; import { NQ } from './body.js';
const { min, max, round, floor, sqrt, hypot } = Math, ONE = 32767, ANG = 32767 / Math.PI / 1.25, clamp = (x, a, b) => min(b, max(a, x));
export const HZ = 20, EVERY = round(1 / DT / HZ), WIDE = 6, FINE = NQ + 13, /* 가장 긴 녹화(초) */ LONG = 1200;
/* 3×3 틀(가로로 적은 것)과 네 수 사이 */
export function toQuat(R) { const t = R[0] + R[4] + R[8]; let q; if (t > 0) { const s = 2 * sqrt(t + 1); q = [(R[7] - R[5]) / s, (R[2] - R[6]) / s, (R[3] - R[1]) / s, s / 4]; } else if (R[0] > R[4] && R[0] > R[8]) { const s = 2 * sqrt(1 + R[0] - R[4] - R[8]); q = [s / 4, (R[1] + R[3]) / s, (R[2] + R[6]) / s, (R[7] - R[5]) / s]; } else if (R[4] > R[8]) { const s = 2 * sqrt(1 + R[4] - R[0] - R[8]); q = [(R[1] + R[3]) / s, s / 4, (R[5] + R[7]) / s, (R[2] - R[6]) / s]; } else { const s = 2 * sqrt(1 + R[8] - R[0] - R[4]); q = [(R[2] + R[6]) / s, (R[5] + R[7]) / s, s / 4, (R[3] - R[1]) / s]; } const l = hypot(...q) || 1; return q.map(v => v / l); }
export function toFrame([x, y, z, w]) { return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; }
export class Tape {
  constructor() { this.P = []; this.Q = []; this.k = 0; this.n = 0; }
  /* 적힌 길이(초) */ get t() { return max(0, this.n - 1) / HZ; } get full() { return this.t >= LONG; }
  /* 물리 한 걸음마다 부른다. 여섯 걸음에 한 번 적는다 */ step(f) { if (this.k++ % EVERY === 0 && !this.full) this.add(f); }
  add(f) { const c = f.chute, one = v => round(clamp(v, -1, 1) * ONE); this.P.push(...f.x, ...(c.out ? c.x : f.x)); this.Q.push(...toQuat(f.R).map(one), ...Array.from(f.q, v => round(clamp(v * ANG, -ONE, ONE))), ...toQuat(c.out ? c.R : f.R).map(one), one(c.fill || 0), one(c.brake?.[0] || 0), one(c.brake?.[1] || 0), one(f.puff || 0), (c.out ? 1 : 0) | (c.taut ? 2 : 0) | (c.tied ? 4 : 0)); this.n++; }
  pack() { return { n: this.n, P: new Float32Array(this.P), Q: new Int16Array(this.Q) }; }
}
/* 적은 것을 읽는다. t 초의 몸: 두 장 사이를 고르게 잇는다 */
export class Reel {
  constructor({ n, P, Q }) { if (!(n > 1) || P?.length !== n * WIDE || Q?.length !== n * FINE) throw new Error('망가진 녹화'); this.n = n; this.P = P; this.Q = Q; }
  get far() { return (this.n - 1) / HZ; }
  at(t) {
    const { P, Q, n } = this, s = clamp(t * HZ, 0, n - 1), i = min(n - 2, floor(s)), u = s - i, a = i * FINE, b = a + FINE, mix = (k, one) => (Q[a + k] + (Q[b + k] - Q[a + k]) * u) / one, pos = k => [0, 1, 2].map(j => P[i * WIDE + k + j] + (P[(i + 1) * WIDE + k + j] - P[i * WIDE + k + j]) * u);
    const turn = k => { let d = 0; for (let j = 0; j < 4; j++) d += Q[a + k + j] * Q[b + k + j]; const g = d < 0 ? -1 : 1, q = [0, 1, 2, 3].map(j => Q[a + k + j] * (1 - u) + Q[b + k + j] * g * u), l = hypot(...q) || 1; return toFrame(q.map(v => v / l)); }, e = 4 + NQ, m = Q[(u < .5 ? a : b) + FINE - 1];
    return { x: pos(0), R: turn(0), q: Float64Array.from({ length: NQ }, (_, j) => mix(4 + j, ANG)), puff: mix(e + 7, ONE), chute: { x: pos(3), R: turn(4 + NQ), fill: mix(e + 4, ONE), brake: [mix(e + 5, ONE), mix(e + 6, ONE)], out: !!(m & 1) && !!(Q[a + FINE - 1] & 1), taut: !!(m & 2), tied: !!(m & 4) } };
  }
}
