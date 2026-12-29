/* 스위스 측량청(swisstopo)의 2m 고도 조각(swissALTI3D)을 맞춰 붙여 자연 맵의 땅으로 굽는다. 쓰는 법: node tools/alps.mjs 조각폴더
   조각은 https://data.geo.admin.ch 의 ch.swisstopo.swissalti3d 에서 동 2633~2642km, 북 1152~1162km 의 2m 짜리 90개다 */
import fs from 'node:fs'; import zlib from 'node:zlib';
const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
function lzw(b, want) { const o = new Uint8Array(want); let n = 0, pos = 0, bits = 9, buf = 0, have = 0, next = 258; const P = new Int32Array(4097), L = new Int32Array(4097); /* 낱말마다 풀어 놓은 자리와 길이 */
  while (n < want) { while (have < bits) { buf = (buf << 8 | b[pos++]) >>> 0; have += 8; if (have > 24) break; } const c = (buf >>> (have - bits)) & ((1 << bits) - 1); have -= bits; buf &= (1 << have) - 1; if (c === 257) break; if (c === 256) { bits = 9; next = 258; continue; }
    const at = n; if (c < 256) o[n++] = c; else if (c < next) { for (let i = 0; i < L[c]; i++) o[n++] = o[P[c] + i]; } else throw new Error('lzw ' + c + ' ' + next);
    P[next] = at; L[next] = n - at + 1; next++; if (next + 1 > (1 << bits) && bits < 12) bits++; }
  return o; }
function tif(file) { const b = fs.readFileSync(file), le = b[0] === 73, u16 = p => le ? b.readUInt16LE(p) : b.readUInt16BE(p), u32 = p => le ? b.readUInt32LE(p) : b.readUInt32BE(p), T = {}; let p = u32(4); const n = u16(p); for (let i = 0; i < n; i++) { const q = p + 2 + i * 12, tag = u16(q), ty = u16(q + 2), c = u32(q + 4), at = SIZE[ty] * c <= 4 ? q + 8 : u32(q + 8); T[tag] = Array.from({ length: c }, (_, k) => ty === 3 ? u16(at + k * 2) : ty === 4 ? u32(at + k * 4) : ty === 12 ? b.readDoubleLE(at + k * 8) : b[at + k]); }
  const W = T[256][0], H = T[257][0], tw = T[322]?.[0] ?? W, th = T[323]?.[0] ?? T[278][0], off = T[324] ?? T[273], len = T[325] ?? T[279], comp = T[259][0], pred = T[317]?.[0] ?? 1, out = new Float32Array(W * H), cols = Math.ceil(W / tw);
  off.forEach((o, i) => { if (!len[i]) return; const raw = b.subarray(o, o + len[i]), rows = T[322] ? th : Math.min(th, H - i * th), d = comp === 1 ? Buffer.from(raw) : comp === 5 ? Buffer.from(lzw(raw, tw * rows * 4)) : zlib.inflateSync(raw), F = new Float32Array(tw * rows), D = new DataView(F.buffer);
    for (let r = 0; r < rows; r++) { const s = r * tw * 4; if (pred === 3) { for (let k = 1; k < tw * 4; k++) d[s + k] = d[s + k] + d[s + k - 1] & 255; for (let k = 0; k < tw; k++) D.setUint32((r * tw + k) * 4, (d[s + k] << 24 | d[s + tw + k] << 16 | d[s + 2 * tw + k] << 8 | d[s + 3 * tw + k]) >>> 0, true); } else { let v = 0; for (let k = 0; k < tw; k++) { const x = le ? d.readUInt32LE(s + k * 4) : d.readUInt32BE(s + k * 4); v = pred === 2 ? (v + x) >>> 0 : x; D.setUint32((r * tw + k) * 4, v, true); } } }
    const x0 = i % cols * tw, y0 = Math.floor(i / cols) * th; for (let r = 0; r < rows && y0 + r < H; r++) for (let k = 0; k < tw && x0 + k < W; k++) out[(y0 + r) * W + x0 + k] = F[r * tw + k]; });
  return { W, H, H32: out, E: T[33922][3], N: T[33922][4], cell: T[33550][0] }; }

/* 게임의 한가운데가 될 곳(스위스 좌표)과 한 변의 칸 */ const E = 2637500, N = 1157000, n = 4500, cell = 2, base = 700, step = .055, dir = process.argv[2], H = new Float32Array(n * n).fill(NaN);
for (const f of fs.readdirSync(dir)) { const g = tif(dir + '/' + f), x0 = (g.E - E) / cell + n / 2, z0 = (N - g.N) / cell + n / 2; for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) { const x = x0 + i, z = z0 + j; if (x >= 0 && z >= 0 && x < n && z < n) H[z * n + x] = g.H32[j * g.W + i]; } }
if (H.some(v => !(v > base && v < base + step * 65535))) throw new Error('빈 곳이나 이상한 높이가 있다');
/* 왼쪽, 위, 왼쪽 위에서 어림한 높이와의 차이만 적는다 */ const Q = Uint16Array.from(H, v => Math.round((v - base) / step)), out = Buffer.alloc(n * n * 2); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const d = Q[k] - (i ? Q[k - 1] : 0) - (j ? Q[k - n] : 0) + (i && j ? Q[k - n - 1] : 0) << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; out[k] = z & 255; out[n * n + k] = z >> 8; }
const z = zlib.deflateSync(out, { level: 9 }); fs.writeFileSync('assets/alps.bin', z); fs.writeFileSync('assets/alps.json', JSON.stringify({ n, cell, base, step })); console.log('assets/alps.bin', (z.length / 1e6).toFixed(1) + 'MB');
