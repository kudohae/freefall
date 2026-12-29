/* 자연 맵: 실제 라우터브루넨 골짜기. 높이가 진짜와 맞고, 모든 출발점에 설 수 있는지 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { alps, SPOTS } from '../src/alps.js'; import { Player, DT, idle } from '../src/player.js'; 
const g = alps(zlib.inflateSync(fs.readFileSync(new URL('../assets/alps.bin', import.meta.url))), JSON.parse(fs.readFileSync(new URL('../assets/alps.json', import.meta.url))));
test('융프라우 꼭대기는 해발 4158m, 골짜기 바닥은 800m 안팎이다', () => { let top = 0; for (const h of g.near) if (h > top) top = h; assert.ok(Math.abs(top - 4158) < 1, `꼭대기 ${top}`); /* 라우터브루넨 역 둘레 */ const low = g.bed(2635950 - 2637500, 1157000 - 1160500); assert.ok(low > 730 && low < 900, `바닥 ${low}`); });
test('출발점이 여덟 곳이고, 높이가 고루 다르다', () => { const h = SPOTS.map(s => g.height(s.x, s.z)); assert.equal(h.length, 8); assert.ok(Math.min(...h) < 1600 && Math.max(...h) > 3900, h.map(Math.round).join(' ')); });
test('모든 출발점에 두 발로 설 수 있고, 앞은 벼랑이다', () => { for (const s of SPOTS) { const p = new Player(g).wear(2).stand(s.x, s.z, s.yaw); for (let i = 0; i < 2 / DT; i++) p.step({ ...idle(), yaw: s.yaw }); assert.ok(p.on && !p.over && Math.hypot(...p.f.v) < .5, `${s.name}: 서 있지 못한다`); const y = g.bed(s.x, s.z), d = y - g.bed(s.x - Math.sin(s.yaw) * 20, s.z - Math.cos(s.yaw) * 20); assert.ok(d > 25, `${s.name}: 앞이 ${d}m`); } });
