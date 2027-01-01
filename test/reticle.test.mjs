/* 진로 표식의 자리. 화면 없이 가짜 요소로 구해 본다. 그리는 것은 고글(dash.js)이다 */
import test from 'node:test'; import assert from 'node:assert/strict'; import * as T from 'three';
const node = () => ({ at: {}, kids: [], setAttribute(k, v) { this.at[k] = v; }, append(...k) { this.kids.push(...k); }, classList: { toggle() {} } }); globalThis.document = { createElementNS: node }; Object.assign(globalThis, { innerWidth: 1600, innerHeight: 900 });
const { Reticle } = await import('../src/reticle.js'), cam = new T.PerspectiveCamera(68, 16 / 9, .1, 1e5); cam.updateMatrixWorld();
/* 진로가 yaw, pitch(라디안)일 때의 표식 */ const sign = (yaw, pitch, free = 1) => { const r = new Reticle(node()); r.course(1, { v: [-Math.sin(yaw) * Math.cos(pitch) * 40, Math.sin(pitch) * 40, -Math.cos(yaw) * Math.cos(pitch) * 40] }, cam, free); return r.sign; };
test('앞으로 가면 화면 가운데에 서고, 내려가면 그 각도의 눈금 사이에 선다', () => { const s = sign(0, 0); assert.ok(Math.hypot(s.c[0] - 800, s.c[1] - 450) < .5); assert.equal(s.o, 1); const d = sign(0, -15 * Math.PI / 180), y = k => d.rungs.find(r => r.deg === k).p[1]; assert.ok(y(-10) < d.c[1] && d.c[1] < y(-20)); });
test('가는 쪽에 가까운 눈금일수록 밝다', () => { const { rungs } = sign(0, -20 * Math.PI / 180), best = rungs.reduce((a, b) => a.o > b.o ? a : b); assert.equal(best.deg, -20); assert.ok(best.o > .7); });
test('보는 쪽의 반대로 가거나 서 있으면 없다', () => { assert.equal(sign(Math.PI, 0), null); assert.equal(sign(0, 0, 0), null); });
