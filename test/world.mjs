/* 시험에서 맵 파일을 읽는다 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { earth } from '../src/earth.js'; import { WORLDS } from '../src/worlds.js'; import { Cover, COVERED } from '../src/cover.js';
const open = id => { const s = fs.readFileSync(new URL(`../maps/${id}.js`, import.meta.url), 'latin1'), a = s.indexOf('{'), z = s.indexOf(',"', s.indexOf('}', a)); return [new Uint8Array(zlib.inflateSync(Buffer.from(s.slice(z + 2, s.lastIndexOf('"')), 'base64'))), JSON.parse(s.slice(a, z))]; };
export const world = id => earth(...open(id), WORLDS.find(w => w.id === id));
/* 그 맵을 실제로 덮은 것. 자료가 없는 맵은 null */ export const cover = (id, half) => COVERED.has(id) ? new Cover(...open(id + '-cover'), half) : null;
