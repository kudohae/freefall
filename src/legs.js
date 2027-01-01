/* 땅이 몸에 하는 일. 다리는 발이 닿는 땅을, 낼 수 있는 힘만큼, 미끄러지지 않을 만큼만 민다.
   서기, 달리기, 뛰기, 착지, 끝에서 떨어지기가 모두 이 한 힘에서 나온다. 두 발이 번갈아 디디는 힘은 평균으로 본다 */
import { G, NQ, LO, HI, LIMB } from './body.js';
const { hypot, sqrt, sin, cos, min, max, abs, PI, floor } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 엉덩이에서 발목까지 가장 길 때, 발바닥 두께, 발끝으로 섰을 때, 몸 좌표에서 엉덩이의 자리 */
const SHIN = .845, SOLE = .07, TOE = .18, HIP = -.52;
export const REACH = SHIN + TOE, STAND = .9;
const WALK = 2.6, RUN = 6.8, JUMP = 3.1, GRIP = 1;
/* 다리 힘(N). 근육은 늘어나며 버틸 때 가장 세고, 빨리 뻗을수록 약하다 */
const HOLD = 5000, PRESS = 3600, QUICK = 7, /* 팔이 닿는 길이와 한 팔로 짚는 힘 */ ARM = .71, PALM = 420, power = v => v < 0 ? min(HOLD, PRESS * (1 - v)) : PRESS * max(0, 1 - v / QUICK);
/* 바로 서려는 세기, 키를 맞추려는 세기, 빠르기를 맞추려는 세기, 옆으로 미는 가장 센 가속 */
const KT = 70, DT_ = 15, KH = 14, KV = 6, SIDE = 8;
const turn = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]], back = (R, x, y, z) => [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z];

