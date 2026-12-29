/* 자연 맵: 스위스 라우터브루넨 골짜기의 실제 땅. 스위스 측량청(swisstopo)의 2m 고도 자료다(tools/alps.mjs). 높이는 해발 그대로이고, 북쪽이 -z 다 */
import { Ground } from './ground.js';
/* 어림한 높이와의 차이로 적힌 것을 잰 단위 그대로 푼다 */
export function unfold(b, n) { const N = n * n, Q = new Uint16Array(N); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const z = b[k] | b[N + k] << 8; Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - n] : 0) - (i && j ? Q[k - n - 1] : 0); } return Q; }
export function alps(b, { n, cell, base, step }) {
  const raw = unfold(b, n), near = new Float32Array(n * n); for (let k = 0; k < near.length; k++) near[k] = base + raw[k] * step;
  /* 자료가 끝난 뒤로는 끝자락의 높이가 이어진다 */ const m = 20, farN = n / m, far = new Float32Array(farN * farN); for (let j = 0; j < farN; j++) for (let i = 0; i < farN; i++) far[j * farN + i] = near[(j * m + m / 2) * n + i * m + m / 2]; const half = n * cell / 2;
  return Object.assign(new Ground(near, far, { n, cell, farN, farCell: cell * m, farX: -half, farZ: -half }), { raw, base, step, spots: SPOTS });
}
/* 출발점. 스위스 좌표(동, 북)와 뛰는 쪽(북에서 시계 방향으로 몇 도). 턱까지 달릴 고른 땅이 있고, 앞이 뚝 떨어져 솔개가 나는 곡선이 땅에 닿지 않는 자리다 */
const spot = (name, E, N, deg) => ({ name, x: E - 2637500, z: 1157000 - N, yaw: -deg * Math.PI / 180 });
export const SPOTS = [
  spot('묀히스뷔펠', 2636361, 1156011, 0),
  spot('슈바르츠묀히', 2636899, 1155529, 270),
  spot('슈바르츠묀히 북쪽', 2637563, 1156361, 45),
  spot('질버호른', 2638737, 1155375, 315),
  spot('융프라우', 2640162, 1154410, 35),
  spot('라우버호른', 2638585, 1159891, 280),
  spot('슈탈덴플루에', 2636875, 1158621, 270),
  spot('뮈렌', 2635293, 1157067, 60),
];
