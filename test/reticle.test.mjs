/* 진로 표식은 고글의 표시 영역 안에서만 보인다. 화면 없이 가짜 요소로 그려 본다 */
import test from 'node:test'; import assert from 'node:assert/strict'; import * as T from 'three';
const node = () => ({ at: {}, kids: [], setAttribute(k, v) { this.at[k] = v; }, append(...k) { this.kids.push(...k); }, classList: { toggle() {} } }); globalThis.document = { createElementNS: node }; Object.assign(globalThis, { innerWidth: 1600, innerHeight: 900 });
const { Reticle } = await import('../src/reticle.js'), cam = new T.PerspectiveCamera(68, 16 / 9, .1, 1e5); cam.updateMatrixWorld();
/* 진로가 yaw, pitch(라디안)일 때 [표식, 가장 밝은 눈금]의 밝기 */ const seen = (yaw, pitch, glow = 1) => { const r = new Reticle(node()); r.course(1, { v: [-Math.sin(yaw) * Math.cos(pitch) * 40, Math.sin(pitch) * 40, -Math.cos(yaw) * Math.cos(pitch) * 40] }, cam, 9, glow); return [+r.mark.top.at.opacity, Math.max(...r.scale.map(t => +(t.line.top.at.opacity || 0)))]; };
test('가운데로 가면 표식과 눈금이 보이고, 고글이 흐리면 함께 흐리다', () => { const [m, s] = seen(0, -.1); assert.equal(m, 1); assert.ok(s > .5); assert.equal(seen(0, -.1, .5)[0], .5); });
test('표시 영역 밖으로 나가면 화면 안이어도 사라진다', () => { for (const [y, p] of [[.65, 0], [-.65, 0], [0, .6]]) assert.equal(seen(y, p)[0], 0); });
test('보는 쪽의 반대로 가면 그리지 않는다', () => { assert.deepEqual(seen(Math.PI, 0), [0, 0]); });
