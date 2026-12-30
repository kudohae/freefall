/* 실제 땅으로 만든 맵. 여러 나라 측량청의 2m 고도 자료다(tools/land.mjs, worlds.js). 높이는 해발 그대로이고, 북쪽이 -z 다 */
import { Ground } from './ground.js'; import { LINES } from './lines.js';
/* 어림한 높이와의 차이로 적힌 것을 잰 단위 그대로 푼다 */
export function unfold(b, n) { const N = n * n, Q = new Uint16Array(N); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const z = b[k] | b[N + k] << 8; Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - n] : 0) - (i && j ? Q[k - n - 1] : 0); } return Q; }
/* 높이의 바이트를 가까운 땅과 먼 땅으로. 오래 걸려서 화면과 따로 셈할 수 있게 떼어 두었다 */
export function sheet(b, { n, base, step }) {
  const raw = unfold(b, n), near = new Float32Array(n * n); for (let k = 0; k < near.length; k++) near[k] = base + raw[k] * step;
  /* 자료가 끝난 뒤로는 끝자락의 높이가 이어진다 */ const m = 20, farN = n / m, far = new Float32Array(farN * farN); for (let j = 0; j < farN; j++) for (let i = 0; i < farN; i++) far[j * farN + i] = near[(j * m + m / 2) * n + i * m + m / 2]; return { raw, near, far, farN, m };
}
export function earth(b, info, w, { raw, near, far, farN, m } = sheet(b, info)) {
  const { n, cell, base, step } = info, half = n * cell / 2;
  return Object.assign(new Ground(near, far, { n, cell, farN, farCell: cell * m, farX: -half, farZ: -half }), { raw, base, step, id: w.id, name: w.name, /* 좌표계 */ crs: w.crs, E: w.E, N: w.N, spots: w.spots.map(([name, E, N, deg]) => ({ name, x: E - w.E, z: w.N - N, yaw: -deg * Math.PI / 180, line: LINES[w.id]?.[name] })) });
}
