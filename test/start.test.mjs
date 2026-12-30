/* 윙슈트로 뛰어 날기 시작할 때까지. 실제로 뛰는 사람들이 재는 자로 잰다: 200m 떨어지는 동안 앞으로 몇 m 갔나.
   실제 기록은 요즘 옷 200~250m, 출발이 나쁜 옷 157~190m (basejumper.net/thread/2999487) */
import test from 'node:test'; import assert from 'node:assert/strict';
import { Flight, DT, idle } from '../src/flight.js'; import { Player } from '../src/player.js'; import { HOME } from '../src/ground.js'; import { CUTS, corners, corner } from '../src/wing.js'; import { pose, air, frame, spread, LIMB, NQ } from '../src/body.js'; import { ground } from './load.mjs';
const { hypot, sin, cos } = Math, g = ground();
/* 절벽에서 달려 뛰고, 발이 떨어진 뒤에는 앞을 보며 keys 만 누른다 */
function leap(n, keys, H = 200) { const p = new Player(g).wear(n).stand(HOME.x, HOME.z, .393), I = { ...idle(), yaw: .393, pitch: -.3, fwd: 1, small: 1 }; p.f.belt.zip.fill(1); let o; for (let i = 0; i < 40 / DT && !p.over; i++) { const { x, v } = p.f; if (!o && !p.on && p.air > .25) { o = [x[0] - v[0] * p.air, x[1] + 4.9 * p.air ** 2, x[2] - v[2] * p.air]; I.fwd = I.small = I.pitch = 0; Object.assign(I, keys); } if (o && o[1] - x[1] >= H) return hypot(x[0] - o[0], x[2] - o[2]); p.step(I); } return 0; }
for (let n = 1; n <= 3; n++) test(`${CUTS[n - 1].name}: 아무 키도 안 눌러도 실제 옷만큼 날기 시작한다`, () => { const d = leap(n, {}); assert.ok(d > 157 && d < 250, `앞으로 ${d}`); });
for (let n = 2; n <= 3; n++) test(`${CUTS[n - 1].name}: 활짝 펴면 요즘 옷의 출발이 나온다`, () => { const d = leap(n, { big: 1 }); assert.ok(d > 200 && d < 250, `앞으로 ${d}`); });
/* 활짝 편 몸과 천을 내려다본 넓이와 폭 */
function outline(c) {
  const f = frame(), q = new Float64Array(NQ), o = [0, 0, 0], s = .02, R = [.11, .17, .17, .055, .045, .045, .055, .045, .045, .085, .06, .05, .085, .06, .05]; for (const k in LIMB) q.set(spread(k[1] === 'H' ? .84 : .88, 1, 0, LIMB[k], o), LIMB[k]); pose(q, f); const T = c.sail.map(t => t.p.map(v => corner(f, v, [0, 0, 0]))); let n = 0, l = 9, r = -9;
  for (let x = -1.3; x < 1.3; x += s) for (let y = -2; y < 1.4; y += s) { let on = T.some(([a, b, c]) => { const d = (a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]), A = d(a, b), B = d(b, c), C = d(c, a); return A >= 0 && B >= 0 && C >= 0 || A <= 0 && B <= 0 && C <= 0; }); for (let k = 0; k < 15 && !on; k++) { const j = k * 3, u = f.b[j] - f.a[j], v = f.b[j + 1] - f.a[j + 1], t = Math.max(0, Math.min(1, ((x - f.a[j]) * u + (y - f.a[j + 1]) * v) / (u * u + v * v || 1))); on = hypot(x - f.a[j] - t * u, y - f.a[j + 1] - t * v) < R[k]; } if (on) { n++; l = Math.min(l, x); r = Math.max(r, x); } }
  return { area: n * s * s, slim: (r - l + s) ** 2 / (n * s * s) };
}
test('옷의 폭과 길이가 실제 옷의 비율이다. 이름대로 점점 넓다', () => { const [a, b, c] = CUTS.map(outline); /* 실제 옷에서 폭²÷넓이는 1.05~1.5다. 우리 천은 팔의 한가운데서 시작해, 팔 앞으로 부푼 몫만큼 조금 홀쭉하게 나온다 */ assert.ok(a.slim < 1.95 && b.slim < 1.72 && c.slim < 1.6 && c.slim > 1.05, `비 ${a.slim} ${b.slim} ${c.slim}`); assert.ok(a.area < b.area - .1 && b.area < c.area - .1, `넓이 ${a.area} ${b.area} ${c.area}`); });
test('몸은 가장 크게 떠받치는 각도를 스스로 알고, 팔다리가 버티는 만큼만 세운다', () => {
  const f = new Flight().wear(2), q = new Float64Array(NQ), o = [0, 0, 0]; for (const k in LIMB) q.set(spread(k[1] === 'H' ? .72 : .62, 1, 0, LIMB[k], o), LIMB[k]); for (const x of [f.f0, f.f2]) { x.suit = x.puff = 1; x.cut = CUTS[1]; x.zip = [1, 1]; }
  const lift = (a, V) => { pose(q, f.f0); air(f.f0, [0, -cos(a) * V, sin(a) * V], [0, 0, 0], f.rho); const [, y, z] = f.f0.F; return z * cos(a) + y * sin(a); }, seek = V => { f.u = [0, -V, 0]; let a; for (let i = 0; i < 300; i++) a = f.seek(q); return [f.best, f.bear]; };
  let best = 0; for (let b = .02; b < 1.1; b += .01) if (lift(b, 30) > lift(best, 30)) best = b; const [a, slow] = seek(30), [, fast] = seek(80); assert.ok(Math.abs(a - best) < .04, `찾은 ${a} 맞는 ${best}`); assert.ok(slow > a * .95 && fast < slow * .7 && fast > .05, `느릴 때 ${slow} 빠를 때 ${fast}`);
});
test('같은 빠르기라도 천이 넓은 몸은 바람을 더 세게 느낀다', () => { const at = n => { const f = new Flight().wear(n).set({ v: [0, -20, 0], x: [0, 1500, 0] }); f.step(idle()); return f.feel; }; assert.ok(at(1) > at(0) + .2, `맨몸 ${at(0)} 윙슈트 ${at(1)}`); });
