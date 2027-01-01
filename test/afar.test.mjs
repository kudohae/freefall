/* 출정 화면의 "보이는 거리": 그 자리에서 실제로 보이는 만큼인가 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { afar, cloudy } from '../src/afar.js';
const flat = { height: () => 0 }, air = f => ({ water: (x, y, z, o = []) => { o[0] = f(x, y, z); return o; } }), near = (a, b, k = .03) => assert.ok(Math.abs(a / b - 1) < k, `${a} ${b}`);
test('맑으면 먼지만큼, 구름 속이면 구름이 가리는 만큼 보인다', () => { near(afar(air(() => 0), flat, [0, 1000, 0], 0, 40), 40); near(afar(air(() => 39), flat, [0, 1000, 0], 0, 40), 3.9 / (39 + 3.9 / 40)); });
test('앞이 트였으면 등 뒤의 구름은 가리지 않고, 앞에 구름이 있으면 거기까지 보인다', () => { const wall = air((x, y, z) => z < -2000 ? 60 : 0), sure = afar(wall, flat, [0, 1500, 0], 0, 60), back = afar(wall, flat, [0, 1500, 0], Math.PI, 60); assert.ok(sure > 1.9 && sure < 2.8, sure); near(back, 60); });
test('땅에 막혀도 공기가 맑으면 맑다고 한다', () => near(afar(air(() => 0), { height: (x, z) => z < -300 ? 3000 : 0 }, [0, 1000, 0], 0, 30), 30));
test('눈이 펑펑 내려 앞이 안 보여도 구름 속은 아니다', () => { const in1 = (...o) => cloudy({ water: () => o }, 0, 0, 0); assert.ok(in1(40, 0, 0, 0) && !in1(.1, 0, 0, 1) && !in1(.5 * 12, 0, .5, 1)); });
