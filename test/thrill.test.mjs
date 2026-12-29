/* 스릴 = 필요한 시간 ÷ 남은 시간 × 다칠 정도. 한 줄에서 속도, 스침, 묘기가 모두 나오는지 */
import test from 'node:test'; import assert from 'node:assert/strict';
import { Flight, DT, idle } from '../src/flight.js'; import { Thrill, need, harm } from '../src/thrill.js'; import { Place, plain, wall } from '../src/solid.js';
/* 벽 옆 d 미터를 나란히 지나갈 때의 스릴 */
const past = (d, speed, w = [0, 0, 0]) => { const g = new Place(plain(-500), [wall({ x: 0, z: 0, deep: 2, shape: [[-500, -500], [500, -500], [500, 500], [-500, 500]] })]), f = new Flight().wear(2).set({ v: [speed, 0, 0], x: [0, 0, 1 + d] }); const I = idle(); f.step(I); f.x.set([0, 0, 1 + d]); f.v.set([speed, 0, 0]); f.w.set(w); const T = new Thrill(); for (let i = 0; i < 4; i++) T.step(f, g); return T; };
test('가까울수록, 빠를수록 스릴이 크다', () => { assert.ok(past(5, 45).now > past(10, 45).now * 1.5); assert.ok(past(10, 45).now > past(10, 25).now * 1.8); });
test('같은 자리를 구르며 지나면 더 크다. 묘기 목록은 없다', () => { assert.ok(past(10, 45, [0, 6, 0]).now > past(10, 45).now * 1.5); });
test('다치지 않을 빠르기에는 스릴이 없다', () => { assert.equal(harm(3), 0); assert.ok(harm(17) > .4 && harm(17) < .6); assert.ok(harm(50) < 1); });
test('바짝 붙어도 값이 끝없이 커지지 않는다', () => { const t = past(.3, 45); assert.ok(Number.isFinite(t.now) && t.now < 1000, `${t.now}`); });
test('가장 아찔한 순간의 거리와 속도가 남고, 다시 서면 지워진다', () => { const t = past(3, 45); assert.ok(t.peak.d > 1 && t.peak.d < 3.2 && Math.abs(t.peak.speed - 45) < .1, JSON.stringify(t.peak)); t.reset(); assert.equal(t.sum + t.peak.v, 0); });
test('안정되게 날 때 필요한 시간은 비켜나는 시간쯤이다', () => { const f = new Flight().wear(2).set({ v: [0, -20, -45], x: [0, 1500, 0] }); for (let i = 0; i < 8 / DT; i++) { f.x[1] = 1500; f.step(idle()); } assert.ok(need(f) > 1 && need(f) < 2.4, `${need(f)}`); });
