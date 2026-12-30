/* 시험에서 맵 파일을 읽는다 */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { earth } from '../src/earth.js'; import { WORLDS } from '../src/worlds.js';
export const world = id => { const s = fs.readFileSync(new URL(`../maps/${id}.js`, import.meta.url), 'latin1'), a = s.indexOf('{'), z = s.indexOf('}', a) + 1; return earth(zlib.inflateSync(Buffer.from(s.slice(z + 2, s.lastIndexOf('"')), 'base64')), JSON.parse(s.slice(a, z)), WORLDS.find(w => w.id === id)); };