export class Legs {
  constructor() { this.F = [0, 0, 0]; this.T = [0, 0, 0]; this.hip = [0, 0, 0]; this.p = [0, 0, 0]; this.n = [0, 1, 0]; this.go = [0, 0]; this.hands = [0, 0]; this.lift = 0; this.tall = STAND; this.stride = 0; this.touch = false; this.leap = false; this.was = 0; this.step = 0; /* 발끝을 편 정도 */ this.toe = 0; this.q = new Float64Array(NQ); this.beat = { was: new Float64Array(NQ), dq: new Float64Array(NQ) }; }
  /* 지금 자세에서 발이 이 땅에 닿는가. 엎드린 채로는 뒤쪽 땅을 디딜 수 없다 */
  can(R, g, x, z) { const H = this.hip, dx = x - H[0], dy = g.bed(x, z, H[1]) - H[1], dz = z - H[2], L = hypot(dx, dy, dz); if (L > REACH || L < .2) return false; const k = (L - clamp(L - SHIN, SOLE, TOE)) / L, [a, b, c] = back(R, dx * k, dy * k, dz * k); return abs(a) < HI[8] + .09 && b < HI[9] && c > LO[10] && c < HI[10]; }
  /* 디딜 수 있는 곳 가운데 (X, Z)에 가장 가까운 곳 */
  find(R, g, X, Z) { if (this.can(R, g, X, Z)) return [X, Z]; const H = this.hip; let best = null, far = 1e9; for (let r = 0; r < .75; r += .12) for (let i = 0; i < (r ? 16 : 1); i++) { const x = H[0] + r * cos(i * PI / 8), z = H[2] + r * sin(i * PI / 8), l = hypot(x - X, z - Z); if (l < far && this.can(R, g, x, z)) { far = l; best = [x, z]; } } return best && this.toward(R, g, best, X, Z); }
  toward(R, g, a, x, z) { if (this.can(R, g, x, z)) return [x, z]; let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (this.can(R, g, a[0] + (x - a[0]) * m, a[1] + (z - a[1]) * m)) lo = m; else hi = m; } return [a[0] + (x - a[0]) * lo, a[1] + (z - a[1]) * lo]; }
  /* 발이 닿는 땅이 있는지 먼저 본다 */
  feel(b, g) { const { R, x, f0: f } = b, h = turn(R, [-f.com[0], HIP - f.com[1], -f.com[2]]); for (let i = 0; i < 3; i++) this.hip[i] = x[i] + h[i]; const p = g ? this.find(R, g, this.hip[0], this.hip[2]) : null; this.touch = !!p; if (p) { this.at = p; this.p = [p[0], g.bed(p[0], p[1], this.hip[1]), p[1]]; g.normal(p[0], p[1], this.n, .25, this.hip[1]); } return this.touch; }
  /* 가고 싶은 빠르기. 오르막은 느리다 */
  aim(I) { /* 정한 무릎만큼 낮게 선다. 한 다리만 굽히면 다른 다리가 버틴다 */ const { LF, RF } = I.set; this.tall = min(STAND, SOLE + .8415 * max(LF ? LF.far : 1, RF ? RF.far : 1)); const s = sin(I.yaw), c = cos(I.yaw), k = (I.fwd < 0 ? .7 : 1) * (I.small ? RUN : WALK) / max(1, hypot(I.fwd, I.side)), x = (-s * I.fwd + c * I.side) * k, z = (-c * I.fwd - s * I.side) * k, n = this.n, up = max(0, -(n[0] * x + n[2] * z) / (hypot(x, z) || 1)), slow = this.touch ? 1 - .75 * up : 1; this.go[0] = x * slow; this.go[1] = z * slow; }
  /* 다리가 땅을 밀어 얻는 힘 F 와 무게중심 둘레의 돌림힘 T(세상 좌표). want: 바라는 회전 가속을 내는 돌림힘 */
  push(b, g, I, want) { this.F.fill(0); this.T.fill(0); this.hands[0] = this.hands[1] = this.lift = 0; if (!g) return; this.feet(b, g, I, want); this.arms(b, g, want); }
  /* 발만으로 모자란 돌림힘과 드는 힘을, 땅에 닿는 손으로 짚는다. 엎어진 몸은 이렇게 일어난다 */
  arms(b, g, want) {
    const { F, T, hands: A } = this, { R, x, v, f0: f } = b, lift = max(0, this.lift - F[1]) / 2; for (let i = 0; i < 2; i++) { const j = 9 + i * 9, r = turn(R, [f.a[j] - f.com[0], f.a[j + 1] - f.com[1], f.a[j + 2] - f.com[2]]), h = x[1] + r[1] - g.bed(x[0] + r[0], x[2] + r[2], x[1] + r[1]); if (h > ARM || h < 0) continue; const l = r[0] * r[0] + r[2] * r[2] + .01, N = clamp(lift + ((want[2] - T[2]) * r[0] - (want[0] - T[0]) * r[2]) / l * .6, 0, PALM * clamp(1 - v[1] / 2, 0, 1)); A[i] = N; F[1] += N; T[0] -= r[2] * N; T[2] += r[0] * N; }
  }
  feet(b, g, I, want) {
    const { F, T, hip: H, n } = this, { R, x, v, m: MASS } = b; if (I.big && !this.was) this.leap = true; this.was = I.big; if (!this.touch) { this.leap = false; return; }
    const rise = -(n[0] * v[0] + n[2] * v[2]) / n[1], h = H[1] - this.p[1], vy = v[1] - rise; /* 일어설 때는 발이 땅을 놓치지 않을 만큼만 빠르게 */ const up = this.tall - h; let N = MASS * (G + 2 * KH * (min(KH / 2 * up, sqrt(G * max(0, up))) - vy));
    /* 뛰기: 남은 길이로 모자라면 먼저 굽혀 길이를 벌고, 넉넉해지면 끝까지 민다 */
    if (this.leap) { const a = PRESS * (1 - JUMP / 2 / QUICK) / MASS - G; if (vy >= JUMP) { this.leap = false; N = 0; } else N = vy > 0 || vy * vy / 2 + a * (REACH - h) >= JUMP * JUMP / 2 ? HOLD : 0; }
    N = clamp(N, 0, power(vy)); this.lift = N; if (N < 1) return;
    let ax = (this.go[0] - v[0]) * KV, az = (this.go[1] - v[2]) * KV; const al = hypot(ax, az), k = al > 8 ? 8 / al : 1; let fx = MASS * ax * k, fz = MASS * az * k; const d = x[1] - this.p[1];
    /* 넘어지지 않으려면 어디를 디뎌야 하는가. 발이 닿지 않으면 닿는 데까지만 디디고, 미는 방향을 바꾼다 */
    const c = this.at = this.find(R, g, x[0] + (want[2] - d * fx) / N, x[2] - (d * fz + want[0]) / N) || this.at, rx = c[0] - x[0], rz = c[1] - x[2], y = g.bed(c[0], c[1], H[1]), e = x[1] - y; this.p = [c[0], y, c[1]]; g.normal(c[0], c[1], n, .25, H[1]);
    /* 옆으로 미는 힘으로 다 채울 수 없으면, 모자란 돌림힘이 줄어드는 만큼 더 세게 또는 살살 디딘다 */
    const top = MASS * SIDE, off = m => hypot(want[2] - rx * m, -want[0] - rz * m) / e; if (off(N) > top) { const to = clamp((want[2] * rx - want[0] * rz) / (rx * rx + rz * rz + 1e-6), 0, power(vy)); let lo = 0, hi = 1; if (off(to) < top) for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (off(N + (to - N) * m) > top) lo = m; else hi = m; } N += (to - N) * hi; }
    const l = max(1, off(N) / top); fx = (want[2] - rx * N) / e / l; fz = (-rz * N - want[0]) / e / l;
    /* 땅은 밀기만 하고, 마찰보다 세게는 붙잡지 못한다 */ const on = fx * n[0] + N * n[1] + fz * n[2]; if (on <= 0) return; let tx = fx - on * n[0], ty = N - on * n[1], tz = fz - on * n[2]; const t = hypot(tx, ty, tz), hold = GRIP * (g.grip?.(c[0], c[1]) ?? 1), s = t > hold * on ? hold * on / t : 1; F[0] = on * n[0] + tx * s; F[1] = on * n[1] + ty * s; F[2] = on * n[2] + tz * s;
    T[0] = -e * F[2] - rz * F[1]; T[2] = rx * F[1] + e * F[0]; T[1] = rz * F[0] - rx * F[2] + clamp(want[1], -.12 * on, .12 * on);
  }
  /* 땅을 디딜 때의 자세. 발은 앞뒤로 번갈아, 팔은 반대로 */
  pose(b, dt) {
    this.toe = this.touch ? clamp((this.hip[1] - this.p[1] - SHIN - SOLE) / (TOE - SOLE), 0, 1) * .85 : .3;
    const { q: T, hip: H, n, p } = this, { R, v } = b, sp = hypot(v[0], v[2]), o = this.stride; if (this.touch) { this.stride = sp > .3 ? o + dt * (sp < 3.2 ? 2.4 + sp * 1.5 : 7 + sp * .55) : 0; if (this.stride && floor(o / PI) !== floor(this.stride / PI)) this.step = sp; }
    const a = this.stride, r = clamp((sp - 2.6) / 4, 0, 1), k = clamp(sp / 2, 0, 1), ux = sp > .1 ? v[0] / sp : 0, uz = sp > .1 ? v[2] / sp : 0, d = -(ux * R[2] + uz * R[8]) < -.1 ? -1 : 1; T[0] = -.12 * sin(a) * k * (1 + r); T[1] = -.05 - .1 * r;
    for (const [i, s, side] of [[LIMB.LF, 1, -1], [LIMB.RF, -1, 1]]) {
      const w = sin(a) * s, lift = max(0, cos(a) * s) * (.07 + .2 * r) * k, go = w * (.27 + .2 * r) * k; let X = ux * go + R[0] * side * .03, Z = uz * go + R[6] * side * .03, Y = -.8; if (this.touch) { X += (p[0] - H[0]) * .6; Z += (p[2] - H[2]) * .6; Y = p[1] - H[1] - (n[0] * (H[0] + X - p[0]) + n[2] * (H[2] + Z - p[2])) / n[1] + SOLE + lift; } const l = back(R, X, Y, Z); T[i] = l[0] * side; T[i + 1] = l[1]; T[i + 2] = l[2];
    }
    for (const [i, s] of [[LIMB.LH, -1], [LIMB.RH, 1]]) { const w = sin(a) * s; T[i + 2] = -.06 - d * w * (.16 + .14 * r) * k - .1 * r; T[i + 1] = -.505 + (.05 * abs(w) + .24 * r) * k; T[i] = .08 + .03 * r; }
    /* 짚는 손은 아래로 뻗는다 */ for (let i = 0; i < 2; i++) if (this.hands[i] > 20) { const l = back(R, 0, -.5, 0), C = b.f0.C, c = back(C, ...l), j = 2 + i * 3; T[j] = c[0] * (i ? 1 : -1); T[j + 1] = c[1]; T[j + 2] = c[2]; }
    /* 걸음새는 몸에 밴 리듬이라 다음에 얼마나 빨리 움직일지도 안다 */ const { was: W, dq } = this.beat, c = 1 - Math.exp(-dt / .015); for (let i = 0; i < NQ; i++) { T[i] = clamp(T[i], LO[i], HI[i]); dq[i] += ((b.stand > .5 ? clamp((T[i] - W[i]) / dt, -7, 7) : 0) - dq[i]) * c; W[i] = T[i]; } return T;
  }
}
/* 바라는 방향 Rt 로 가는 데 필요한 회전 가속(몸 좌표). spin: 몸 전체의 평균 회전(몸 좌표), twist: 팔다리를 휘둘러 골반만 평균보다 더 돌아간 각도, k: 남은 각도에 견준 빠르기
   can: 다 가서 멈출 때 낼 수 있는 가속. 주면 멈추는 동안 도는 각도까지 셈해 그만큼 천천히 돈다. slim: 그때의 관성이 지금의 몇 배인가. 작아질 몸은 그만큼 빨라지므로 천천히 떠난다 */
