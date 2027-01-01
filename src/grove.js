/* 땅에 선 나무와 흩어진 바위. 어디에 무엇이 서는지와, 몸이 거기에 닿으면 어떻게 되는지를 정한다. 화면은 모른다(그리기는 woods.js).
   자리를 손으로 놓지 않는다. 비탈, 높이, 벼랑 밑인가에서 나오는 빽빽함의 지도 하나가 나무의 자리와 숲 바닥의 색(paint.js)을 함께 정한다. 그래서 먼 숲의 색과 가까운 나무가 어긋나지 않는다.
   같은 맵이면 언제 어디서 심어도 같은 숲이다. 보이는 것과 부딪히는 것도 같다 */
const { floor, round, min, max, hypot, abs, sqrt, sin, cos, PI, imul } = Math, clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
/* 나무 한 그루가 설 수 있는 칸(m)과, 한 묶음의 칸 수(한 변). 묶음은 그릴지 말지를 한꺼번에 정하는 단위다 */ export const GAP = 5, SIDE = 8, LUMP = GAP * SIDE;
/* 바위 한 덩이의 칸(m) */ export const LOOSE = 8, HEAP = LOOSE * SIDE;
/* 칸의 번호에서 0~1 */ export const toss = (i, j, k) => { let t = imul(i, 374761393) ^ imul(j, 668265263) ^ imul(k, 1274126177); t = imul(t ^ t >>> 13, 1103515245); t = imul(t ^ t >>> 16, 2654435761 | 0); return ((t ^ t >>> 15) >>> 0) / 4294967296; };

/* ── 모양 ── 높이 1 로 본 나무. 0~2 가문비나무 셋, 3 넓은잎나무, 4 잎이 진 넓은잎나무(season.js 가 철마다 3 과 4 를 바꾼다) */
export const KINDS = 5, BROAD = 3, BARE = 4, /* 꼭대기의 반지름(키의 몇 배) */ TIP = .0015; /* 키의 t 되는 높이에서 줄기의 반지름. 땅에 닿는 데는 뿌리로 벌어진다 */ export const bole = t => (STEM - TIP) * (1 - max(0, t)) * (1 + .8 * Math.exp(-max(0, t) * 70)) + TIP;
/* 키의 t 되는 높이에서 잎이 닿는 반지름(키의 몇 배) */ export const crown = (kind, t) => kind >= BROAD ? (t < .22 || t > 1 ? 0 : .30 * sqrt(max(0, 1 - ((t - .61) / .39) ** 2))) : t < .06 || t > 1 ? 0 : [.150, .175, .130][kind] * (1 - t) ** .7 + .006;
/* 잎과 잔가지가 찬 자리의 무게(kg/m³). 지나가는 몸은 이만한 것을 밀치며 간다 */ const LEAFY = [3.2, 3.2, 3.2, 2, /* 잎이 지면 잔가지만 남는다 */ 1.1];
/* 바위는 여러 면으로 깎인 볼록한 덩이다. 면마다 [바깥쪽(x y z), 가운데에서의 거리]. 크기 1 */
export const BOULDERS = 4, FACETS = Array.from({ length: BOULDERS }, (_, k) => { const F = [], n = 34; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.399963 + k * 1.7, r = sqrt(1 - y * y), v = [r * cos(a) + (toss(i, k, 11) - .5) * .5, y + (toss(i, k, 12) - .5) * .5, r * sin(a) + (toss(i, k, 13) - .5) * .5], l = hypot(...v); /* 조금 납작하고 한쪽으로 길다 */ F.push([v[0] / l, v[1] / l, v[2] / l, (.70 + .22 * toss(i, k, 14)) * hypot(v[0] / l * 1.15, v[1] / l * .72, v[2] / l * .92)]); } return F; });
/* 가운데에서 그쪽(단위 길이) 겉면까지 */ export const reach = (kind, x, y, z) => { let r = 1.4; for (const [a, b, c, d] of FACETS[kind]) { const k = a * x + b * y + c * z; if (k > 1e-6) r = min(r, d / k); } return r; };

