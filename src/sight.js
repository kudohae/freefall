/* 겨누는 쪽(마우스), 가는 쪽(몸의 속도), 보는 쪽(눈)은 저마다 다르다. 여기서는 셈만 하고, 그리는 것은 reticle.js 가 한다 */
import { G, MASS } from './body.js';
const { sin, cos, tan, atan, atan2, hypot, exp, min, max, sqrt, PI } = Math, wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI, mix = (a, b, t) => a + (b - a) * t;
/* 위아래로는 겨누는 곳, 가는 곳, 지평선을 이 몫으로 나눠 본다 */ const AIM = .3, PATH = .5;
/* 겨누는 곳은 화면 반쪽의 이만큼 안에 머문다(위아래, 좌우) */ const TALL = .9, WIDE = .8;
/* 몸이 가는 길이 바뀔 때 눈이 따라가는 데 걸리는 시간(초) */ const LAG = .16;
/* 겨눈 쪽 a 와 가는 속도 v 사이 어디를 볼 것인가. w: 바람을 느끼는 정도. 0 이면 겨누는 쪽이 곧 보는 쪽이다. fov: 위아래 시야각(도) */
export function between(a, v, w, fov, aspect) {
  if (!w) return { yaw: a.yaw, pitch: a.pitch }; const half = fov * PI / 360, across = hypot(v[0], v[2]), d = across > .1 ? wrap(a.yaw - atan2(-v[0], -v[2])) : 0, p = atan2(v[1], max(across, 1e-6)), m = half * TALL, o = a.pitch * (1 - AIM) - p * PATH;
  /* 곧장 떨어질수록 가는 쪽의 좌우는 뜻이 없다 */ return { yaw: a.yaw - w * atan(tan(half) * aspect) * WIDE * sin(d) * cos(p), pitch: a.pitch - w * o / (1 + (o / m) ** 4) ** .25 };
}
export class Eye {
  constructor() { this.yaw = this.pitch = null; this.aim = { yaw: 0, pitch: 0 }; }
  /* 겨누는 쪽을 돌린 만큼은 곧바로 돈다. 바람에 길이 바뀐 것은 조금 늦게 따라오고, 그 사이 몸이 화면 안에서 움직인다 */
  step(a, v, w, fov, aspect, dt) { const to = between(a, v, w, fov, aspect), k = this.yaw === null || !w ? 1 : 1 - exp(-dt / (LAG * w)); if (k === 1) { this.yaw = to.yaw; this.pitch = to.pitch; } else { const was = between(this.aim, v, w, fov, aspect); this.yaw += wrap(to.yaw - was.yaw); this.pitch += to.pitch - was.pitch; this.yaw += wrap(to.yaw - this.yaw) * k; this.pitch += (to.pitch - this.pitch) * k; } this.aim.yaw = a.yaw; this.aim.pitch = a.pitch; return this; }
}
/* 몸이 바람과 줄에서 받는 힘을 몸무게로 나눈 것(m/s²). 중력은 뺀다 */
export const feel = (f, o = [0, 0, 0]) => { for (let i = 0; i < 3; i++) o[i] = (f.force[i] + f.chute.F[i]) / MASS; return o; };
/* 앞으로 갈 길. 몸이 바람을 받는 모양이 그대로라면 힘은 빠르기의 제곱을 따르고 바람과 이루는 각도는 그대로다. 그것을 T초까지 푼다.
   땅에 닿으면 그 자리와 걸리는 시간, 땅이 향한 쪽을 함께 준다. STEP 초마다 한 점 */
export const STEP = .05;
export function course(x, v, a, W, g, T) {
  const u = [0, 1, 2].map(i => v[i] - W[i]), s0 = max(hypot(...u), 1), k = a.map(c => c / s0 / s0), p = [...x], at = [[...p]]; let e = u.map(c => c / s0), hit = null, from = [...p];
  for (let n = 1; n <= Math.round(T / STEP); n++) {
    const s = hypot(...u), q = u.map((c, i) => c + (k[i] * s * s - (i === 1 ? G : 0)) * STEP), l = hypot(...q);
    /* 바람이 오는 쪽이 e 에서 f 로 돈 만큼 힘도 함께 돈다 */ if (l > 1) { const f = q.map(c => c / l), c = e[0] * f[0] + e[1] * f[1] + e[2] * f[2]; if (c > -.99) { const r = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], z = (r[0] * k[0] + r[1] * k[1] + r[2] * k[2]) / (1 + c), y = [r[1] * k[2] - r[2] * k[1], r[2] * k[0] - r[0] * k[2], r[0] * k[1] - r[1] * k[0]]; for (let i = 0; i < 3; i++) k[i] = c * k[i] + y[i] + z * r[i]; } e = f; }
    for (let i = 0; i < 3; i++) { p[i] += ((u[i] + q[i]) / 2 + W[i]) * STEP; u[i] = q[i]; } at.push([...p]);
    if (g && !(n % 4)) { const d = p.map((c, i) => c - from[i]), t = g.sweep(from, d); if (t >= 0) { const m = [0, 1, 0], o = from.map((c, i) => c + d[i] * t); g.gap(o, m, 1.5, true); hit = { x: o, t: (n - 4 + 4 * t) * STEP, n: m }; break; } from = [...p]; }
  }
  return { at, hit };
}