export const FIRM = KT / DT_;
export function balance(R, Rt, spin, k, most, twist, can = Infinity, slim = 1) {
  const m = (i, j) => R[i] * Rt[j] + R[i + 3] * Rt[j + 3] + R[i + 6] * Rt[j + 6], ang = Math.acos(clamp((m(0, 0) + m(1, 1) + m(2, 2) - 1) / 2, -1, 1)); let e = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)]; const l = hypot(...e), s = l > 1e-6 ? min(ang, most) / l : 0; k = 2 * slim / (1 / k + sqrt(1 / k / k + 2 * min(ang, most) / can)); return e.map((x, i) => DT_ * (k * (x * s + twist[i]) - spin[i]));
}
/* 몸의 다른 곳이 땅에 닿을 때. 몸통은 단단히 막히고, 팔다리는 근육만큼만 버틴다. 닿을 곳을 미리 보므로 아무리 빨라도 뚫지 않는다 */
const HARD = 1e9, SPOTS = [[0, 1, .1, HARD], [0, 0, .08, HARD], [1, 1, .1, HARD], [1, 0, .1, HARD], [2, 0, .1, HARD], ...[3, 6].flatMap(i => [[i, 0, .06, HARD], [i, 1, .04, 1], [i + 1, 1, .04, 1], [i + 2, 1, .02, 1]]), ...[9, 12].flatMap(i => [[i, 0, .08, HARD], [i, 1, .05, 2], [i + 1, 1, .04, 2]])], RUB = .4;
export function contacts(b, g, dt, f, arm, leg) {
  const { x, v, R, w, m: MASS } = b, P = b.knock, W = turn(R, w), list = [], rub = g.rub?.(x[0], x[2]) ?? RUB; P.fill(0); for (const [i, end, rad, cap] of SPOTS) { /* 디디는 발은 다리의 힘이 이미 맡고 있다 */ if (b.legs.touch && (i === 10 || i === 13)) continue;
    const o = end ? f.b : f.a, r = turn(R, [o[i * 3] - f.com[0], o[i * 3 + 1] - f.com[1], o[i * 3 + 2] - f.com[2]]), p = [x[0] + r[0], x[1] + r[1], x[2] + r[2]], V = [v[0] + W[1] * r[2] - W[2] * r[1], v[1] + W[2] * r[0] - W[0] * r[2], v[2] + W[0] * r[1] - W[1] * r[0]], n = [0, 0, 0], far = g.gap(p, n), m = [0, 0, 0], firm = g.pad?.(p, rad, m, V, dt); let gap, /* 닿는 자리 */ at = p; /* 푹신한 것은 정해진 힘까지만 버티며 눌린다 */ if (firm) list.push({ i, at: p, r, n: m, j: 0, t: [0, 0, 0], top: firm * dt, least: 0 });
    if (far > 0) { const d = V.map(k => k * dt), t = g.sweep(p, d, true); if (t >= 0) { at = p.map((k, i) => k + d[i] * t); g.gap(at, n); gap = max(0, -(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) * t) - rad; } } if (gap === undefined) { if (far > rad * 8) continue; gap = far - rad; if (gap > 0 && V[0] * n[0] + V[1] * n[1] + V[2] * n[2] > -gap / dt) continue; }
    list.push({ i, at, r, n, j: 0, t: [0, 0, 0], top: cap === HARD ? HARD : (cap === 1 ? arm : leg) * dt, least: gap > 0 ? -gap / dt : min(1.2, -gap * .15 / dt) });
  } if (!list.length) return false;
  const inv = b.In, spinBy = t => turn(R, turn(inv, back(R, ...t))), cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], add = (c, J) => { const d = spinBy(cross(c.r, J)), T = cross(c.r, J); for (let k = 0; k < 3; k++) { v[k] += J[k] / MASS; W[k] += d[k]; b.L[k] += T[k]; } }, soft = (c, n) => { const a = cross(spinBy(cross(c.r, n)), c.r); return 1 / (1 / MASS + a[0] * n[0] + a[1] * n[1] + a[2] * n[2]); }, vel = c => { const a = cross(W, c.r); return [v[0] + a[0], v[1] + a[1], v[2] + a[2]]; };
  for (const c of list) c.k = soft(c, c.n);
  for (let l = 0; l < 10; l++) for (const c of list) {
    let V = vel(c), vn = V[0] * c.n[0] + V[1] * c.n[1] + V[2] * c.n[2]; const j = clamp(c.j + (c.least - vn) * c.k, 0, c.top), dj = j - c.j; c.j = j; if (dj) add(c, c.n.map(k => k * dj)); if (!c.j && !hypot(...c.t)) continue;
    V = vel(c); vn = V[0] * c.n[0] + V[1] * c.n[1] + V[2] * c.n[2]; const s = V.map((k, i) => k - vn * c.n[i]), sp = hypot(...s); if (sp < 1e-6) continue; const u = s.map(k => k / sp), m = soft(c, u) * sp, t = c.t.map((k, i) => k - u[i] * m), q = hypot(...t), lim = rub * c.j, z = q > lim ? lim / q : 1, nt = t.map(k => k * z), J = nt.map((k, i) => k - c.t[i]); c.t = nt; add(c, J);
  }
  for (const c of list) if (c.j > (b.hit?.j ?? 0)) b.hit = c; for (const c of list) { const J = back(R, ...c.n.map((k, i) => (k * c.j + c.t[i]) / dt)); for (let k = 0; k < 3; k++) P[c.i * 3 + k] += J[k]; } const lw = back(R, ...W); for (let k = 0; k < 3; k++) w[k] = lw[k]; return true;
}
