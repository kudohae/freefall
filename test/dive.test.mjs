/* 급강하 중 손발을 잡고 있는 10초 내내 자세가 풀리지 않는가. 마지막 순간만 보면 풀렸다 돌아온 것을 놓친다 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { Flight, idle } from '../src/flight.js';
const D = 180 / Math.PI, o = { fwd: 1, pitch: -1.5 };
for (const h of ['LH', 'RH', 'LF', 'RF']) test(`급강하 중 ${h} 를 조금 벌리고 있는 10초 내내 자세가 풀리지 않는다`, () => { for (const off of [0, .1, .2, .35]) { const f = new Flight().set({ v: [0, -47, 0], x: [0, 500, 0] }); let top = -90; for (let i = 0; i < 1920; i++) { f.x[1] = 500; f.step(i < 720 ? { ...idle(), ...o } : { ...idle(), ...o, set: { ...idle().set, [h]: { open: off, far: 1 } } }); if (i >= 720) top = Math.max(top, Math.asin(f.R[4]) * D); } assert.ok(top < -45, `${h} ${off} 가장 풀린 각도 ${top.toFixed(0)}`); } });
