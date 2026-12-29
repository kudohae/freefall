/* 어디서 무엇을 하다 왔든, 새로 서거나 떨어지면 새 몸이다. 몸을 옮기면 매달린 것도 함께 옮겨진다 */
import test from 'node:test'; import assert from 'node:assert/strict'; import { Player, DT, idle } from '../src/player.js'; import { RANGE } from '../src/range.js';
const run = (p, sec, I = idle()) => { for (let i = 0; i < sec / DT; i++) p.step(I); return p; };
test('망가진 몸도 새로 떨어뜨리면 새 몸과 똑같이 난다', () => {
  const spoil = (o, seen = new Set()) => { if (seen.has(o)) return; seen.add(o); for (const k of Object.keys(o)) { const v = o[k]; if (k === 'belt' || k === 'g' || k === 'suit' || k === 'cut') continue; if (typeof v === 'number') o[k] = NaN; else if (ArrayBuffer.isView(v)) v.fill(NaN); else if (v && typeof v === 'object') spoil(v, seen); } };
  for (const n of [0, 2]) { const a = new Player(RANGE).wear(n), b = new Player(RANGE).wear(n); run(b.hung(0, 1100, 0, 3), 3); spoil(b.f); b.wear(n); for (const k of ['zip', 'leg', 'chest', 'seat']) for (const p of [a, b]) p.f.belt[k].fill(1); for (const p of [a, b]) run(p.drop(0, 2500, 0, 0, [0, -20, -30]), 3); assert.deepEqual([...b.f.x, ...b.f.q], [...a.f.x, ...a.f.q]); a.handle(); b.handle(); run(a, 5); run(b, 5); assert.deepEqual([...b.f.x, ...b.f.chute.x], [...a.f.x, ...a.f.chute.x]); }
});
test('매달린 채로 옮겨도 천과 몸 사이는 그대로다', () => { const p = new Player(RANGE).wear(2).hung(0, 1100, 0, 300), gap = () => [0, 1, 2].map(i => p.f.chute.x[i] - p.f.x[i]), was = gap(); p.move(0, 700, 0); gap().forEach((x, i) => assert.ok(Math.abs(x - was[i]) < 1e-6)); const y = p.f.x[1]; run(p, 3); assert.ok(p.f.x[1] < y && p.f.x[1] > y - 30, `${p.f.x}`); });
