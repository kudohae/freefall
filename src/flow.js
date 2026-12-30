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
export class Flow {
  /* height(x, z): 땅의 높이. sun: 해가 있는 쪽. D: 그날의 바람, box: 칸, H: 미리 잰 땅 */
  constructor(height, sun, D, box = PLAIN, H = lay(height, box)) {
    Object.assign(this, box); const HX = this.hx, HY = this.hy, dry = this.y0 > 1; this.d = D; this.t = 0; /* 안정된 정도와 햇볕. 정하지 않으면 저녁의 보통 값이다 */ this.calm = D.calm ?? CALM; const shine = SUN * (D.heat ?? 1); const f = () => new Float32Array(N); this.u = f(); this.v = f(); this.w = f(); this.b = f(); this.p = f(); this.q1 = f(); this.q2 = f(); this.un = f(); this.vn = f(); this.wn = f(); this.div = f(); this.heat = f(); this.rub = new Uint8Array(N); this.open = new Uint8Array(N); this.H = H;
    for (let j = 1; j <= NY; j++) for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) if ((j - .5) * HY > this.H[i + A * k]) this.open[i + SZ * k + SY * j] = 1;
    const lit = (x, y, z) => { const l = hypot(sun[0], sun[2]); for (let s = 1; s < 40; s++) { const X = x + sun[0] / l * s, Z = z + sun[2] / l * s, i = Math.round(X), k = Math.round(Z); if (i < 0 || k < 0 || i >= A || k >= C) return true; if (this.H[i + A * k] > (y - .5) * HY + s * HX * sun[1] / l) return false; } return true; };
    const O = this.open, side = HX * HY, flat = HX * HX, V = HX * HX * HY; for (let j = 1; j <= NY; j++) for (let k = 1; k <= NZ; k++) for (let i = 1; i <= NX; i++) { const n = i + SZ * k + SY * j; if (!O[n]) continue; let warm = 0, cold = 0, touch = 0; for (const [d, a, s] of [[-1, side, sun[0]], [1, side, -sun[0]], [-SZ, side, sun[2]], [SZ, side, -sun[2]], [-SY, flat, sun[1]]]) if (!O[n + d]) { touch++; warm += a * max(0, s); if (d === -SY && (dry || j > 1)) cold += a; } this.rub[n] = touch; if (touch && (dry || j > 1) || this.H[i + A * k] > 1) this.heat[n] = LIFT * (shine * warm * (lit(i, j, k) ? 1 : 0) - LOSS * cold) / V; }
    this.active = []; for (let j = 1; j <= NY; j++) for (let k = 1; k <= NZ; k++) for (let i = 1; i <= NX; i++) { const n = i + SZ * k + SY * j; if (O[n]) this.active.push(n); } this.active = Int32Array.from(this.active); this.red = this.active.filter(n => (n % A + floor(n / A) % C + floor(n / SY)) % 2 === 0); this.black = this.active.filter(n => (n % A + floor(n / A) % C + floor(n / SY)) % 2 === 1);
    this.near = new Float32Array(this.active.length); const base = this.base(0); for (let j = 1; j <= NY; j++) for (let n = SY * j; n < SY * (j + 1); n++) { this.u[n] = base[j][0]; this.w[n] = base[j][1]; } this.wall(); this.project(160); }
  /* 바깥에서 불어오는 바람. 높을수록 세고 조금씩 돌아간다 */
  base(t) { const HY = this.hy, { to, speed, gust, veer } = this.d, s = speed * (1 + .22 * wave(gust, t)), a = to + .16 * wave(veer, t); return this.far = Array.from({ length: B }, (_, j) => { const y = max(.5, j - .5) * HY, S = s * (y / 1000) ** .16, r = a + .18 * (y / 1000 - 1); return [S * cos(r), S * sin(r)]; }); }
  /* 땅을 뚫는 바람은 없다. 천장도 막혀 있다 */
  wall() { const { u, v, w, open: O } = this; for (let j = 0; j < B; j++) for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) { const n = i + SZ * k + SY * j; if (!i || !O[n] || !O[n - 1]) u[n] = 0; if (!k || !O[n] || !O[n - SZ]) w[n] = 0; if (j < 1 || !O[n] || !O[n - SY]) v[n] = 0; } }
  /* 한 칸에 드는 공기와 나는 공기를 맞춘다. 압력이 그 일을 한다. 가장자리는 바깥 공기와 트여 있다 */
  project(times) {
    const HX = this.hx, HY = this.hy; 
    const { u, v, w, p, div, open: O, active } = this, ix = 1 / HX / HX, iy = 1 / HY / HY; for (let m = 0; m < active.length; m++) { const n = active[m]; div[n] = (u[n + 1] - u[n] + w[n + SZ] - w[n]) / HX + (v[n + SY] - v[n]) / HY; this.near[m] = 0; }
    this.k ||= (() => { const K = new Float32Array(N); for (const n of active) K[n] = 1 / ((O[n - 1] + O[n + 1] + O[n - SZ] + O[n + SZ]) * ix + (O[n - SY] + O[n + SY]) * iy || 1); return K; })(); const K = this.k;
    for (let it = 0; it < times; it++) for (const set of [this.red, this.black]) for (let m = 0; m < set.length; m++) { const n = set[m]; let s = -div[n]; /* 막힌 칸의 압력은 0으로 두고 셈에서 뺀다 */ s += (p[n - 1] * O[n - 1] + p[n + 1] * O[n + 1] + p[n - SZ] * O[n - SZ] + p[n + SZ] * O[n + SZ]) * ix + (p[n - SY] * O[n - SY] + p[n + SY] * O[n + SY]) * iy; p[n] += 1.7 * (s * K[n] - p[n]); }
    for (let j = 1; j <= NY; j++) for (let k = 1; k <= NZ + 1; k++) for (let i = 1; i <= NX + 1; i++) { const n = i + SZ * k + SY * j; if (!O[n]) continue; if (O[n - 1] && k <= NZ) u[n] -= (p[n] - p[n - 1]) / HX; if (O[n - SZ] && i <= NX) w[n] -= (p[n] - p[n - SZ]) / HX; if (O[n - SY]) v[n] -= (p[n] - p[n - SY]) / HY; }
  }
  /* q 를 흐름에 실어 dt 만큼 옮긴다. ox, oy, oz: 그 값이 칸의 어디에 있는가(0 앞면, .5 한가운데) */
  carry(q, out, dt, ox, oy, oz, keep) {
    const HX = this.hx, HY = this.hy; 
    const { u, v, w, open: O } = this, a = dt / HX, c = dt / HY; for (let j = 1; j <= NY; j++) for (let k = 1; k <= NZ; k++) for (let n = 1 + SZ * k + SY * j, i = 1; i <= NX; i++, n++) {
      if (!O[n]) { out[n] = q[n]; continue; } let U, V, W; if (ox === 0) { U = u[n]; V = (v[n] + v[n + SY] + v[n - 1] + v[n + SY - 1]) * .25; W = (w[n] + w[n + SZ] + w[n - 1] + w[n + SZ - 1]) * .25; } else if (oy === 0) { V = v[n]; U = (u[n] + u[n + 1] + u[n - SY] + u[n - SY + 1]) * .25; W = (w[n] + w[n + SZ] + w[n - SY] + w[n - SY + SZ]) * .25; } else if (oz === 0) { W = w[n]; U = (u[n] + u[n + 1] + u[n - SZ] + u[n - SZ + 1]) * .25; V = (v[n] + v[n + SY] + v[n - SZ] + v[n - SZ + SY]) * .25; } else { U = (u[n] + u[n + 1]) * .5; V = (v[n] + v[n + SY]) * .5; W = (w[n] + w[n + SZ]) * .5; }
      const X = clamp(i - U * a, 0, A - 1.001), Y = clamp(j - V * c, 0, B - 1.001), Z = clamp(k - W * a, 0, C - 1.001), x = X | 0, y = Y | 0, z = Z | 0, fx = X - x, fy = Y - y, fz = Z - z, m = x + SZ * z + SY * y, q0 = q[m], q1 = q[m + 1], q2 = q[m + SZ], q3 = q[m + SZ + 1], q4 = q[m + SY], q5 = q[m + SY + 1], q6 = q[m + SY + SZ], q7 = q[m + SY + SZ + 1];
      let r = ((q0 + (q1 - q0) * fx) * (1 - fz) + (q2 + (q3 - q2) * fx) * fz) * (1 - fy) + ((q4 + (q5 - q4) * fx) * (1 - fz) + (q6 + (q7 - q6) * fx) * fz) * fy; if (keep) { /* 되돌려 보아 뭉개진 만큼 채우고, 둘레 값을 벗어나지 않게 한다 */ r = clamp(r + keep[n], min(q0, q1, q2, q3, q4, q5, q6, q7), max(q0, q1, q2, q3, q4, q5, q6, q7)); } out[n] = r; }
  }
  move(q, out, dt, ox, oy, oz) { const { q1, q2 } = this; q1.set(q); q2.set(q); this.carry(q, q1, dt, ox, oy, oz); this.carry(q1, q2, -dt, ox, oy, oz); for (let n = 0; n < N; n++) q2[n] = .5 * (q[n] - q2[n]); out.set(q); this.carry(q, out, dt, ox, oy, oz, q2); }
  step(dt = STEP) {
    const HX = this.hx, HY = this.hy; 
    const { u, v, w, b, heat, open: O, active, rub } = this; this.t += dt; const far = this.base(this.t);
    for (let m = 0; m < active.length; m++) { const n = active[m]; b[n] += dt * (heat[n] - this.calm * (v[n] + v[n + SY]) * .5 + MIX * (((b[n - 1] - b[n]) * O[n - 1] + (b[n + 1] - b[n]) * O[n + 1] + (b[n - SZ] - b[n]) * O[n - SZ] + (b[n + SZ] - b[n]) * O[n + SZ]) / HX / HX + ((b[n - SY] - b[n]) * O[n - SY] + (b[n + SY] - b[n]) * O[n + SY]) / HY / HY)); } for (let m = 0; m < active.length; m++) { const n = active[m]; if (O[n - SY]) v[n] += dt * (b[n] + b[n - SY]) * .5; if (rub[n]) { const s = 1 / (1 + dt * ROUGH * rub[n] * hypot(u[n], v[n], w[n]) / HY); u[n] *= s; v[n] *= s; w[n] *= s; } }
    /* 가장자리 몇 칸은 바깥 바람에 이어진다 */ for (let j = 0; j < B; j++) for (let k = 0; k < C; k++) for (let i = 0; i < A; i++) { const e = min(i, k, A - 1 - i, C - 1 - k); if (e > 5) { i = A - 7; continue; } const n = i + SZ * k + SY * j, r = e < 1 ? 1 : 1 - Math.exp(-dt / 25 * (1 - e / 6)); u[n] += (far[j][0] - u[n]) * r; w[n] += (far[j][1] - w[n]) * r; v[n] -= v[n] * r; b[n] -= b[n] * r; }
    this.wall(); this.move(u, this.un, dt, 0, .5, .5); this.move(v, this.vn, dt, .5, 0, .5); this.move(w, this.wn, dt, .5, .5, 0); this.move(b, this.div, dt, .5, .5, .5); u.set(this.un); v.set(this.vn); w.set(this.wn); b.set(this.div); this.wall(); this.project(28);
  }
  /* 지금의 바람을 칸 한가운데 값으로 찍는다. [동, 위, 남, 칸보다 작은 소용돌이의 세기, 둘레보다 더운 정도(도)] */
  shot() {
    const HX = this.hx, HY = this.hy; 
    const { u, v, w, open: O, active } = this, o = new Float32Array(N * WAY), b = this.b, K = WAY; for (let j = 0; j < B; j++) for (let n = SY * j; n < SY * (j + 1); n++) { o[n * K] = this.far[j][0]; o[n * K + 2] = this.far[j][1]; } for (const n of active) { o[n * K] = (u[n] + u[n + 1]) / 2; o[n * K + 1] = (v[n] + v[n + SY]) / 2; o[n * K + 2] = (w[n] + w[n + SZ]) / 2; o[n * K + 4] = b[n] * HOT; }
    /* 이웃한 칸끼리 어긋난 만큼 그 사이에서 작은 소용돌이가 인다 (스마고린스키) */ const at = (n, c, m) => O[n] ? o[n * K + c] : 0; for (const n of active) { let s = 0; for (const [d, h] of [[1, HX], [SY, HY], [SZ, HX]]) for (let c = 0; c < 3; c++) s += ((at(n + d, c) - at(n - d, c)) / h / 2) ** 2; o[n * K + 3] = .25 * Math.cbrt(HX * HX * HY) * sqrt(s); }
    /* 땅속 칸에는 곁의 바람을 옮겨 둔다. 벽 바로 앞에서도 벽을 따라 흐르는 값을 읽게 된다 */ let done = Uint8Array.from(O); for (let r = 0; r < 3; r++) { const next = done.slice(); for (let j = 0; j < B - 1; j++) for (let k = 1; k <= NZ; k++) for (let i = 1; i <= NX; i++) { const n = i + SZ * k + SY * j; if (done[n]) continue; let c = 0, s = [0, 0, 0, 0, 0]; for (const d of [-1, 1, -SZ, SZ, SY, -SY]) if (n + d >= 0 && done[n + d]) { c++; for (let l = 0; l < K; l++) s[l] += o[(n + d) * K + l]; } if (c) { for (let l = 0; l < K; l++) o[n * K + l] = s[l] / c; next[n] = 1; } } done = next; } return o;
  }
}
