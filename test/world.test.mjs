/* 게임에 들어가는 것과 빠진 것 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const main = fs.readFileSync('src/main.js', 'utf8'), html = fs.readFileSync('src/index.html', 'utf8'), game = fs.readFileSync('index.html', 'utf8');
test('출정에는 라우터브루넨과 추가 예정이 나온다', () => { assert.deepEqual([...main.match(/WORLDS = \[(.*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), ['라우터브루넨']); assert.match(html, /id="worlds"[^>]*><p>추가 예정<\/p>/); });
test('메뉴에 자연과 커리어가 없다', () => { const menu = main.match(/\[\['강습'.*?\]\];/)[0]; assert.match(menu, /'출정'/); assert.doesNotMatch(menu, /자연|커리어/); });
test('옛 맵의 땅은 게임 파일에 들어가지 않는다', () => { for (const k of ['near', 'far', 'terrain', 'cliff', 'aerial', 'blow']) assert.ok(!game.includes(`id="a-${k}"`), k); assert.ok(game.includes('id="a-alps"')); });
