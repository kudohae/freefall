/* 비행을 컴퓨터 밖으로 내보낼 때의 모양. 리더보드 서버와 기록 파일이 같은 것을 쓴다. 서버에서도 돌므로 화면을 모른다.
   녹화는 1/1000m 와 정수로 바꾼 뒤 앞 장과의 차이만 적고 눌러 담는다. 1분이 110KB 에서 30KB 안팎이 된다 */
import { FIT } from './plan.js'; import { WORLDS } from './worlds.js';
const { min, max, round } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 비행의 물리나 점수 셈이 바뀌어 옛 기록과 견줄 수 없게 되면 올린다. 리더보드는 같은 번호끼리만 줄 세운다 */ export const VER = 3;
/* tape.js 의 것과 같다(시험이 지킨다). 서버가 몸의 물리까지 싣지 않도록 여기 적는다 */ export const HZ = 20, WIDE = 6, FINE = 27, MM = 1000, /* 받아 주는 가장 많은 장 수(20분) */ LONGEST = 1200 * HZ + 1;
const press = async (b, S, most = Infinity) => { const r = new Blob([b]).stream().pipeThrough(new S('gzip')).getReader(), o = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); throw new Error('너무 큼'); } o.push(value); } const a = new Uint8Array(n); n = 0; for (const c of o) { a.set(c, n); n += c.length; } return a; };
export async function pack({ n, P, Q }) {
  const out = new Uint8Array(8 + n * (WIDE + FINE) * 5); let k = 4; new DataView(out.buffer).setUint32(0, n, true); const put = v => { let z = (v << 1 ^ v >> 31) >>> 0; while (z > 127) { out[k++] = z & 127 | 128; z >>>= 7; } out[k++] = z; }, mm = i => round(P[i] * MM);
  /* 자리는 고르게 가므로 차이의 차이를 적는다. 천은 몸에서 떨어진 만큼이다 */ for (let c = 0; c < WIDE; c++) { let a = 0, d = 0; for (let i = 0; i < n; i++) { const v = mm(i * WIDE + c) - (c > 2 ? mm(i * WIDE + c - 3) : 0), e = v - a; put(e - d); d = e; a = v; } }
  /* 천의 상태를 먼저 */ for (let c = FINE - 1, m = 0; m < FINE; c = m++) { let a = 0; for (let i = 0; i < n; i++) { const v = Q[i * FINE + c]; put(v - a); a = v; } }
  return press(out.subarray(0, k), CompressionStream);
}
export async function unpack(bytes, most = LONGEST) {
  const b = await press(bytes, DecompressionStream, 4 + most * (WIDE + FINE) * 5), n = b.length > 4 ? new DataView(b.buffer).getUint32(0, true) : 0; if (n < 2 || n > most) throw new Error('망가진 녹화'); const P = new Float32Array(n * WIDE), Q = new Int16Array(n * FINE), M = new Int32Array(n * WIDE); let k = 4;
  const get = () => { let z = 0, s = 0, c; do { if (k >= b.length || s > 28) throw new Error('망가진 녹화'); c = b[k++]; z |= (c & 127) << s; s += 7; } while (c > 127); return z >>> 1 ^ -(z & 1); };
  for (let c = 0; c < WIDE; c++) { let a = 0, d = 0; for (let i = 0; i < n; i++) { d += get(); a += d; const v = M[i * WIDE + c] = a + (c > 2 ? M[i * WIDE + c - 3] : 0); P[i * WIDE + c] = v / MM; } }
  for (let c = FINE - 1, m = 0; m < FINE; c = m++) { let a = 0; for (let i = 0; i < n; i++) Q[i * FINE + c] = a += get(); }
  if (k !== b.length) throw new Error('망가진 녹화'); return { n, P, Q };
}
const OLD = { lift: 0, hours: 6 };
/* 밖에서 온 비행에서 아는 것만, 될 수 있는 값으로 골라 담는다. 비행이 아니면 null */
export function proper(f) {
  if (!f || typeof f !== 'object' || !WORLDS.some(w => w.id === f.map)) return null; const num = (v, a, b, or = null) => Number.isFinite(v) ? clamp(v, a, b) : or, text = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}]/gu, '').slice(0, n) : '', { from: p, set: s } = f; if (!Number.isFinite(f.t) || !Number.isFinite(p?.x) || !Number.isFinite(p.z) || !s || typeof s !== 'object') return null;
  const set = { part: null }; for (const k in FIT) if (k !== 'spot') { /* 전선을 고르기 전의 비행에는 적혀 있지 않다. 그때는 전선이 없었다 */ const v = s[k] ?? OLD[k]; if (!Number.isFinite(v)) return null; set[k] = clamp(v, ...FIT[k]); }
  return { map: f.map, i: round(num(f.i, -1, 7, -1)), spot: text(f.spot, 24), from: { x: num(p.x, -9999, 9999), z: num(p.z, -9999, 9999), deg: num(p.deg, 0, 360, 0), /* 손으로 정한 내릴 곳 */ ...[p.to?.x, p.to?.z].every(Number.isFinite) && { to: { x: num(p.to.x, -9999, 9999), z: num(p.to.z, -9999, 9999) } } }, set, high: num(f.high, ...FIT.high, 0), y: num(f.y, -500, 12000, 0), T: num(f.T, -80, 60, 0), date: text(f.date, 16), h: num(f.h, 0, 24, 0), suit: round(num(f.suit, 0, 9, 0)), size: num(f.size, 0, 500, 235), pilot: num(f.pilot, 0, 80, 36), mesh: num(f.mesh, 0, 3, .8), k: num(f.k, .3, 3, 1), t: num(f.t, 0, 7200), sum: round(num(f.sum, 0, 1e7, 0)), fast: num(f.fast, 0, 2000, 0), far: num(f.far, 0, 99999, 0), ratio: num(f.ratio, 0, 999, 0), near: num(f.near, 0, 900), at: num(f.at, 0, 2000), off: num(f.off, 0, 1200, 0) };
}
/* 닉네임. 같은 이름인지는 크기와 띄어쓰기를 빼고 본다 */
export const nick = s => { s = String(s ?? '').normalize('NFC').trim().replace(/\s+/g, ' '); return /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,11}$/u.test(s) ? s : null; }, fold = s => s.normalize('NFKC').toLowerCase().replace(/[ _.-]/g, '');
/* 편지 한 통: 비행 + 녹화 */
export const seal = (f, tape) => { const h = new TextEncoder().encode(JSON.stringify(f)), b = new Uint8Array(4 + h.length + tape.length); new DataView(b.buffer).setUint32(0, h.length, true); b.set(h, 4); b.set(tape, 4 + h.length); return b; };
export const unseal = b => { const n = b.length > 4 ? new DataView(b.buffer, b.byteOffset).getUint32(0, true) : 0; if (!n || n > 8192 || 4 + n >= b.length) throw new Error('망가진 편지'); return { f: JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), tape: b.slice(4 + n) }; };
