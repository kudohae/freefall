/* 관문과 착지 원 놓기. 정해 둔 조작으로 실제 물리를 날아 보고 그 길 위에 세운다. 그래서 지나갈 수 없는 관문이나 내릴 수 없는 곳은 생기지 않는다 */
import fs from 'node:fs'; import { idle, DT } from '../src/flight.js'; import { Player } from '../src/player.js'; import { HOME } from '../src/ground.js'; import { ground } from '../test/load.mjs';
const g = ground(), A = HOME, { max, min, hypot, atan2, sin, cos, PI, round } = Math;
/* plan: [언제부터(초, 발이 떨어진 뒤), 조작], pull: 마지막 관문을 지나고 낙하산을 펼 때까지(초), r: 관문, zone: 착지 원의 반지름 */
export const PLANS = [
  { name: '첫 낙하', note: 'W와 Shift로 달려 나가고, 관문을 다 지나면 F로 낙하산을 폅니다', at: A, r: 15, zone: 45, pull: .6, times: [3.5, 6, 8.5, 11, 13], plan: [[0, {}], [1.2, { fwd: 1, pitch: -.3 }]] },
  { name: '시에라그 굽이', note: '보는 쪽으로 몸이 돕니다', at: A, r: 13, zone: 35, pull: .5, times: [3.5, 5.7, 7.9, 10.1, 12.3, 14], plan: [[0, {}], [1.2, { fwd: 1, pitch: -.3 }], [4.5, { fwd: 1, pitch: -.3, dy: .75 }], [9, { fwd: 1, pitch: -.3, dy: -.1 }], [13, { fwd: 1, pitch: -.3, dy: .5 }]] },
  { name: '벽을 따라 급강하', note: '아래를 보고 W로 떨어졌다가 고개를 들어 빠져나옵니다', at: A, r: 10, zone: 25, pull: .5, times: [3.2, 5, 6.8, 8.6, 10.4, 12.2], plan: [[0, {}], [1, { fwd: 1, pitch: -1.4 }], [5.2, { fwd: 1, pitch: -.3, dy: -.35 }], [8.6, { fwd: 1, pitch: -.8, dy: .35 }], [11, { fwd: 1, pitch: -.3, dy: .1 }]] }
];
/* 손잡이는 한 번만 당긴다. land 가 있으면 그리로 날아가 내린다 */
export function pilot(L, p, I, land) {
  const t = p.on ? -1 : p.air, c = p.f.chute, x = p.f.x; let o = { fwd: 1, small: 1 }; for (const [at, q] of L.plan) if (t >= at) o = q; Object.assign(I, { fwd: 0, small: 0, pitch: 0, big: 0, side: 0 }, o, { yaw: L.at.yaw + (o.dy || 0) }); if (!land) return I;
  if (!c.out && t >= L.times.at(-1) + L.pull) p.handle(); if (!c.out) return I;
  const dx = land.p[0] - x[0], dz = land.p[2] - x[2], d = hypot(dx, dz), h = x[1] - land.p[1], to = atan2(-dx, -dz), up = x[1] - 1 - g.height(x[0], x[2]); Object.assign(I, { fwd: 0, small: 0, pitch: -.3 });
  /* 높으면 원 둘레를 돌며 낮춘다 */ I.yaw = h * 2.6 > d + 40 && h > 25 ? to + (d < 60 ? PI * .75 : PI * .42) : to; /* 땅이 가까우면 크게 돌지 않는다. 도는 동안은 빨리 떨어진다 */ if (up < 22) { const e = atan2(sin(I.yaw - c.heading), cos(I.yaw - c.heading)); I.yaw = c.heading + (Math.abs(e) > 1.2 ? 0 : max(-.35, min(.35, e))); } if (up < 3 || p.on) { I.yaw = c.heading; I.big = p.on ? 0 : 1; } return I;
}
/* 경로 끝에서 닿을 만한 곳 가운데 가장 평평한 땅 */
function flat(x, z, y) { let best = null; for (let r = 60; r < 420; r += 12) for (let a = 0; a < 2 * PI; a += 12 / r) { const X = x + r * cos(a), Z = z + r * sin(a), h = g.bed(X, Z); if (h < 4 || (y - 75 - h) * 2.1 < r) continue; let lo = 1, near = 1e9; for (let k = 0; k < 8; k++) for (const s of [12, 28]) { const u = X + s * cos(k * PI / 4), v = Z + s * sin(k * PI / 4); lo = Math.min(lo, g.normal(u, v, [0, 0, 0], 4)[1]); near = Math.min(near, g.bed(u, v)); } if (near < 1) continue; const s = lo - r / 6000; if (!best || s > best.s) best = { s, lo, p: [X, h, Z] }; } return best; }
if (process.argv[1].endsWith('levels.mjs')) {
  const out = PLANS.map(L => {
    const p = new Player(g).stand(L.at.x, L.at.z, L.at.yaw), I = idle(), gates = []; for (let i = 0; i < 9000 && !p.over && gates.length < L.times.length; i++) { p.step(pilot(L, p, I)); if (p.on) { if (gates.length) break; continue; } if (p.air >= L.times[gates.length]) { const v = p.f.v, s = hypot(...v), up = p.f.x[1] - g.height(p.f.x[0], p.f.x[2]); gates.push({ p: Array.from(p.f.x, x => +x.toFixed(2)), d: Array.from(v, x => +(x / s).toFixed(4)), r: L.r, up: round(up) }); } }
    const e = p.f.x, spot = flat(e[0], e[2], e[1]), land = { p: spot.p.map(x => +x.toFixed(2)), r: L.zone };
    const q = new Player(g).stand(L.at.x, L.at.z, L.at.yaw), J = idle(); let off = 0, i = 0; for (; i < 24000 && !q.over; i++) { q.step(pilot(L, q, J, land)); if (q.on && q.f.chute.out) break; } off = hypot(q.f.x[0] - land.p[0], q.f.x[2] - land.p[2]);
    console.log(L.name, '관문', gates.length, '/', L.times.length, '높이', gates.map(g => g.up).join(' '), '| 착지 원', land.p.map(round).join(' '), '기운 정도', (Math.acos(spot.lo) * 57.3).toFixed(0) + '도', '중심에서', off.toFixed(0) + 'm', q.over ? '다침' : '무사', q.air.toFixed(0), (i * DT).toFixed(1) + '초');
    return { name: L.name, note: L.note, at: L.at, gates: gates.map(({ up, ...g }) => g), land };
  });
  fs.writeFileSync('src/levels.js', '/* tools/levels.mjs 가 만든다 */\nexport const LEVELS = ' + JSON.stringify(out) + ';\n');
}