/* ── 심기 ── */
/* 나무를 심은 맵과, 나무가 못 자라는 높이(m) */ export const WOODS = { lauterbrunnen: 2150 };
/* 나무가 빽빽한 정도(0~1). steep: 비탈(높이÷거리), h: 해발, wild: 얼룩(0~1), tree: 나무가 못 자라는 높이. 너무 누운 데는 풀밭이고, 너무 선 데는 바위다 */
export function dense(steep, h, wild, tree) { /* 숲은 한계 높이의 위아래 150m 에서 성겨지다 끝난다. 끝은 자리마다 150m 쯤 오르내린다 */ const alp = clamp((h - tree + 150 + (wild - .5) * 300) / 300, 0, 1), wood = clamp((steep - .22 + (wild - .5) * .9) / .2, 0, 1), bare = clamp((steep + (wild - .5) * .4 - .82) / .3, 0, 1); return wood * (1 - alp) * (1 - bare); }
/* 그 높이에 선 나무들의 보통 키(m). 높이 올라갈수록 작다 */ export const canopy = (y, tree) => (6 + 21 * sqrt(clamp((tree - y) / 900, 0, 1))) * .9 + 1.5; canopy.glsl = '((6.+21.*sqrt(clamp((treeY-y)/900.,0.,1.)))*.9+1.5)';
/* 칸마다의 난수를 부드럽게 이은 얼룩(0~1) */ const patch = (x, z, k) => { const i = floor(x), j = floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(toss(i, j, k), toss(i + 1, j, k), u), mix(toss(i, j + 1, k), toss(i + 1, j + 1, k), u), v); };
/* 빽빽함의 지도. PLOT m 마다 한 점(0~255). 나무의 자리와 숲 바닥의 색이 이것을 함께 읽는다 */ export const PLOT = 10; export function plots({ half, at, tree }) { const W = floor(2 * half / PLOT), D = new Uint8Array(W * W), e = 6; for (let j = 0, c = 0; j < W; j++) for (let i = 0; i < W; i++, c++) { const x = clamp((i + .5) * PLOT - half, e - half, half - e), z = clamp((j + .5) * PLOT - half, e - half, half - e), s = hypot(at(x + e, z) - at(x - e, z), at(x, z + e) - at(x, z - e)) / 2 / e; D[c] = round(255 * dense(s, at(x, z), patch(x / 90, z / 90, 31) * .6 + patch(x / 23, z / 23, 32) * .4, tree)); } return { D, W }; }
const read = ({ D, W }, half) => (x, z) => { const a = clamp((x + half) / PLOT - .5, 0, W - 1.001), b = clamp((z + half) / PLOT - .5, 0, W - 1.001), i = floor(a), j = floor(b), u = a - i, v = b - j, k = j * W + i; return mix(mix(D[k], D[k + 1], u), mix(D[k + W], D[k + W + 1], u), v) / 255; };
/* at(x, z): 땅의 높이, map: 빽빽함의 지도, wet(x, z): 물인가, spots: 사람이 뛰는 자리. 돌려주는 것
   T: 나무 [동, 밑동의 해발, 남, 종류 × 64 + 키], t: 묶음마다 처음 번호(끝은 다음 묶음의 처음), R: 바위 [동, 가운데의 해발, 남, 크기, 도는 각, 종류, 0, 0], r: 그 묶음 */
