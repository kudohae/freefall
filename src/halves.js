/* 32비트 실수를 그림카드가 이어 읽을 수 있는 16비트 실수로. 바람 한 장면이 백만 개라 표나 객체 없이 센다 */
const F = new Float32Array(1), U = new Uint32Array(F.buffer);
export function half(v) { F[0] = v; const x = U[0], s = x >>> 16 & 0x8000, e = (x >>> 23 & 255) - 112; if (e <= 0) { if (e < -10) return s; const m = x & 0x7fffff | 0x800000; return s | (m >>> 14 - e) + (m >>> 13 - e & 1); } if (e > 30) return s | 0x7bff; return (s | e << 10 | x >>> 13 & 0x3ff) + (x >>> 12 & 1); }
/* 16비트 실수를 도로 */ export function whole(h) { const e = h >> 10 & 31, m = h & 1023, v = e ? (1 + m / 1024) * 2 ** (e - 15) : m * 2 ** -24; return h & 0x8000 ? -v : v; }
/* 칸마다 way 개씩 든 값에서 pick 의 넷만 골라 담는다 */ export function pack(s, way, pick) { const n = s.length / way, o = new Uint16Array(n * 4), [a, b, c, d] = pick; for (let i = 0, k = 0, q = 0; i < n; i++, k += way) { o[q++] = half(s[k + a]); o[q++] = half(s[k + b]); o[q++] = half(s[k + c]); o[q++] = half(s[k + d]); } return o; }
