/* 스릴 = 필요한 시간 ÷ 남은 시간 × 다칠 정도. 한 줄에서 속도, 스침, 묘기가 모두 나오는지 */
import test from 'node:test'; import assert from 'node:assert/strict';
import { Flight, DT, idle } from '../src/flight.js'; import { Thrill, Tally, need, harm } from '../src/thrill.js'; import { Place, plain, wall } from '../src/solid.js';
/* 벽 옆 d 미터를 나란히 지나갈 때의 스릴 */
const past = (d, speed, w = [0, 0, 0]) => { const g = new Place(plain(-500), [wall({ x: 0, z: 0, deep: 2, shape: [[-500, -500], [500, -500], [500, 500], [-500, 500]] })]), f = new Flight().wear(2).set({ v: [speed, 0, 0], x: [0, 0, 1 + d] }); const I = idle(); f.step(I); f.x.set([0, 0, 1 + d]); f.v.set([speed, 0, 0]); f.w.set(w); const T = new Thrill(); for (let i = 0; i < 4; i++) T.step(f, g); return T; };
test('가까울수록, 빠를수록 스릴이 크다', () => { assert.ok(past(5, 45).now > past(10, 45).now * 1.5); assert.ok(past(10, 45).now > past(10, 25).now * 1.8); });
test('같은 자리를 구르며 지나면 더 크다. 묘기 목록은 없다', () => { assert.ok(past(10, 45, [0, 6, 0]).now > past(10, 45).now * 1.5); });
test('다치지 않을 빠르기에는 스릴이 없다', () => { assert.equal(harm(3), 0); assert.ok(harm(17) > .4 && harm(17) < .6); assert.ok(harm(50) < 1); });
test('바짝 붙어도 값이 끝없이 커지지 않는다', () => { const t = past(.3, 45); assert.ok(Number.isFinite(t.now) && t.now < 1000, `${t.now}`); });
test('가장 아찔한 순간의 거리와 속도가 남고, 다시 서면 지워진다', () => { const t = past(3, 45); assert.ok(t.peak.d > 1 && t.peak.d < 3.2 && Math.abs(t.peak.speed - 45) < .1, JSON.stringify(t.peak)); t.reset(); assert.equal(t.sum + t.peak.v, 0); });
test('안정되게 날 때 필요한 시간은 비켜나는 시간쯤이다', () => { const f = new Flight().wear(2).set({ v: [0, -20, -45], x: [0, 1500, 0] }); for (let i = 0; i < 8 / DT; i++) { f.x[1] = 1500; f.step(idle()); } assert.ok(need(f) > 1 && need(f) < 2.4, `${need(f)}`); });
test('스릴이 쌓이는 순간 +몫이 부풀고, 멎으면 총점으로 다 흘러간다. 둘을 더하면 언제나 쌓은 스릴이다', () => { const t = new Tally(); let sum = 0, top = 0; for (let i = 0; i < 600; i++) { const burst = i > 200 && i < 230; sum += (burst ? 20 : .1) / 60; t.step(sum, 1 / 60); assert.ok(Math.abs(t.got + t.fresh - sum) < 1e-9); if (i === 190) assert.ok(t.fresh < .2); if (burst) { assert.ok(t.fresh > top); top = t.fresh; } } assert.ok(top > 5 && t.fresh < .2 && t.got > 10, `${top} ${t.fresh} ${t.got}`); t.step(0, 1 / 60); assert.equal(t.got + t.fresh, 0); });
test('화면이 빠르든 느리든 +몫은 같다', () => { const run = hz => { const t = new Tally(); for (let i = 1; i <= hz; i++) t.step(9 * i / hz, 1 / hz); return t.fresh; }; assert.ok(Math.abs(run(30) - run(144)) < 1e-6); });
