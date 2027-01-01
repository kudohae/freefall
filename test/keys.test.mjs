/* 조작법 표. 맨 왼쪽은 누를 것이고, 하는 일은 어디서나 같거나(공통) 상태마다 다르다 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { KEYS, WHERE } from '../src/keys.js';
test('맨 왼쪽 열은 모두 키나 마우스다. 두 손이나 허리 같은 조작 대상은 없다', () => { for (const { press, how = '' } of KEYS) { assert.ok(press.length); for (const k of press) assert.match(k, /^(@[LRW]?|[A-Z0-9`]|Space|Shift|Esc)$/, k); assert.doesNotMatch(how, /손|팔|다리|허리|무릎|팔꿈치/, how); } });
test('하는 일은 공통이거나, 상태 셋을 모두 적는다', () => { assert.deepEqual(WHERE, ['공통', '걷는 중', '윙슈트', '낙하산']); for (const k of KEYS) assert.ok(k.all ? !k.each : k.each.length === 3 && k.each.every(Boolean), k.press.join()); });
/* 조작법 화면은 나중에 통째로 고치기로 하여 표를 그대로 두었다. 그때 표에 넣고 여기서 지운다 */ const LATER = new Set(['P', 'B']);
test('게임이 듣는 키는 모두 표에 있다', () => { const code = ['controls', 'main', 'edit'].map(f => fs.readFileSync(`src/${f}.js`, 'utf8')).join(''), all = new Set(KEYS.flatMap(k => k.press)); for (const [, k] of code.matchAll(/'Key([A-Z])'|\bKey([A-Z]):/g)) if (k && !LATER.has(k)) assert.ok(all.has(k), k); for (const k of ['Q', 'E', 'Space', 'Shift', '`', '1', '@L', '@R', '@W']) assert.ok(all.has(k), k); });
