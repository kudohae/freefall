/* 시험장 길 0: 세 옷 모두 살아 내릴 수 있고, 뛰고 3초 안에 첫 아찔함이 있고, 그 사이가 6초를 넘지 않는다. 파일을 나눈 것은 나란히 돌리려고 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { pilot, gaps } from './pilot.mjs'; import { RANGE } from '../src/range.js';
for (const n of [1, 2, 3]) test(`${RANGE.spots[0].name}: 옷 ${n}`, () => { const q = pilot(n, 0, RANGE.routes[0]), g = gaps(q.log, 180); assert.ok(q.landed && !q.p.over, `부딪힘 ${[...q.p.f.x].map(Math.round)}`); assert.ok(g.first <= 3, `첫 ${g.first}`); assert.ok(g.gap <= 6, `빈틈 ${g.gap} @ ${g.at}`); });
