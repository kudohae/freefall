/* assets.py 다음에 한 번. near.raw.bin(측량 자료) → near.bin(절벽을 되세운 것) */
import fs from 'node:fs'; import zlib from 'node:zlib'; import { unpack } from '../src/ground.js'; const { hypot, min, max, round } = Math;
/* 측량 자료는 절벽의 턱과 발치를 둥글게 뭉갠다. 가파른 곳에서만, 볼록한 쪽은 올리고 오목한 쪽은 내려 끊긴 모양을 되찾는다 */
function blur(H, n, r) { let A = H; for (const v of [1, n, 1, n]) { const B = new Float32Array(n * n); for (let l = 0; l < n; l++) { const at = i => A[v === 1 ? l * n + min(n - 1, max(0, i)) : min(n - 1, max(0, i)) * n + l]; let q = 0; for (let i = -r; i <= r; i++) q += at(i); for (let i = 0; i < n; i++) { B[v === 1 ? l * n + i : i * n + l] = q / (2 * r + 1); q += at(i + r + 1) - at(i - r); } } A = B; } return A; }
/* 어디가 턱이고 발치인지는 고른 지형(S)의 큰 모양으로 정한다. 작은 주름까지 세우면 벽이 녹은 것처럼 된다 */
function crisp(H, n, cell, times, r, steep) {
  const { abs } = Math; let A = H; for (let t = 0; t < times; t++) { const S = blur(A, n, r), B = Float32Array.from(A); for (let j = 2; j < n - 2; j++) for (let i = 2, k = j * n + 2; i < n - 2; i++, k++) {
    const X = (S[k + 1] - S[k - 1]) / 2, Y = (S[k + n] - S[k - n]) / 2, g = hypot(X, Y) / cell; if (g < steep) continue; const c = A[k], e = A[k + 1] - c, w = c - A[k - 1], s = A[k + n] - c, o = c - A[k - n], xx = S[k + 1] + S[k - 1] - 2 * S[k], yy = S[k + n] + S[k - n] - 2 * S[k], xy = (S[k + n + 1] - S[k + n - 1] - S[k - n + 1] + S[k - n - 1]) / 4, nn = (xx * X * X + 2 * xy * X * Y + yy * Y * Y) / (X * X + Y * Y), m = min(1, (g - steep) / .5);
    /* 기울기는 큰 모양의 방향으로만 잰다 */ const u = X / (g * cell), v = Y / (g * cell), up = nn > 0 ? abs(u) * max(0, u > 0 ? w : -e) + abs(v) * max(0, v > 0 ? o : -s) : abs(u) * max(0, u > 0 ? e : -w) + abs(v) * max(0, v > 0 ? s : -o); B[k] = c - m * .4 * max(-1, min(1, nn / 1.2)) * up; } A = B; } return A;
}
const T = JSON.parse(fs.readFileSync('assets/terrain.json')), n = T.n;
const raw = unpack(zlib.inflateSync(fs.readFileSync('assets/near.raw.bin')), n), H = crisp(raw, n, T.cell, ...(process.argv.length > 2 ? process.argv.slice(2, 5).map(Number) : [28, 3, 1.4])), b = Buffer.alloc(n * n * 2); let most = 0, sum = 0;
for (let j = 0, k = 0; j < n; j++) for (let i = 0, v = 0; i < n; i++, k++) { const q = min(65535, Math.max(0, round((H[k] + 20) / .05))), d = q - v & 65535; v = q; b[k] = d & 255; b[n * n + k] = d >> 8; const e = Math.abs(H[k] - raw[k]); most = Math.max(most, e); if (e > 5) sum++; }
const out = process.argv[5] || 'assets/near.bin'; fs.writeFileSync(out, zlib.deflateSync(b, { level: 9 })); console.log('5m 넘게 바뀐 칸', (sum / n / n * 100).toFixed(1) + '%', '최대', most.toFixed(0) + 'm');