/* 0~63 을 묶음(I, J)마다 다르게 섞은 차례. 걸음마다 되돌릴 수 있는 셈이라 겹치는 번호가 없다 */ export const mingle = (o, I, J) => { const k = floor(toss(I, J, 8) * 4096); let n = o * (k % 32 * 2 + 1) + (k >> 5) & 63; n ^= n >> 3; n = n * ((k >> 3) % 32 * 2 + 1) + (k >> 2) & 63; return n ^ n >> 2; };
/* 사람이 뛰는 자리와 달려 나갈 앞은 비어 있다. 실제로도 그런 자리에서만 뛴다 */ const open = (spots, x, z, far = 14) => { for (const s of spots) { const dx = x - s.x, dz = z - s.z, d = hypot(dx, dz); if (d < far) return false; const on = -sin(s.yaw) * dx - cos(s.yaw) * dz; if (d < 60 && on > 0 && on > d * .85) return false; } return true; };
/* cover: 실제로 덮은 것(cover.js). 있으면 나무와 덤불은 지도에 있는 데에만 서고, 길과 물에는 아무것도 놓이지 않는다 */
export function sow({ half, at, wet: lake = () => false, tree, spots = [], cover = null, map = cover ? cover.thick : plots({ half, at, tree }) }) {
  const wood = cover ? read({ D: cover.tree, W: cover.Q }, half) : read(map, half), brush = cover ? read({ D: cover.bush, W: cover.Q }, half) : () => 0, wet = cover ? (x, z) => lake(x, z) || cover.bar(x, z) : lake, alone = new Map(), T = [], R = [], M = floor(2 * half / LUMP), Q = floor(2 * half / HEAP), t = new Uint32Array(M * M + 1), r = new Uint32Array(Q * Q + 1), slope = (x, z, e = 4) => [(at(x + e, z) - at(x - e, z)) / 2 / e, (at(x, z + e) - at(x, z - e)) / 2 / e];
  cover?.dots('lone', (x, z, n) => { const c = floor((z + half) / LUMP) * M + floor((x + half) / LUMP); if (x + half < M * LUMP && z + half < M * LUMP) alone.has(c) ? alone.get(c).push([x, z, n]) : alone.set(c, [[x, z, n]]); });
  for (let J = 0, c = 0; J < M; J++) for (let I = 0; I < M; I++, c++) { t[c] = T.length / 4; /* 묶음 안에서는 자리와 상관없는 차례로 적는다. 멀어서 앞의 몇 그루만 그려도 고르게 남는다. 차례는 묶음마다 다르다. 같으면 먼 숲이 줄지어 선다 */ for (let o = 0; o < SIDE * SIDE; o++) { const n = mingle(o, I, J), a = n % SIDE, b = n >> 3;
    const i = I * SIDE + a, j = J * SIDE + b, x = (i + toss(i, j, 1)) * GAP - half, z = (j + toss(i, j, 2)) * GAP - half, w = wood(x, z), low = toss(i, j, 3) > w * .9; if (low && toss(i, j, 7) >= brush(x, z) * .9 || abs(x) > half - 12 || abs(z) > half - 12 || wet(x, z) || !open(spots, x, z)) continue;
    const y = at(x, z), [p, q] = slope(x, z); if (hypot(p, q) > 1.35) continue;
    /* 덤불. 이 높이의 비탈을 덮는 것은 사람 키를 조금 넘는 초록오리나무다 */ if (low) { T.push(x, y - hypot(p, q) * .15, z, BROAD * 64 + mix(1.6, 3.6, toss(i, j, 5))); continue; }
    grow(x, y, z, hypot(p, q), i, j); }
    /* 지도에 한 그루씩 적힌 나무 */ for (const [x, z, n] of alone.get(c) || []) { if (T.length / 4 - t[c] >= SIDE * SIDE) break; const y = at(x, z), [p, q] = slope(x, z); if (hypot(p, q) < 1.6 && !lake(x, z) && open(spots, x, z)) grow(x, y, z, hypot(p, q), n, 7919); } }
  function grow(x, y, z, s, i, j) { /* 높이 올라갈수록 작고 듬성하다. 골짜기에는 넓은잎나무가 섞인다 */ const k = clamp((tree - y) / 900, 0, 1), broad = toss(i, j, 4) < .5 * clamp((1350 - y) / 350, 0, 1), age = toss(i, j, 5), h = broad ? mix(9, 21, age) : mix(6, 27, sqrt(k)) * mix(.5, 1.15, age ** .7) + 1.5; T.push(x, y - s * .25, z, (broad ? BROAD : floor(toss(i, j, 6) * 3)) * 64 + h); }
  t[M * M] = T.length / 4;
  for (let J = 0, c = 0; J < Q; J++) for (let I = 0; I < Q; I++, c++) { r[c] = R.length / 8; for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++) {
    const i = I * SIDE + a, j = J * SIDE + b, u = toss(i, j, 21), x = (i + toss(i, j, 22)) * LOOSE - half, z = (j + toss(i, j, 23)) * LOOSE - half; if (u > .34 || abs(x) > half - 12 || abs(z) > half - 12) continue; const [p, q] = slope(x, z), s = hypot(p, q); if (s > 1.1) continue;
    /* 벼랑에서 떨어진 것이 그 밑에 쌓인다. 비탈을 거슬러 올라가며 벼랑을 찾는다 */ let much = .006, big = 0; if (s > .12) { let X = x, Z = z, g = [p, q]; for (let n = 1; n < 10; n++) { const l = hypot(...g) || 1; X += g[0] / l * 16; Z += g[1] / l * 16; if (abs(X) > half - 20 || abs(Z) > half - 20) break; g = slope(X, Z, 5); if (hypot(...g) > 1.5) { much = .34 * (1 - n / 12); big = 1 - n / 12; break; } } }
    /* 나무가 못 자라는 데부터는 자갈밭이다 */ const y = at(x, z); much = max(much, .10 * clamp((y - tree) / 300, 0, 1) * (s < .8 ? 1 : .4)); /* 풀이 덮은 데에는 구르는 바위가 드물다 */ if (cover) much *= 1 - .9 * cover.at(x, z, 3); if (u > much || wet(x, z) || !open(spots, x, z, 9)) continue;
    /* 큰 것은 드물다: 작은 것이 열이면 두 배 큰 것은 둘쯤 */ const size = min(4.2, .32 * (.03 + .97 * toss(i, j, 24)) ** -.45 * (1 + big)); /* 셋에 하나쯤은 땅에 묻혀 있고, 비탈에서는 더 묻힌다 */ R.push(x, y + size * (.05 - .4 * s), z, size, toss(i, j, 25) * 2 * PI, floor(toss(i, j, 26) * BOULDERS), 0, 0); } }
  r[Q * Q] = R.length / 8; return { T: Float32Array.from(T), t, R: Float32Array.from(R), r, M, Q, half, map, tree };
}

