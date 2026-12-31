/* 나라마다 쓰는 좌표(E, N)와 위도, 경도를 오간다 */
const R = Math.PI / 180, { sin, cos, tan, atan, exp, log, sqrt, atan2, hypot, PI } = Math;
/* 스위스 LV95: swisstopo 의 어림식. 1m 안팎으로 맞는다 */
const LV95 = {
  back(E, N) { const y = (E - 26e5) / 1e6, x = (N - 12e5) / 1e6; return [(16.9023892 + 3.238272 * x - .270978 * y * y - .002528 * x * x - .0447 * y * y * x - .014 * x ** 3) / .36, (2.6779094 + 4.728982 * y + .791484 * y * x + .1306 * y * x * x - .0436 * y ** 3) / .36]; },
  to(la, lo) { const p = (la * 3600 - 169028.66) / 1e4, l = (lo * 3600 - 26782.5) / 1e4; return [2600072.37 + 211455.93 * l - 10938.51 * l * p - .36 * l * p * p - 44.54 * l ** 3, 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3]; } };
/* 프랑스 Lambert-93: 북위 44도와 49도에 걸친 원뿔 */
const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), e = sqrt(e2), m = p => cos(p) / sqrt(1 - e2 * sin(p) ** 2), t = p => tan(PI / 4 - p / 2) / ((1 - e * sin(p)) / (1 + e * sin(p))) ** (e / 2), n = (log(m(44 * R)) - log(m(49 * R))) / (log(t(44 * R)) - log(t(49 * R))), F = m(44 * R) / (n * t(44 * R) ** n), r0 = a * F * t(46.5 * R) ** n;
const L93 = {
  to(la, lo) { const r = a * F * t(la * R) ** n, g = n * (lo - 3) * R; return [7e5 + r * sin(g), 66e5 + r0 - r * cos(g)]; },
  back(E, N) { const x = E - 7e5, y = r0 - (N - 66e5), r = hypot(x, y), T = (r / (a * F)) ** (1 / n); let p = PI / 2 - 2 * atan(T); for (let i = 0; i < 8; i++) p = PI / 2 - 2 * atan(T * ((1 - e * sin(p)) / (1 + e * sin(p))) ** (e / 2)); return [p / R, atan2(x, y) / n / R + 3]; } };
/* 미국 UTM 11N: 서경 117도를 따라 세운 띠 */
const E2 = e2 / (1 - e2), k0 = .9996, M = p => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * sin(4 * p) - 35 * e2 ** 3 / 3072 * sin(6 * p));
const UTM = {
  to(la, lo) { const p = la * R, N = a / sqrt(1 - e2 * sin(p) ** 2), T = tan(p) ** 2, C = E2 * cos(p) ** 2, A = (lo + 117) * R * cos(p); return [5e5 + k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * E2) * A ** 5 / 120), k0 * (M(p) + N * tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * E2) * A ** 6 / 720))]; },
  back(E, N) { const mu = N / k0 / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), q = (1 - sqrt(1 - e2)) / (1 + sqrt(1 - e2)), p = mu + (3 * q / 2 - 27 * q ** 3 / 32) * sin(2 * mu) + (21 * q * q / 16 - 55 * q ** 4 / 32) * sin(4 * mu) + 151 * q ** 3 / 96 * sin(6 * mu), C = E2 * cos(p) ** 2, T = tan(p) ** 2, V = a / sqrt(1 - e2 * sin(p) ** 2), Q = a * (1 - e2) / (1 - e2 * sin(p) ** 2) ** 1.5, D = (E - 5e5) / (V * k0); return [(p - V * tan(p) / Q * (D * D / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * E2) * D ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * E2 - 3 * C * C) * D ** 6 / 720)) / R, -117 + (D - (1 + 2 * T + C) * D ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * E2 + 24 * T * T) * D ** 5 / 120) / cos(p) / R]; } };
/* 어림식은 갔다 오면 1m쯤 어긋난다. 돌아온 만큼을 고쳐, 적은 위도와 경도가 그대로 다시 나오게 한다 */
const true2 = c => ({ back: c.back, to(la, lo) { let [E, N] = c.to(la, lo); for (let i = 0; i < 3; i++) { const [p, l] = c.back(E, N); E += (lo - l) * 111320 * cos(la * R); N += (la - p) * 111132; } return [E, N]; } });
export const CRS = { LV95: true2(LV95), 'Lambert-93': L93, 'UTM 11N': UTM };
/* 적힌 글에서 위도와 경도를 읽는다. 46.5366, 7.9625 / 37.7459° N, 119.5337° W / 37°44'45.2"N 119°32'01.3"W / 북위 37.7 서경 119.5. 읽지 못하면 null */
export function latlon(text) {
  const W = '(-?\\d+(?:\\.\\d+)?)(?:\\s*[°도](?:\\s*(\\d+(?:\\.\\d+)?)\\s*[\'′’분](?:\\s*(\\d+(?:\\.\\d+)?)\\s*(?:["″”초]|\'\'))?)?)?', out = [];
  for (const m of text.replaceAll('−', '-').matchAll(new RegExp(`(북위|남위|동경|서경|[NSEW])\\s*${W}|${W}\\s*([NSEW])?`, 'gi'))) { const k = (m[1] ?? m[8] ?? '').toUpperCase(), [d, q, s] = m[1] ? m.slice(2, 5) : m.slice(5, 8), v = (Math.abs(+d) + (+q || 0) / 60 + (+s || 0) / 3600) * (d[0] === '-' ? -1 : 1); out.push([/^(S|W|남위|서경)$/.test(k) ? -Math.abs(v) : v, /^(E|W|동경|서경)$/.test(k)]); }
  if (out.length !== 2) return null; const [la, lo] = (out[0][1] ? out.reverse() : out).map(o => o[0]); return Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? [la, lo] : null;
}
