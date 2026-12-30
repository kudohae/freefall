/* 스릴 = 필요한 시간 ÷ 남은 시간 × 다칠 정도. 한 줄에서 속도, 스침, 묘기가 모두 나오는지 */
import test from 'node:test'; import assert from 'node:assert/strict';
import { Flight, DT, idle } from '../src/flight.js'; import { Thrill, Tally, REACT, need, harm } from '../src/thrill.js'; import { Place, plain, wall } from '../src/solid.js';
/* 벽 옆 d 미터를 나란히 지나갈 때의 스릴 */
const past = (d, speed, w = [0, 0, 0]) => { const g = new Place(plain(-500), [wall({ x: 0, z: 0, deep: 2, shape: [[-500, -500], [500, -500], [500, 500], [-500, 500]] })]), f = new Flight().wear(2).set({ v: [speed, 0, 0], x: [0, 0, 1 + d] }); const I = idle(); f.step(I); f.x.set([0, 0, 1 + d]); f.v.set([speed, 0, 0]); f.w.set(w); const T = new Thrill(); for (let i = 0; i < 4; i++) T.step(f, g); return T; };
test('가까울수록, 빠를수록 스릴이 크다', () => { assert.ok(past(5, 45).now > past(10, 45).now * 1.5); assert.ok(past(10, 45).now > past(10, 25).now * 1.8); });
test('같은 자리를 구르며 지나면 더 크다. 묘기 목록은 없다', () => { assert.ok(past(10, 45, [0, 6, 0]).now > past(10, 45).now * 1.5); });
test('다치지 않을 빠르기에는 스릴이 없다', () => { assert.equal(harm(3), 0); assert.ok(harm(17) > .4 && harm(17) < .6); assert.ok(harm(50) < 1); });
test('바짝 붙어도 값이 끝없이 커지지 않는다', () => { const t = past(.3, 45); assert.ok(Number.isFinite(t.now) && t.now < 1000, `${t.now}`); });
test('가장 아찔한 순간의 거리와 속도가 남고, 다시 서면 지워진다', () => { const t = past(3, 45); assert.ok(t.peak.d > 1 && t.peak.d < 3.2 && Math.abs(t.peak.speed - 45) < .1, JSON.stringify(t.peak)); t.reset(); assert.equal(t.sum + t.peak.v, 0); });
test('안정되게 날 때 필요한 시간은 비켜나는 시간쯤이다', () => { const f = new Flight().wear(2).set({ v: [0, -20, -45], x: [0, 1500, 0] }); for (let i = 0; i < 8 / DT; i++) { f.x[1] = 1500; f.step(idle()); } assert.ok(need(f) > 1 && need(f) < 2.4, `${need(f)}`); });
test('부딪히기까지 남은 시간이 반응할 틈보다 짧을 때만 점수가 쌓인다', () => { for (const v of [25, 45, 60]) { /* 가장 가까운 손발까지 재므로 몸 반쪽만큼 띄운다 */ const edge = v * REACT, out = past(edge + 1.2, v), inn = past(edge * .8, v); assert.ok(out.d > edge && inn.d < edge && out.now > 1, `${out.d} ${edge} ${out.now}`); assert.equal(out.sum, 0); assert.ok(inn.sum > 0); } });
test('문턱에서 뚝 튀지 않고, 가까울수록 가파르게 오른다', () => { const at = d => past(d, 45).sum / (DT * 4), e = 45 * REACT; assert.ok(at(e * .97) < .5); assert.ok(at(e / 2) > at(e * .8) * 3); assert.ok(at(e / 4) > at(e / 2) * 2); });
/* 60Hz 로 스침을 흉내 낸다. rate(t): 초마다 쌓이는 스릴 */
const ride = (rate, sec, see, hz = 60) => { const t = new Tally(); let sum = 0; for (let i = 0; i < sec * hz; i++) { sum += rate(i / hz) / hz; t.step(sum, 1 / hz); assert.ok(Math.abs(t.got + t.fresh - sum) < 1e-9); see?.(i / hz, t); } return t; };
test('벌지 않는 동안에는 나오지 않는다', () => ride(() => 0, 5, (s, t) => assert.equal(t.seen, 0)));
test('버는 동안 이번 몫이 오르고, 끝나면 총점으로 옮긴 뒤 사라진다', () => { let top = 0, shown = 0; const t = ride(s => s > 1 && s < 2 ? 10 : 0, 8, (s, t) => { if (s > 1.1 && s < 2) { assert.ok(t.fresh > top); top = t.fresh; assert.equal(t.seen, 1); assert.equal(t.bank, 0); } if (t.fresh === 0 && t.got > 9 && t.seen > .99) shown += 1 / 60; }); assert.ok(top > 9); assert.ok(shown > .8 && shown < 3, `${shown}`); assert.equal(t.seen, 0); assert.equal(t.fresh, 0); });
test('잠깐 멀어졌다 다시 스치면 한 몫으로 잇는다', () => { let low = 1e9; ride(s => (s > 1 && s < 2) || (s > 2.4 && s < 3) ? 10 : 0, 3, (s, t) => { if (s > 2) low = Math.min(low, t.fresh); }); assert.ok(low > 9); });
test('다시 서면 깨끗하다', () => { const t = ride(() => 5, 2); t.step(0, 1 / 60); assert.equal(t.got + t.fresh + t.seen, 0); });
