/* 이 컴퓨터에서 리더보드 서버를 돌린다: node server/local.mjs [포트] [파일]. 파일을 주지 않으면 끌 때 모두 사라진다. 밖에서는 들어올 수 없다 */
import http from 'node:http'; import worker from './worker.js'; import { d1 } from './d1.mjs';
const [port = 8787, file] = process.argv.slice(2), env = { DB: d1(file) };
http.createServer(async (q, r) => { const h = new Headers(); for (const [k, v] of Object.entries(q.headers)) h.set(k, String(v)); const has = !['GET', 'HEAD', 'OPTIONS'].includes(q.method), a = await worker.fetch(new Request(`http://localhost:${port}${q.url}`, { method: q.method, headers: h, ...has ? { body: q, duplex: 'half' } : {} }), env); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(Buffer.from(await a.arrayBuffer())); }).listen(+port, '127.0.0.1', () => console.log(`리더보드 http://localhost:${port}`));
