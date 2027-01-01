/* 땅과 나무의 새 그림을 받으려고 내는 밑그림 둘. 브라우저에서 돈다: const m = await import('/tools/land-atlas.js'); m.ground(), m.tree() → 캔버스(2048)
   땅: 3×3 칸, 칸 하나가 위에서 내려다본 3m × 3m. 칸 사이는 자홍 띠다
     0 골짜기 풀밭   1 마른 고산 풀   2 숲 바닥
     3 자갈 비탈     4 다져진 마당 흙 5 자갈길
     6 아스팔트      7 석회암 겉      8 냇가 자갈
   나무: 2×2 칸. 자리는 leaf.js 와 같고, 잎의 바탕은 자홍이다
     0 가문비 가지   1 가문비 가지    2 넓은잎 다발   3 껍질 */
import { sheet } from './leaf.js';
export const SIDE = 2048, GUT = 16, CELL = (SIDE - GUT * 4) / 3; let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, { PI, sin, cos, floor, hypot } = Math;
export function ground() {
  const c = new OffscreenCanvas(SIDE, SIDE), x = c.getContext('2d'), M = CELL / 3, hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`; x.fillStyle = '#f0f'; x.fillRect(0, 0, SIDE, SIDE);
  const cell = (i, base, draw) => { const X = GUT + i % 3 * (CELL + GUT), Y = GUT + floor(i / 3) * (CELL + GUT); x.save(); x.beginPath(); x.rect(X, Y, CELL, CELL); x.clip(); x.translate(X, Y); x.fillStyle = base; x.fillRect(0, 0, CELL, CELL); draw(); x.restore(); };
  /* 변을 넘는 것은 맞은편에도 그린다 */ const wrap = (px, py, R, f) => { for (const a of [-CELL, 0, CELL]) for (const b of [-CELL, 0, CELL]) { const X = px + a, Y = py + b; if (X > -R && X < CELL + R && Y > -R && Y < CELL + R) { x.save(); x.translate(X, Y); f(); x.restore(); } } };
  const blade = (n, h, s, l, len) => { for (let i = 0; i < n; i++) { const a = r() * 2 * PI, L = len * M * (.5 + r()), C = hsl(h[0] + (h[1] - h[0]) * r(), s, l[0] + (l[1] - l[0]) * (i / n * .6 + r() * .4)), b = r() - .5; wrap(r() * CELL, r() * CELL, L, () => { x.rotate(a); x.strokeStyle = C; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, b * L * .5, L, b * L); x.stroke(); }); } };
  /* 돌: 모난 덩이. size 는 지름(m)의 범위 */ const stones = (n, size, tone, round = 0) => { for (let i = 0; i < n; i++) { const R = (size[0] + (size[1] - size[0]) * r() ** 2.5) * M / 2, k = 5 + floor(r() * 4), A = Array.from({ length: k }, (_, j) => [(j + (round ? 0 : (r() - .5) * .6)) / k * 2 * PI, R * (round ? 1 : .75 + .35 * r())]), C = tone(r(), i / n), q = .6 + .4 * r(), t = r() * PI; wrap(r() * CELL, r() * CELL, R * 1.3, () => { x.rotate(t); x.scale(1, q); const path = d => { x.beginPath(); if (round) x.ellipse(d, d, R, R * .9, 0, 0, 2 * PI); else { A.forEach(([a, l], j) => x[j ? 'lineTo' : 'moveTo'](cos(a) * l + d, sin(a) * l + d)); x.closePath(); } x.fill(); }; x.fillStyle = 'rgba(20,18,16,.55)'; path(R * .12); x.fillStyle = C; path(0); }); } };
  const dust = (n, tone, s = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = tone(r()); x.fillRect(r() * CELL, r() * CELL, s * (.5 + r()), s * (.5 + r())); } };
  cell(0, hsl(88, 34, 16), () => { blade(9000, [78, 104], 42, [20, 38], .07); for (let i = 0; i < 60; i++) { const C = r() < .6 ? '#e9e4d2' : '#e0c23a'; wrap(r() * CELL, r() * CELL, 6, () => { x.fillStyle = C; x.beginPath(); x.arc(0, 0, 3.2, 0, 2 * PI); x.fill(); }); } });
  cell(1, hsl(52, 22, 24), () => { blade(7000, [44, 72], 30, [26, 48], .06); stones(26, [.03, .12], a => hsl(40, 5, 46 + 18 * a)); });
  cell(2, hsl(28, 24, 15), () => { blade(7000, [22, 34], 36, [16, 32], .025); for (let i = 0; i < 34; i++) { const a = r() * PI, L = (.1 + .3 * r()) * M; wrap(r() * CELL, r() * CELL, L, () => { x.rotate(a); x.strokeStyle = hsl(28, 20, 26); x.lineWidth = 4; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L / 2, 6); x.stroke(); }); } for (let i = 0; i < 16; i++) { const R = (.05 + .12 * r()) * M; wrap(r() * CELL, r() * CELL, R * 2, () => { for (let k = 0; k < 90; k++) { const a = r() * 6.3, d = R * r() ** .5; x.fillStyle = hsl(86, 40, 20 + 14 * r()); x.fillRect(cos(a) * d, sin(a) * d, 4, 4); } }); } });
  cell(3, hsl(38, 5, 24), () => stones(1500, [.03, .34], (a, t) => hsl(38, 5, 42 + 26 * a)));
  cell(4, hsl(34, 16, 38), () => { dust(9000, a => hsl(34, 14, 30 + 22 * a), 3); stones(150, [.008, .035], a => hsl(36, 6, 46 + 20 * a)); });
  cell(5, hsl(36, 9, 40), () => stones(5200, [.012, .05], a => hsl(36, 7, 44 + 26 * a)));
  cell(6, hsl(220, 3, 30), () => { dust(26000, a => hsl(220, 3, 20 + 30 * a), 2.4); });
  cell(7, hsl(40, 7, 62), () => { for (let i = 0; i < 260; i++) { const w = (.2 + .9 * r()) * M, h = (.05 + .25 * r()) * M, C = hsl(40, 6, 48 + 28 * r()), a = (r() - .5) * .5; wrap(r() * CELL, r() * CELL, w, () => { x.rotate(a); x.fillStyle = C; x.fillRect(-w / 2, -h / 2, w, h); }); } for (let i = 0; i < 26; i++) { const L = (.3 + 1.1 * r()) * M, a = r() < .7 ? (r() - .5) * .5 : PI / 2 + (r() - .5) * .5; wrap(r() * CELL, r() * CELL, L, () => { x.rotate(a); x.strokeStyle = hsl(40, 6, 20); x.lineWidth = 1.5 + 2.5 * r(); x.beginPath(); x.moveTo(-L / 2, 0); for (let k = 1; k < 7; k++) x.lineTo(-L / 2 + L * k / 6, (r() - .5) * 16); x.stroke(); }); } });
  cell(8, hsl(36, 8, 32), () => stones(1100, [.05, .28], a => hsl(30 + 180 * (a > .8), 5, 44 + 30 * a), 1)); return c;
}
export function tree() { const s = sheet(), c = new OffscreenCanvas(SIDE, SIDE), x = c.getContext('2d'); x.fillStyle = '#f0f'; x.fillRect(0, 0, SIDE, SIDE); x.drawImage(s, 0, 0, SIDE, SIDE); return c; }
