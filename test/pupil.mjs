/* 강습생. 사람과 같은 키와 마우스로 강습을 처음부터 끝까지 받는다. 게임이 하듯 높이가 모자라면 하던 배움의 자리로 다시 데려다 놓는다 */
import assert from 'node:assert/strict'; globalThis.addEventListener = () => { };
import { Player, DT } from '../src/player.js'; import { RANGE } from '../src/range.js'; import { Lesson, ROOM, STEPS } from '../src/lesson.js'; import { buckle, undone } from '../src/prep.js';
const { Controls } = await import('../src/controls.js');
export const start = suit => {
  const L = new Lesson(), c = new Controls({}), p = new Player(ROOM).wear(suit), S = { L, c, p, t: 0, up: 0, log: [] };
  S.place = () => { const s = L.again(); p.g = L.boxed ? ROOM : RANGE; p.wear(suit).stand(s.x, s.z, s.yaw, s.y); p.f.chute.pack(); if (s.hung) p.hung(s.x, s.z, s.yaw, s.up); else if (s.up) p.drop(s.x, p.g.height(s.x, s.z) + s.up, s.z, s.yaw, s.v); buckle(p.f.belt, suit, s.ready); c.clear(); c.face(s.yaw, s.up ? -.3 : -.08); };
  S.go = (sec, until = () => false) => { for (let i = 0; i < sec / DT; i++) { p.g = L.boxed ? ROOM : RANGE; if (i % 2 === 0) c.frame(p); p.step(c.tick(p)); if (p.over) return false; const was = L.i; if (L.tick(p, c, p.g)) S.log.push(`${was} ${S.t.toFixed(0)}초 ${Math.round(p.f.x[1])}m`); S.t += DT; if (L.sunk) { S.up++; S.place(); return false; } if (until()) return true; } return false; };
  S.place(); return S;
};
/* 한 배움을 끝낼 때까지. 높이가 모자라 다시 올라왔으면 한 번 더 */
const learn = (S, act, sec = 14) => { const { L, c, p } = S, i = L.i; for (let n = 0; n < 2 && L.i === i; n++) { act(); S.go(sec, () => L.i !== i); c.key.clear(); } assert.ok(L.i === i + 1 && !p.over, `${STEPS[i].say}: 지금 ${L.i}, ${JSON.stringify(L.bars)} ${L.lit} ${L.ok} 다침 ${!!p.over} 높이 ${p.f.x[1] | 0} ${S.log}`); };
const drag = (S, k, dy, sec = .5) => { S.c.grab(k); S.c.dy = dy; S.go(sec); S.c.drop(k); }, tap = (S, k) => { S.c.grab(k); S.c.drop(k); }, roll = (S, n) => { S.c.dw = n; S.go(.6); };
export const course = suit => {
  const S = start(suit), { c, L, p } = S;
  learn(S, () => { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) { c.key.add(k); S.go(.7); c.key.clear(); S.go(.3); } }, 2);
  learn(S, () => { c.key.add('KeyW'); c.key.add('ShiftLeft'); }, 4); S.go(1); learn(S, () => c.key.add('Space'), 3); S.go(1);
  learn(S, () => { for (const k of ['LH', 'RH']) drag(S, k, -520); }, 2); for (const k of ['LH', 'RH']) drag(S, k, 520);
  learn(S, () => { for (const k of ['LH', 'RH']) { c.grab(k); roll(S, -12); roll(S, 12); c.drop(k); } }, 2);
  learn(S, () => { roll(S, 14); roll(S, -20); }, 2);
  learn(S, () => { c.grab('LF'); c.grab('RF'); roll(S, -12); roll(S, 12); c.drop('LF'); c.drop('RF'); }, 2); assert.ok(L.boxed);
  S.go(.1); learn(S, () => { tap(S, 'waist'); }, 3); assert.ok(L.boxed && undone(p.f.belt, suit).length > 3, '아직 다 풀려 있다');
  learn(S, () => { c.self = { yaw: 0, pitch: -2.1 }; }, 2);
  learn(S, () => { for (const b of undone(p.f.belt, suit)) { assert.ok(L.boxed); c.I.task = { ...b, want: 1 }; S.go(2, () => p.f.belt[b.key][b.i] === 1); c.I.task = null; } }, 3); assert.equal(undone(p.f.belt, suit).length, 0); assert.ok(L.boxed);
  learn(S, () => { c.self = null; }, 2); assert.ok(!L.boxed && p.on); S.go(1); c.face(Math.PI, -.3);
  learn(S, () => { c.key.add('KeyW'); c.key.add('ShiftLeft'); });
  learn(S, () => { c.look.yaw += .9; }); learn(S, () => { c.look.pitch = -.9; }); learn(S, () => { c.look.pitch = 0; }); c.look.pitch = -.13;
  for (const k of ['LH', 'RH']) { learn(S, () => { c.grab(k); c.dy = 200; }); learn(S, () => { c.drop(k); tap(S, k); }); }
  learn(S, () => c.strike('ShiftLeft')); learn(S, () => c.strike('Space')); learn(S, () => { c.key.add('KeyX'); c.dx = 300; });
  assert.ok(S.up <= 2, `다시 올라온 횟수 ${S.up}: ${S.log}`); tap(S, 'waist');
  learn(S, () => { if (!p.f.chute.out) p.handle(); c.loose('LH', 'RH'); }, 16);
  for (const k of ['LH', 'RH']) { learn(S, () => { c.grab(k); c.dy = 520; }); learn(S, () => c.drop(k)); }
  const both = (dy, ...keys) => { for (const k of keys) c.key.add(k); for (const k of ['LH', 'RH']) c.grab(k); c.dy = dy; };
  { const i = L.i; c.key.add('KeyW'); S.go(3); c.key.clear(); assert.equal(L.i, i, 'W 만으로는 아무 일도 없다'); } learn(S, () => both(600, 'KeyW'));
  learn(S, () => { both(600, 'KeyW'); S.go(2.5); c.key.clear(); }); learn(S, () => { for (const k of ['LH', 'RH']) c.drop(k); });
  assert.ok(S.go(200, () => L.high < 3.5), '닿을 때까지'); assert.equal(L.say, '지금! (노란 줄을 당겨!)'); assert.deepEqual(L.icons, ['@L~', '@R~']);
  learn(S, () => { for (const k of ['LH', 'RH']) c.grab(k); c.dy = 600; }, 8); assert.ok(p.on && p.f.chute.tied); learn(S, () => { c.loose('LH', 'RH'); p.handle(); }, 4); S.go(5); assert.ok(L.over); return S;
};
