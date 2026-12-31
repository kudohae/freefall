/* 겨누는 쪽(마우스), 가는 쪽(몸의 속도), 보는 쪽(눈)은 저마다 다르다. 여기서는 셈만 하고, 그리는 것은 reticle.js 가 한다 */
import { MASS } from './body.js';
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
/* 지금 가는 쪽으로 곧게 그으면 T초 안에 어느 땅에 닿는가. 닿는 자리와 걸리는 시간을 준다.
   지금 받는 힘까지 풀어 휜 길을 그으면 더 맞을 것 같지만 아니다. 팔을 조금만 움직여도 힘이 바뀌어 먼 끝이 크게 튄다.
   살짝 조종하며 급강하할 때 견준 값: 12초를 휘어 풀면 초당 15도 흔들리고 24% 빗나가고, 곧게 그으면 5도와 7% 다 */
const LEAP = .2;
export function reach(x, v, g, T) { const d = v.map(c => c * LEAP), p = [...x]; for (let n = 0; n * LEAP < T; n++) { const t = g.sweep(p, d); if (t >= 0) return { x: p.map((c, i) => c + d[i] * t), t: (n + t) * LEAP }; for (let i = 0; i < 3; i++) p[i] += d[i]; } return null; }
