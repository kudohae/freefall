import fs from 'node:fs'; import zlib from 'node:zlib'; import { Ground, unpack } from '../src/ground.js';
const T = JSON.parse(fs.readFileSync(new URL('../assets/terrain.json', import.meta.url))), g = (n, k) => unpack(zlib.inflateSync(fs.readFileSync(new URL(`../assets/${n}.bin`, import.meta.url))), k);
export const ground = () => new Ground(g('near', T.n), g('far', T.farN), T);
