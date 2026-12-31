/* 골짜기를 채운 공기. 칸(정하지 않으면 약 79m × 60m)마다 공기의 운동 방정식을 푼다. 들어 있는 법칙은 넷뿐이다: 공기는 제 흐름에 실려 가고, 줄거나 늘지 않고(질량), 데워지면 뜨고 식으면 가라앉고, 땅에 쓸린다.
   상승기류나 난류의 자리를 정해 두지 않는다. 벽에 부딪힌 바람은 갈 곳이 위밖에 없어서 올라가고, 절벽 뒤에서는 스스로 말린다. 같은 씨앗이면 언제 어디서 돌려도 같은 바람이다 */
const { min, max, sin, cos, floor, hypot, sqrt, PI } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const NX = 80, NY = 40, NZ = 80, HX = 78.66, HY = 60, A = NX + 2, C = NZ + 2, B = NY + 2, SZ = A, SY = A * C, N = A * B * C, STEP = 5, /* 한 장면이 칸마다 담는 값의 수 */ WAY = 5;
/* 작은 소용돌이가 열을 둘레와 섞는 빠르기(m²/s), 공기의 안정된 정도(1/s², 저녁의 보통 값), 땅에 쓸리는 정도, 햇볕(W/m²) 가운데 공기를 데우는 몫, 밤하늘로 잃는 열, 1W/m² 가 1m 두께의 공기를 띄우는 가속 */
const MIX = 15, CALM = 6e-5, ROUGH = .012, SUN = 220, LOSS = 35, LIFT = 9.81 / (285 * 1.2 * 1005);
/* 가만한 공기에서 1m 오를 때 식는 만큼. 안정된 정도에서 나온다 */ export const COOL = 9.81 / 1005 - CALM * 285 / 9.81; /* 띄우는 가속(m/s²)을 둘레보다 더운 정도(도)로 */ export const HOT = 285 / 9.81;
/* 기온감률(도/km)이 이럴 때 공기가 안정된 정도. 마른 공기가 저절로 식는 만큼보다 천천히 식을수록 안정되다 */ export const stable = fall => max(0, 9.81 / 1005 - fall / 1000) * 9.81 / 285;
/* 맵을 덮는 칸. size: 가로(m), low high: 가장 낮은 땅과 높은 땅. 꼭대기 위로 바람이 넘어갈 자리를 둔다 */ export const PLAIN = { hx: HX, hy: HY, y0: 0 }, box = (size, low, high) => ({ hx: size / NX, hy: max(HY, (high + 900 - low) / NY), y0: low });
/* 칸마다의 땅 높이(칸의 바닥에서 잰 것) */ export function lay(height, { hx, y0 }) { const H = new Float32Array(A * C); for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) { let s = 0; for (let a = 0; a < 5; a++) for (let c = 0; c < 5; c++) s += height((i - 1 + (a + .5) / 5 - NX / 2) * hx, (k - 1 + (c + .5) / 5 - NZ / 2) * hx); H[i + A * k] = s / 25 - y0; } return H; }
/* 씨앗에서 수를 뽑는다 */ export const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* 그날의 바람: 부는 쪽, 세기(산꼭대기 높이, m/s), 천천히 바뀌는 결 */
export function day(seed) { const r = dice(seed), waves = n => Array.from({ length: n }, () => [2 * PI / (70 + 260 * r()), r() * 2 * PI]); return { seed, to: r() * 2 * PI, speed: 3 + 7 * r(), gust: waves(4), veer: waves(3) }; }
export const wave = (w, t) => w.reduce((s, [k, p]) => s + sin(k * t + p), 0) / sqrt(w.length);
/* 성긴 칸의 땅: 네 칸의 평균 */ export function thin(H) { const a = NX / 2 + 2, c = NZ / 2 + 2, o = new Float32Array(a * c), at = (i, k) => H[clamp(i, 0, A - 1) + A * clamp(k, 0, C - 1)]; for (let k = 0; k < c; k++) for (let i = 0; i < a; i++) o[i + a * k] = (at(2 * i - 1, 2 * k - 1) + at(2 * i, 2 * k - 1) + at(2 * i - 1, 2 * k) + at(2 * i, 2 * k)) / 4; return o; }
/* 산의 모양에서만 나오는 것. 날씨를 바꿔 다시 풀 때는 이것을 그대로 쓴다. big: 칸을 몇 배로 크게 잡는가(1 또는 2) */
export class Mould {
  constructor(H, box, big = 1) {
    const nx = this.nx = NX / big, ny = this.ny = NY / big, nz = this.nz = NZ / big, A = this.A = nx + 2, C = this.C = nz + 2, B = this.B = ny + 2, SZ = A, SY = A * C, N = this.N = A * B * C, hx = this.hx = box.hx * big, hy = this.hy = box.hy * big; this.H = H = big > 1 ? thin(H) : H; /* 압력을 고르는 횟수: 처음과 걸음마다. 성긴 칸은 금세 고르게 된다 */ this.even = big > 1 ? [60, 14] : [160, 28]; this.dry = box.y0 > 1;
    const O = this.open = new Uint8Array(N); for (let j = 1; j <= ny; j++) for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) if ((j - .5) * hy > H[i + A * k]) O[i + SZ * k + SY * j] = 1;
    const on = [], K = this.k = new Float32Array(N), rub = this.rub = new Uint8Array(N), ix = 1 / hx / hx, iy = 1 / hy / hy; for (let j = 1; j <= ny; j++) for (let k = 1; k <= nz; k++) for (let i = 1; i <= nx; i++) { const n = i + SZ * k + SY * j; if (!O[n]) continue; on.push(n); K[n] = 1 / ((O[n - 1] + O[n + 1] + O[n - SZ] + O[n + SZ]) * ix + (O[n - SY] + O[n + SY]) * iy || 1); rub[n] = 5 - O[n - 1] - O[n + 1] - O[n - SZ] - O[n + SZ] - O[n - SY]; }
    const odd = n => (n % A + floor(n / A) % C + floor(n / SY)) % 2; this.active = Int32Array.from(on); this.red = this.active.filter(n => !odd(n)); this.black = this.active.filter(n => odd(n));
    /* 땅에 닿은 칸만 데워진다 */ this.skin = this.active.filter(n => rub[n] || H[n % SY] > 1);
    /* 땅속 칸에 곁의 바람을 옮길 차례. 세 겹까지 */ const done = Uint8Array.from(O); this.under = []; for (let r = 0; r < 3; r++) { const list = []; for (let j = 0; j < B - 1; j++) for (let k = 1; k <= nz; k++) for (let i = 1; i <= nx; i++) { const n = i + SZ * k + SY * j; if (done[n]) continue; const from = [-1, 1, -SZ, SZ, SY, -SY].map(d => n + d).filter(m => m >= 0 && done[m]); if (from.length) list.push([n, from]); } for (const [n] of list) done[n] = 1; this.under.push(...list); } this.lost = []; for (let n = 0; n < N; n++) if (!done[n]) this.lost.push(n);
  }
  /* 해가 데우는 정도. sun: 해가 있는 쪽, shine: 햇볕 */
  heat(sun, shine) {
    const { A, C, hx, hy, open: O, H, rub, dry } = this, SZ = A, SY = A * C, o = new Float32Array(this.N), side = hx * hy, flat = hx * hx, V = flat * hy, l = hypot(sun[0], sun[2]);
    const lit = (x, y, z) => { for (let s = 1; s < 40; s++) { const i = Math.round(x + sun[0] / l * s), k = Math.round(z + sun[2] / l * s); if (i < 0 || k < 0 || i >= A || k >= C) return true; if (H[i + A * k] > (y - .5) * hy + s * hx * sun[1] / l) return false; } return true; };
    for (const n of this.skin) { const i = n % A, k = floor(n / A) % C, j = floor(n / SY); let warm = 0, cold = 0; for (const [d, a, s] of [[-1, side, sun[0]], [1, side, -sun[0]], [-SZ, side, sun[2]], [SZ, side, -sun[2]], [-SY, flat, sun[1]]]) if (!O[n + d]) { warm += a * max(0, s); if (d === -SY && (dry || j > 1)) cold += a; } if (rub[n] && (dry || j > 1) || H[i + A * k] > 1) o[n] = LIFT * (shine * warm * (warm && lit(i, j, k) ? 1 : 0) - LOSS * cold) / V; } return o;
  }
}
export class Flow {
  /* height(x, z): 땅의 높이. sun: 해가 있는 쪽. D: 그날의 바람, box: 칸, H: 미리 잰 땅, mould: 미리 만든 산의 모양 */
  constructor(height, sun, D, box = PLAIN, H = null, mould = new Mould(H ?? lay(height, box), box)) {
    Object.assign(this, { nx: mould.nx, ny: mould.ny, nz: mould.nz, A: mould.A, B: mould.B, C: mould.C, N: mould.N, hx: mould.hx, hy: mould.hy, y0: box.y0, H: mould.H, open: mould.open, active: mould.active, red: mould.red, black: mould.black, k: mould.k, rub: mould.rub, mould, d: D, t: 0 }); /* 안정된 정도와 햇볕. 정하지 않으면 저녁의 보통 값이다 */ this.calm = D.calm ?? CALM; this.heat = mould.heat(sun, SUN * (D.heat ?? 1)); for (const k of ['u', 'v', 'w', 'b', 'p', 'q1', 'lo', 'hi', 'un', 'vn', 'wn', 'div']) this[k] = new Float32Array(this.N);
    const { A, C, B } = this, SY = A * C, base = this.base(0); for (let j = 1; j <= this.ny; j++) for (let n = SY * j; n < SY * (j + 1); n++) { this.u[n] = base[j][0]; this.w[n] = base[j][1]; } this.wall(); this.project(mould.even[0]); }
  /* 바깥에서 불어오는 바람. 높을수록 세고 조금씩 돌아간다 */
  base(t) { const { hy } = this, { to, speed, gust, veer } = this.d, s = speed * (1 + .22 * wave(gust, t)), a = to + .16 * wave(veer, t); return this.far = Array.from({ length: this.B ?? B }, (_, j) => { const y = max(.5, j - .5) * hy, S = s * (y / 1000) ** .16, r = a + .18 * (y / 1000 - 1); return [S * cos(r), S * sin(r)]; }); }
  /* 땅을 뚫는 바람은 없다. 천장도 막혀 있다 */
  wall() { const { u, v, w, open: O, A, B, C } = this, SZ = A, SY = A * C; for (let j = 0; j < B; j++) for (let k = 0; k < C; k++) for (let i = 0, n = SZ * k + SY * j; i < A; i++, n++) { if (!i || !O[n] || !O[n - 1]) u[n] = 0; if (!k || !O[n] || !O[n - SZ]) w[n] = 0; if (j < 1 || !O[n] || !O[n - SY]) v[n] = 0; } }
  /* 한 칸에 드는 공기와 나는 공기를 맞춘다. 압력이 그 일을 한다. 가장자리는 바깥 공기와 트여 있다 */
  project(times) {
    const { u, v, w, p, div, open: O, active, k: K, hx: HX, hy: HY, nx, ny, nz, A, C } = this, SZ = A, SY = A * C, ix = 1 / HX / HX, iy = 1 / HY / HY; for (let m = 0; m < active.length; m++) { const n = active[m]; div[n] = (u[n + 1] - u[n] + w[n + SZ] - w[n]) / HX + (v[n + SY] - v[n]) / HY; }
    /* 막힌 칸의 압력은 늘 0이라 그대로 더해도 된다 */ for (let it = 0; it < times; it++) for (let c = 0; c < 2; c++) { const set = c ? this.black : this.red; for (let m = 0; m < set.length; m++) { const n = set[m], q = p[n]; p[n] = q + 1.7 * (((p[n - 1] + p[n + 1] + p[n - SZ] + p[n + SZ]) * ix + (p[n - SY] + p[n + SY]) * iy - div[n]) * K[n] - q); } }
    for (let j = 1; j <= ny; j++) for (let k = 1; k <= nz + 1; k++) for (let i = 1, n = 1 + SZ * k + SY * j; i <= nx + 1; i++, n++) { if (!O[n]) continue; if (O[n - 1] && k <= nz) u[n] -= (p[n] - p[n - 1]) / HX; if (O[n - SZ] && i <= nx) w[n] -= (p[n] - p[n - SZ]) / HX; if (O[n - SY]) v[n] -= (p[n] - p[n - SY]) / HY; }
  }
  /* q 를 흐름에 실어 dt 만큼 옮긴다. kind: 그 값이 있는 곳(0 1 2 그 축의 앞면, 3 칸 한가운데). 한 번 옮기고, 되돌려 보아 뭉개진 만큼 채우되 둘레 값을 벗어나지 않게 한다 */
  move(q, out, dt, kind) {
    const { u, v, w, open: O, q1, lo, hi, nx, ny, nz, A, B, C } = this, SZ = A, SY = A * C, XM = A - 1.001, YM = B - 1.001, ZM = C - 1.001; q1.set(q); out.set(q);
    for (let pass = 0; pass < 2; pass++) { const from = pass ? q1 : q, a = (pass ? -dt : dt) / this.hx, c = (pass ? -dt : dt) / this.hy; for (let j = 1; j <= ny; j++) for (let k = 1; k <= nz; k++) for (let n = 1 + SZ * k + SY * j, i = 1; i <= nx; i++, n++) {
      if (!O[n]) continue; let U, V, W; if (kind === 0) { U = u[n]; V = (v[n] + v[n + SY] + v[n - 1] + v[n + SY - 1]) * .25; W = (w[n] + w[n + SZ] + w[n - 1] + w[n + SZ - 1]) * .25; } else if (kind === 1) { V = v[n]; U = (u[n] + u[n + 1] + u[n - SY] + u[n - SY + 1]) * .25; W = (w[n] + w[n + SZ] + w[n - SY] + w[n - SY + SZ]) * .25; } else if (kind === 2) { W = w[n]; U = (u[n] + u[n + 1] + u[n - SZ] + u[n - SZ + 1]) * .25; V = (v[n] + v[n + SY] + v[n - SZ] + v[n - SZ + SY]) * .25; } else { U = (u[n] + u[n + 1]) * .5; V = (v[n] + v[n + SY]) * .5; W = (w[n] + w[n + SZ]) * .5; }
      let X = i - U * a, Y = j - V * c, Z = k - W * a; X = X < 0 ? 0 : X > XM ? XM : X; Y = Y < 0 ? 0 : Y > YM ? YM : Y; Z = Z < 0 ? 0 : Z > ZM ? ZM : Z; const x = X | 0, y = Y | 0, z = Z | 0, fx = X - x, fy = Y - y, fz = Z - z, m = x + SZ * z + SY * y, q0 = from[m], q1_ = from[m + 1], q2 = from[m + SZ], q3 = from[m + SZ + 1], q4 = from[m + SY], q5 = from[m + SY + 1], q6 = from[m + SY + SZ], q7 = from[m + SY + SZ + 1];
      const r = ((q0 + (q1_ - q0) * fx) * (1 - fz) + (q2 + (q3 - q2) * fx) * fz) * (1 - fy) + ((q4 + (q5 - q4) * fx) * (1 - fz) + (q6 + (q7 - q6) * fx) * fz) * fy;
      if (pass) { const s = q1[n] + .5 * (q[n] - r), l = lo[n], h = hi[n]; out[n] = s < l ? l : s > h ? h : s; } else { q1[n] = r; let l = q0, h = q0; if (q1_ < l) l = q1_; else if (q1_ > h) h = q1_; if (q2 < l) l = q2; else if (q2 > h) h = q2; if (q3 < l) l = q3; else if (q3 > h) h = q3; if (q4 < l) l = q4; else if (q4 > h) h = q4; if (q5 < l) l = q5; else if (q5 > h) h = q5; if (q6 < l) l = q6; else if (q6 > h) h = q6; if (q7 < l) l = q7; else if (q7 > h) h = q7; lo[n] = l; hi[n] = h; } } }
  }
  step(dt = STEP) {
    const { u, v, w, b, heat, open: O, active, rub, hx: HX, hy: HY, A, B, C } = this, SZ = A, SY = A * C; this.t += dt; const far = this.base(this.t);
    for (let m = 0; m < active.length; m++) { const n = active[m]; b[n] += dt * (heat[n] - this.calm * (v[n] + v[n + SY]) * .5 + MIX * (((b[n - 1] - b[n]) * O[n - 1] + (b[n + 1] - b[n]) * O[n + 1] + (b[n - SZ] - b[n]) * O[n - SZ] + (b[n + SZ] - b[n]) * O[n + SZ]) / HX / HX + ((b[n - SY] - b[n]) * O[n - SY] + (b[n + SY] - b[n]) * O[n + SY]) / HY / HY)); } for (let m = 0; m < active.length; m++) { const n = active[m]; if (O[n - SY]) v[n] += dt * (b[n] + b[n - SY]) * .5; if (rub[n]) { const s = 1 / (1 + dt * ROUGH * rub[n] * hypot(u[n], v[n], w[n]) / HY); u[n] *= s; v[n] *= s; w[n] *= s; } }
    /* 가장자리 몇 칸은 바깥 바람에 이어진다 */ const edge = 6 * this.nx / NX; for (let j = 0; j < B; j++) for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) { const e = min(i, k, A - 1 - i, C - 1 - k); if (e >= edge) { i = A - 1 - edge; continue; } const n = i + SZ * k + SY * j, r = e < 1 ? 1 : 1 - Math.exp(-dt / 25 * (1 - e / edge)); u[n] += (far[j][0] - u[n]) * r; w[n] += (far[j][1] - w[n]) * r; v[n] -= v[n] * r; b[n] -= b[n] * r; }
    this.wall(); this.move(u, this.un, dt, 0); this.move(v, this.vn, dt, 1); this.move(w, this.wn, dt, 2); this.move(b, this.div, dt, 3); u.set(this.un); v.set(this.vn); w.set(this.wn); b.set(this.div); this.wall(); this.project(this.mould.even[1]);
  }
  /* 지금의 바람을 칸 한가운데 값으로 찍는다. [동, 위, 남, 칸보다 작은 소용돌이의 세기, 둘레보다 더운 정도(도)] */
  shot() {
    const { u, v, w, b, open: O, active, hx: HX, hy: HY, A, B, C, far, mould } = this, SZ = A, SY = A * C, K = WAY, o = new Float32Array(this.N * K); for (let j = 0; j < B; j++) for (let n = SY * j; n < SY * (j + 1); n++) if (O[n]) { o[n * K] = far[j][0]; o[n * K + 2] = far[j][1]; } for (const n of active) { o[n * K] = (u[n] + u[n + 1]) / 2; o[n * K + 1] = (v[n] + v[n + SY]) / 2; o[n * K + 2] = (w[n] + w[n + SZ]) / 2; o[n * K + 4] = b[n] * HOT; }
    /* 이웃한 칸끼리 어긋난 만큼 그 사이에서 작은 소용돌이가 인다 (스마고린스키). 땅속은 아직 0이다 */ const mix = .25 * Math.cbrt(HX * HX * HY), ax = 1 / HX / HX / 4, ay = 1 / HY / HY / 4, X = K, Y = SY * K, Z = SZ * K; for (let i = 0; i < active.length; i++) { const m = active[i] * K; let s = 0; for (let c = 0; c < 3; c++) { const n = m + c, x = o[n + X] - o[n - X], y = o[n + Y] - o[n - Y], z = o[n + Z] - o[n - Z]; s += (x * x + z * z) * ax + y * y * ay; } o[m + 3] = mix * sqrt(s); }
    /* 땅속 칸에는 곁의 바람을 옮겨 둔다. 벽 바로 앞에서도 벽을 따라 흐르는 값을 읽게 된다 */ for (const [n, from] of mould.under) for (let l = 0; l < K; l++) { let s = 0; for (const m of from) s += o[m * K + l]; o[n * K + l] = s / from.length; } for (const n of mould.lost) { const j = floor(n / SY); o[n * K] = far[j][0]; o[n * K + 2] = far[j][1]; } return o;
  }
}
