/* 관절 게이지: 가만히 선 실루엣 곁의 눈금자. 모으고 굽힌 끝이 0, 벌리고 편 끝이 1 이다 */
import test from 'node:test'; import assert from 'node:assert/strict';
import { levels, JOINTS } from '../src/joints.js'; import { spread, LIMB, LO, HI } from '../src/body.js'; import { BENT } from '../src/controls.js'; import { POSE } from '../src/flight.js';
const at = (o = {}, w = {}) => { const q = Float64Array.from(POSE.stand), p = [0, 0, 0]; for (const k in o) q.set(spread(o[k][0], o[k][1], 0, LIMB[k], p), LIMB[k]); if (w.twist) q[0] = w.twist; if (w.bend) q[1] = w.bend; return levels(q); }, near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-3, `${m} ${a} ${b}`);
test('그리는 관절마다 값이 하나씩 있다', () => assert.deepEqual(Object.keys(at()).sort(), JOINTS.map(j => j.key).sort()));
test('좌우와 위아래가 모두 같은 잣대다. 조작한 만큼 끝에서 끝까지 간다', () => { for (const [k, root, mid] of [['LH', 'shoulderL', 'elbowL'], ['RH', 'shoulderR', 'elbowR'], ['LF', 'hipL', 'kneeL'], ['RF', 'hipR', 'kneeR']]) for (const v of [0, .25, .5, 1]) { const l = at({ [k]: [v, BENT + (1 - BENT) * v] }); near(l[root], v, root); near(l[mid], v, mid); } });
test('한 관절을 움직이면 그 눈금만 움직인다', () => { const a = at({ LH: [.5, .9] }), b = at({ LH: [.5, .6] }); for (const k in a) if (k !== 'elbowL') near(a[k], b[k], k); assert.ok(a.elbowL > b.elbowL + .3); });
test('허리는 가운데가 0 이고, 끝까지 비틀거나 굽히면 1 이다', () => { near(at().twist, 0); near(at().bend, 0); near(at({}, { twist: HI[0] }).twist, 1); near(at({}, { twist: LO[0] }).twist, -1); near(at({}, { bend: HI[1] }).bend, 1); near(at({}, { bend: LO[1] }).bend, -1); });
test('어떤 자세든 눈금자를 벗어나지 않는다', () => { for (let n = 0; n < 200; n++) { const l = levels(Float64Array.from({ length: 14 }, (_, i) => Math.sin(n * 7.3 + i * 3.1) * 2)); for (const k in l) assert.ok(l[k] >= (k === 'twist' || k === 'bend' ? -1 : 0) && l[k] <= 1, k); } });