/* ── 부딪히기 ── 둘레의 것만 골라 묻는다. 고른 것은 그 자리를 벗어날 때까지 다시 고르지 않는다 */
const CELL = 4, FAR = 1e9, /* 줄기에서 이만큼(m) 안에서는 휜 것까지 따진다 */ NIGH = 6, STILL = [0, 0];
export class Grove {
  constructor(o) { Object.assign(this, o); this.kept = new Map(); this.bent = new Map(); /* 둘레의 바람(air.js)과, 수관 1m² 에 얹힌 눈(kg) */ this.air = null; this.load = null; }
  /* 네모 안에 걸치는 묶음의 나무와 바위. f(번호) */
  trees(x0, z0, x1, z1, f) { this.each(this.t, this.M, LUMP, x0, z0, x1, z1, f); } rocks(x0, z0, x1, z1, f) { this.each(this.r, this.Q, HEAP, x0, z0, x1, z1, f); }
  each(s, M, w, x0, z0, x1, z1, f) { const h = this.half, a = max(0, floor((x0 + h) / w)), b = min(M - 1, floor((x1 + h) / w)), c = max(0, floor((z0 + h) / w)), d = min(M - 1, floor((z1 + h) / w)); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) for (let k = s[j * M + i], e = s[j * M + i + 1]; k < e; k++) f(k); }
  /* 둘레 r 안에 줄기나 바위가 있을 수 있는 것들 */
  list(x0, z0, x1, z1, r) { const { T, R } = this, L = []; this.trees(x0 - r, z0 - r, x1 + r, z1 + r, k => { const i = k * 4; if (T[i + 3] && T[i] > x0 - r && T[i] < x1 + r && T[i + 2] > z0 - r && T[i + 2] < z1 + r) L.push(~k); }); this.rocks(x0 - r - 6, z0 - r - 6, x1 + r + 6, z1 + r + 6, k => { const i = k * 8, s = R[i + 3] * 1.4 + r; if (R[i] > x0 - s && R[i] < x1 + s && R[i + 2] > z0 - s && R[i + 2] < z1 + s) L.push(k); }); return L; }
  close(x, z) { const i = floor(x / CELL), j = floor(z / CELL), k = i * 65536 + j; let L = this.kept.get(k); if (!L) { if (this.kept.size > 400) this.kept.clear(); this.kept.set(k, L = this.list(i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL, 1.2)); } return L; }
  /* 지금 나무 k 의 꼭대기가 밀려난 만큼 [동, 남]. 같은 때에는 다시 셈하지 않는다 */ lean(k) { const { air } = this; if (!air?.felt) return STILL; let o = this.bent.get(k); if (o && o[2] === air.t && o[3] === air) return o; const { T } = this, i = k * 4, h = T[i + 3] % 64, y = T[i + 1] + h * HUB, W = air.mean(T[i], y, T[i + 2]), [x, z] = bend(h, floor(T[i + 3] / 64), W, air.waves(T[i], y, T[i + 2]), this.load?.(T[i], T[i + 2]) || 0); if (this.bent.size > 500) this.bent.clear(); this.bent.set(k, o = [x * air.grow, z * air.grow, air.t, air]); return o; }
  /* 하나까지의 거리. 속이면 음수. n: 그 면이 보는 쪽. 나무는 줄기만 단단하다 */
  one(k, p, n) {
    if (k < 0) { const { T } = this, i = ~k * 4, h = T[i + 3] % 64, y = p[1] - T[i + 1]; let dx = p[0] - T[i], dz = p[2] - T[i + 2], d = hypot(dx, dz) || 1e-9; /* 휜 줄기. 멀면 휜 만큼은 따지지 않는다 */ if (d < NIGH && y > 0) { const b = this.lean(~k), t = min(1, y / h) ** 2; dx -= b[0] * t; dz -= b[1] * t; d = hypot(dx, dz) || 1e-9; } if (y > h) { const l = hypot(d, y - h); n[0] = dx / l; n[1] = (y - h) / l; n[2] = dz / l; return l; } n[0] = dx / d; n[1] = 0; n[2] = dz / d; return d - bole(y / h) * h; }
    const { R } = this, i = k * 8, s = R[i + 3], a = R[i + 4], c = cos(a), q = sin(a), X = p[0] - R[i], y = p[1] - R[i + 1], Z = p[2] - R[i + 2], x = c * X - q * Z, z = q * X + c * Z; let best = -FAR, f = null; for (const g of FACETS[R[i + 5]]) { const d = g[0] * x + g[1] * y + g[2] * z - g[3] * s; if (d > best) { best = d; f = g; } } n[0] = c * f[0] + q * f[2]; n[1] = f[1]; n[2] = -q * f[0] + c * f[2]; return best;
  }
  /* 이미 d 만큼 가까운 것이 있을 때, 그보다 가까운 것 */ nearer(L, p, n, d) { const m = this.m ||= [0, 0, 0]; for (const k of L) { const l = this.one(k, p, m); if (l < d) { d = l; n[0] = m[0]; n[1] = m[1]; n[2] = m[2]; } } return d; }
  /* q 에서 d 보다 가까운 것의 이름 */ what(q, d) { const m = [0, 0, 0]; let w; for (const k of this.close(q[0], q[2])) { const l = this.one(k, q, m); if (l < d) { d = l; w = k < 0 ? 'tree' : 'rock'; } } return w; }
  /* (x, z)에서 y 아래로 처음 만나는 바위의 윗면. 없으면 -FAR */
  top(x, z, y, n) { let best = -FAR; const { R } = this; for (const k of this.close(x, z)) { if (k < 0) continue; const i = k * 8, s = R[i + 3], a = R[i + 4], c = cos(a), q = sin(a), X = x - R[i], Z = z - R[i + 2], u = c * X - q * Z, w = q * X + c * Z; let lo = -FAR, hi = FAR, f = null; for (const g of FACETS[R[i + 5]]) { const d = g[3] * s - g[0] * u - g[2] * w; if (abs(g[1]) < 1e-6) { if (d < 0) { hi = -FAR; break; } } else if (g[1] > 0) { const h = d / g[1]; if (h < hi) { hi = h; f = g; } } else lo = max(lo, d / g[1]); } if (hi <= lo) continue; const h = hi + R[i + 1]; if (lo + R[i + 1] <= y && h > best) { best = h; if (n) { n[0] = c * f[0] + q * f[2]; n[1] = f[1]; n[2] = -q * f[0] + c * f[2]; } } } return best; }
  /* 그 자리에 찬 잎과 잔가지와 거기 얹힌 눈(kg/m³). 눈만은 hung 에 적는다. 수관 1m² 의 눈이 원뿔(넓은잎나무는 럭비공) 속에 고루 얹힌 것으로 본다 */
  leaf(x, y, z) { const { T } = this, w = 7, load = this.load?.(x, z) || 0; let m = 0, s = 0; this.trees(x - w, z - w, x + w, z + w, k => { const i = k * 4, h = T[i + 3] % 64, t = (y - T[i + 1]) / h; if (!(t >= 0 && t <= 1)) return; const kind = floor(T[i + 3] / 64), r = crown(kind, t) * h, b = this.lean(k), d = hypot(x - T[i] - b[0] * t * t, z - T[i + 2] - b[1] * t * t); if (d < r) { const e = min(1, (r - d) / .4); m = max(m, LEAFY[kind] * e); s = max(s, load / h * (kind === BARE ? 1.92 * HOLDS : kind === BROAD ? 1.92 : 3) * e); } }); this.hung = s; return m + s; }
  /* q 에서 d 만큼 가는 길. t: 땅에 닿은 비율(없으면 -1). 그보다 먼저 닿는 것이 있으면 그 비율. crowns: 잎도 막는가 */
  sweep(q, d, t, crowns) { let hit = t < 0 ? 1 : t; const l = hypot(d[0], d[1], d[2]) || 1e-9, m = [0, 0, 0], at = [0, 0, 0], X = q[0] + d[0], Z = q[2] + d[2], L = l < 2 && !crowns ? this.close(q[0], q[2]) : this.list(min(q[0], X), min(q[2], Z), max(q[0], X), max(q[2], Z), crowns ? 7 : .6); for (const k of L) for (let s = 0, i = 0; i < 80; i++) { for (let c = 0; c < 3; c++) at[c] = q[c] + d[c] * s; let g = this.one(k, at, m); if (crowns && k < 0) g = min(g, this.shade(k, at)); if (g < 1e-3) { /* 이미 닿아 있어도 멀어지는 길은 막지 않는다 */ if (s > 0 || d[0] * m[0] + d[1] * m[1] + d[2] * m[2] < 0) hit = t = s; break; } s += g / l; if (s >= hit) break; } return t; }
  /* 잎이 닿는 데까지의 거리(어림, 넘지는 않는다). 맨가지는 빛을 막지 않는다 */ shade(k, p) { const { T } = this, i = ~k * 4; if (T[i + 3] >= BARE * 64) return FAR; const h = T[i + 3] % 64, kind = floor(T[i + 3] / 64), d = hypot(p[0] - T[i], p[2] - T[i + 2]), y = p[1] - T[i + 1]; if (y > h || y < 0) return hypot(max(0, d - .3 * h), y > h ? y - h : -y); const r = crown(kind, y / h) * h; return r ? (d - r) * .8 : max(.3, d - .3 * h); }
  /* 숲 한가운데를 뛸 자리로 고르면 그 둘레를 비운다. 비운 나무의 번호를 준다 */ fell(s) { const { T } = this, off = []; this.trees(s.x - 60, s.z - 60, s.x + 60, s.z + 60, k => { if (T[k * 4 + 3] && !open([s], T[k * 4], T[k * 4 + 2])) { T[k * 4 + 3] = 0; off.push(k); } }); if (off.length) this.kept.clear(); return off; }
  /* 둘레 r 안에 나무도 바위도 없는가 */ clear(x, z, r) { return !this.list(x, z, x, z, r).length; }
}
import { bend, HUB, STEM, HOLDS } from './sway.js'; import { coatAt } from './coat.js';
/* 땅에 숲을 얹는다. 땅은 하던 대로 같은 질문에 답하고, 답에 나무와 바위가 더해진다 */
export function plant(p, data) {
  /* 숲이 없던 땅. 배열은 함께 쓴다 */ const land = Object.assign(Object.create(Object.getPrototypeOf(p)), p), G = new Grove(data), o = {}; /* 나무는 그 땅에 부는 바람을 맞는다 */ Object.defineProperty(G, 'air', { get: () => p.air || null }); G.load = (x, z) => p.snow?.c ? coatAt(p.snow.c, x, z, o).load : 0; return Object.assign(p, {
    grove: G, /* 숲이 빽빽한 정도(0~1)와 나무의 키(m). 바람이 묻는다 */ wood: G.map ? read(G.map, G.half) : () => 0, canopy: (x, z) => canopy(land.bed(x, z), G.tree),
    /* 밟고 서는 것은 땅과 바위다 */ bed: (x, z, y = FAR) => max(land.bed(x, z), G.top(x, z, y)),
    normal: (x, z, o = [0, 0, 0], e = 1.5, y = FAR) => { land.normal(x, z, o, e); /* 바위보다 넓게 잴 때는 바위가 보이지 않는다 */ if (e < 1) { const m = [0, 0, 0]; if (G.top(x, z, y, m) > land.bed(x, z)) for (let i = 0; i < 3; i++) o[i] = m[i]; } return o; },
    gap: (q, n, e, water) => G.nearer(G.close(q[0], q[2]), q, n, land.gap(q, n, e, water)),
    clear: (q, n) => { const d = land.clear(q, n), r = min(d, 24); return G.nearer(G.list(q[0], q[2], q[0], q[2], r), q, n, d); },
    sweep: (q, d, solid) => G.sweep(q, d, land.sweep(q, d, solid)),
    /* 눈과 빛줄기는 잎도 뚫지 못한다 */ see: (q, d) => G.sweep(q, d, land.sweep(q, d), true),
    leaf: (x, y, z) => G.leaf(x, y, z),
    /* 그 자리에서 가장 가까운 것의 이름 */ what: q => G.what(q, land.gap(q, [0, 0, 0])) ?? land.what?.(q)
  });
}
