/* 윙슈트마다 균형이 맞는 자세를 구한다. 옷의 치수(src/wing.js)나 공기 계산을 바꾸면 다시 돌린다.
   바람이 드는 각도를 정해 두면, 그대로 나는 빠르기에서 몸이 앞뒤로 돌지 않는 손발 자리를 찾는다 */
import fs from 'node:fs'; import { pose, air, frame, spread, LIMB, NQ, MASS, SUIT, G } from '../src/body.js'; import { CUTS } from '../src/wing.js';
const { cos, sin, hypot, atan2, sqrt, PI } = Math, D = 180 / PI, p = [0, 0, 0];
/* [바람이 드는 각도, 바라는 팔 벌림, 다리 벌림] */ const WANT = { fall: [10.5, .68, .62], track: [5.5, .54, .48], wide: [11, .84, .88], back: [19, .78, .72], small: [3, .12, .12] };
const out = CUTS.map(cut => {
  const f = frame(); f.suit = f.puff = 1; f.cut = cut; const q = new Float64Array(NQ), row = {};
  const at = (v, a) => { q[1] = v[4]; for (const k in LIMB) { const i = LIMB[k], arm = i < 8; q.set(spread(v[arm ? 0 : 1], arm ? .985 : 1, v[arm ? 2 : 3], i, p), i); } pose(q, f); const r = a / D, V = 50; air(f, [0, -cos(r) * V, sin(r) * V], [0, 0, 0], 1.15); const [, y, z] = f.F, L = z * cos(r) + y * sin(r), d = z * sin(r) - y * cos(r), k = (MASS + SUIT) * G / hypot(L, d), g = atan2(d, L); return { T: f.T[0] * k, glide: L / d, on: sqrt(k) * V * cos(g) * 3.6, down: sqrt(k) * V * sin(g) * 3.6, tilt: r * D - g * D }; };
  for (const n in WANT) { const [a, arm, leg] = WANT[n], cost = v => (at(v, a).T / 6) ** 2 + 30 * ((v[0] - arm) ** 2 + (v[1] - leg) ** 2) + 25 * (v[2] ** 2 + v[3] ** 2) + 20 * v[4] ** 2; let v = [arm, leg, 0, 0, 0], b = cost(v); for (let st = .1; st > .001;) { let ok = false; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = [...v]; x[i] += s * st; const c = cost(x); if (c < b - 1e-9) { b = c; v = x; ok = true; } } if (!ok) st /= 2; }
    const e = at(v, a); row[n] = [...v.map(x => +x.toFixed(3)), +e.tilt.toFixed(1), a]; console.log(cut.name, n.padEnd(5), '팔', v[0].toFixed(2), '다리', v[1].toFixed(2), '앞뒤', v[2].toFixed(2), v[3].toFixed(2), '젖힘', v[4].toFixed(2), `활공비 ${e.glide.toFixed(2)} 시속 앞 ${e.on.toFixed(0)} 아래 ${e.down.toFixed(0)} 숙임 ${e.tilt.toFixed(0)} 남은 돌림힘 ${e.T.toFixed(1)}`); }
  return row;
});
fs.writeFileSync('src/trims.js', '/* tools/suits.mjs 가 만든다. 옷마다 자세마다 [팔 벌림, 다리 벌림, 손의 앞뒤, 발의 앞뒤, 허리 젖힘, 몸의 숙임(도), 바람이 드는 각도(도)] */\nexport const TRIMS = ' + JSON.stringify(out) + ';\n');
