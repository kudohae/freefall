/* 실제 땅으로 만든 맵. 여러 나라 측량청의 2m 고도 자료다(tools/land.mjs, worlds.js). 높이는 해발 그대로이고, 북쪽이 -z 다 */
import { Ground } from './ground.js'; import { LINES } from './lines.js'; const { min } = Math;
/* 어림한 높이와의 차이로 적힌 것을 잰 단위 그대로 푼다 */
export function unfold(b, n) { const N = n * n, Q = new Uint16Array(N); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const z = b[k] | b[N + k] << 8; Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - n] : 0) - (i && j ? Q[k - n - 1] : 0); } return Q; }
/* 호수를 찾는다. 바람 없는 물만 넓게 반듯하다: 이어진 같은 높이가 LEAST 칸(한 칸 10m)을 넘으면 물이다. 바닥의 자료는 없으므로 물가에서 멀어질수록 SHELF 의 비탈로 깊어지고 가장 깊은 데(MOST)에서 반듯하다고 어림한다. 발렌제는 가장 깊은 데 151m, 평균 105m 다 */
const PER = 5, LEAST = 40, SHELF = .3, MOST = 151; export function lakes(raw, n, cell) {
  const m = n / PER | 0, V = new Int32Array(m * m).fill(-1), D = new Float32Array(m * m); let any = false; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = (j * n + i) * PER, v = raw[k]; let ok = true; for (let b = 0; b < PER && ok; b++) for (let a = 0; a < PER; a++) if (raw[k + b * n + a] !== v) { ok = false; break; } if (ok) V[j * m + i] = v; }
  const near = (k, f) => { const i = k % m, j = k / m | 0; if (i) f(k - 1); if (i < m - 1) f(k + 1); if (j) f(k - m); if (j < m - 1) f(k + m); }, seen = new Uint8Array(m * m), wet = []; for (let s = 0; s < m * m; s++) { if (V[s] < 0 || seen[s]) continue; const lake = [s]; seen[s] = 1; for (let q = 0; q < lake.length; q++) near(lake[q], k => { if (!seen[k] && V[k] === V[s]) { seen[k] = 1; lake.push(k); } }); if (lake.length >= LEAST) { any = true; for (const k of lake) { D[k] = Infinity; wet.push(k); } } }
  if (!any) return null; /* 물가에서부터 한 칸씩 번져 간다. 맵의 끝은 물가가 아니다 */ const step = PER * cell * SHELF; let ring = wet.filter(k => { let shore = false; near(k, l => { if (!D[l]) shore = true; }); return shore; }), d = step; for (const k of ring) D[k] = d; while (ring.length) { d += step; const next = []; for (const k of ring) near(k, l => { if (D[l] === Infinity) { D[l] = min(MOST, d); next.push(l); } }); ring = next; } for (const k of wet) if (D[k] === Infinity) D[k] = MOST; return D;
}
/* 높이의 바이트를 가까운 땅과 먼 땅으로. 오래 걸려서 화면과 따로 셈할 수 있게 떼어 두었다 */
export function sheet(b, { n, base, step, cell }) {
  const raw = unfold(b, n), near = new Float32Array(n * n); for (let k = 0; k < near.length; k++) near[k] = base + raw[k] * step;
  /* 자료가 끝난 뒤로는 끝자락의 높이가 이어진다 */ const m = 20, farN = n / m, far = new Float32Array(farN * farN); for (let j = 0; j < farN; j++) for (let i = 0; i < farN; i++) far[j * farN + i] = near[(j * m + m / 2) * n + i * m + m / 2]; return { raw, near, far, farN, m, deep: lakes(raw, n, cell) };
}
export function earth(b, info, w, { raw, near, far, farN, m, deep } = sheet(b, info)) {
  const { n, cell, base, step } = info, half = n * cell / 2;
  return Object.assign(new Ground(near, far, { n, cell, farN, farCell: cell * m, farX: -half, farZ: -half }), { raw, deep, deepN: n / PER | 0, base, step, id: w.id, name: w.name, /* 좌표계 */ crs: w.crs, E: w.E, N: w.N, spots: w.spots.map(([name, E, N, deg]) => ({ name, x: E - w.E, z: w.N - N, yaw: -deg * Math.PI / 180, line: LINES[w.id]?.[name] })) });
}
