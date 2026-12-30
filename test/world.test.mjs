/* 게임에 들어가는 것과 빠진 것 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { WORLDS } from '../src/worlds.js';
const main = fs.readFileSync('src/main.js', 'utf8'), html = fs.readFileSync('src/index.html', 'utf8'), game = fs.readFileSync('index.html', 'utf8');
test('출정에는 네 맵이 나온다', () => { assert.deepEqual(WORLDS.map(w => w.name), ['라우터브루넨', '발렌제', '샤모니', '요세미티']); assert.match(html, /<section id="brief"[^>]*>.*<button class="jump">뛰기<\/button>/); });
test('메뉴에 자연과 커리어가 없다', () => { const menu = main.match(/\[\['강습'.*?\]\];/)[0]; assert.match(menu, /'출정'/); assert.doesNotMatch(menu, /자연|커리어|지도/); });
test('맵은 게임 파일에 들어가지 않고 저마다 파일이 있다', () => { assert.ok(game.length < 8e6, `${game.length}`); for (const w of WORLDS) assert.ok(fs.readFileSync(`maps/${w.id}.js`, 'latin1').startsWith(`LAND("${w.id}",{`), w.id); });
