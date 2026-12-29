/* 진짜 대기의 산란으로 하늘을 만든다. 해가 낮으면 저절로 노을이 된다 */
import * as T from 'three';
/* 6월 저녁 9시쯤의 시에라그. 해가 서북서에 낮게 걸려 북서쪽을 보는 벽을 비춘다 */ export const SUN = { azimuth: 306, elevation: 13 };
export function atmosphere(sun, power = 20) {
  const W = 1024, Hh = 512, w = 256, h = 128, Re = 6360e3, Ra = 6420e3, bR = [5.8e-6, 13.5e-6, 33.1e-6], bM = 9e-6, g = .78, o = [0, Re + 600, 0], S = [sun.x, sun.y, sun.z], P = new Float32Array(w * h * 3);
  const hit = (p, d, R) => { const b = p[0] * d[0] + p[1] * d[1] + p[2] * d[2], c = p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - R * R, q = b * b - c; return q < 0 ? -1 : -b + Math.sqrt(q); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const el = Math.max(.004, ((j + .5) / h - .5) * Math.PI), a = ((i + .5) / w - .5) * 2 * Math.PI, d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)], L = hit(o, d, Ra), N = 20, mu = d[0] * S[0] + d[1] * S[1] + d[2] * S[2], pr = 3 / (16 * Math.PI) * (1 + mu * mu), pm = 3 / (8 * Math.PI) * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * (1 + g * g - 2 * g * mu) ** 1.5); let or = 0, om = 0; const R = [0, 0, 0], M = [0, 0, 0]; let was = 0;
    for (let k = 0; k < N; k++) { const t1 = L * ((k + 1) / N) ** 2, t = (was + t1) / 2, ds = t1 - was; was = t1; const p = o.map((v, n) => v + d[n] * t), ht = Math.hypot(...p) - Re, hr = Math.exp(-ht / 8000) * ds, hm = Math.exp(-ht / 1200) * ds; or += hr; om += hm; const l2 = hit(p, S, Ra); let lr = 0, lm = 0; for (let q = 0; q < 8; q++) { const t2 = l2 * (q + .5) / 8, hh = Math.max(0, Math.hypot(p[0] + S[0] * t2, p[1] + S[1] * t2, p[2] + S[2] * t2) - Re); lr += Math.exp(-hh / 8000) * l2 / 8; lm += Math.exp(-hh / 1200) * l2 / 8; } for (let c = 0; c < 3; c++) { const oz = [.65e-6, 1.88e-6, .085e-6][c], T0 = Math.exp(-(bR[c] * (or + lr) + bM * 1.1 * (om + lm) + oz * (or + lr))); R[c] += T0 * hr; M[c] += T0 * hm; } }
    for (let c = 0; c < 3; c++) P[(j * w + i) * 3 + c] = Math.min(9, power * (R[c] * bR[c] * pr * 1.25 + M[c] * bM * pm));
  }
  const H = T.DataUtils.toHalfFloat, D = new Uint16Array(W * Hh * 4), at = (x, y, c) => P[(Math.min(h - 1, Math.max(0, y)) * w + (x + w) % w) * 3 + c]; for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const x = (i + .5) / 4 - .5, y = (j + .5) / 4 - .5, x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, k = (j * W + i) * 4; for (let c = 0; c < 3; c++) D[k + c] = H((at(x0, y0, c) * (1 - u) + at(x0 + 1, y0, c) * u) * (1 - v) + (at(x0, y0 + 1, c) * (1 - u) + at(x0 + 1, y0 + 1, c) * u) * v); D[k + 3] = 15360; }
  const t = new T.DataTexture(D, W, Hh, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t;
}
