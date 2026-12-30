/* 맵(maps 폴더)만 빼고 전부 HTML 파일 하나로 묶는다 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { build } from 'esbuild';
/* 바람은 화면과 따로 푼다 */ const w = await build({ entryPoints: ['src/blow.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, charset: 'utf8' });
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, charset: 'utf8', legalComments: 'inline' }), A = { 'body-info': 'body.json', body: 'body.bin' };
/* 글꼴은 통째로 넣는다. 추리면 게임 안에서 새로 적은 글자가 비어 보인다 */ const font = zlib.deflateSync(fs.readFileSync('assets/PretendardVariable.ttf'), { level: 9 });
/* 글.json 은 게임 안에서 고쳐 내보낸 글이다 */ const tag = (k, b) => `<script type="text/plain" id="a-${k}">${b.toString('base64')}</script>`, data = Object.entries(A).map(([k, n]) => tag(k, fs.readFileSync('assets/' + n))).join('') + tag('blow', Buffer.from(w.outputFiles[0].text)) + tag('font', font) + tag('words', Buffer.from(fs.existsSync('글.json') ? JSON.stringify(JSON.parse(fs.readFileSync('글.json', 'utf8').replace(/^\uFEFF/, ''))) : '{}'));
const out = fs.readFileSync('src/index.html', 'utf8').replace('<!--DATA-->', () => data).replace('/*CODE*/', () => r.outputFiles[0].text); fs.writeFileSync('index.html', out); console.log('index.html', (out.length / 1048576).toFixed(1) + 'MB', `글꼴 ${(font.length / 1048576).toFixed(1)}MB`);
