/* 땅과 나무의 겉면에 쌓이고 스미고 녹는 것의 장부. 20m 칸마다 물과 열이 들어온 만큼과 나간 만큼을 적는다. "몇 미터 위는 희다" 같은 선은 없다. 눈은 내린 데에 쌓이고, 볕과 더운 공기가 준 열만큼 녹고, 벼랑에서는 제 무게를 못 이겨 흘러내린다.
   칸마다 지니는 것: 눈(kg/m²), 겉의 물(kg/m²), 겉의 온도(도), 눈의 빽빽함(kg/m³), 그 가운데 아직 엉겨 붙지 않은 눈(kg/m²), 수관에 얹힌 눈(수관 1m² 에 kg), 얹힌 눈이 붙은 정도(0~1)
   숫자는 모두 재료에서 잰 것이다: 눈의 반사율과 다져짐, 새 눈의 빽빽함과 수관이 받는 양(Hedstrom·Pomeroy 1998), 바람에 날리기 시작하는 마찰 속도(Li·Pomeroy 1997), 하늘에서 오는 열(Brutsaert 1975) */
import { full, LV, LF } from './drops.js'; import { canopy } from './grove.js';
const { min, max, exp, sqrt, hypot, floor, round, abs, sin, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), SB = 5.67e-8, G = 9.81;
/* 얇은 겉면의 열용량(J/m²K): 흙과 바위, 눈. 땅속으로 이어지는 정도(W/m²K) */ const SOIL = 1.3e5, CRUST = 6e4, DEEP = 1.6, DEEPSNOW = .35;
/* 바람 1m/s 가 겉면과 주고받는 열(W/m²K) */ const SWAP = 3.1;
/* 맨땅의 겉에 머무는 물(kg/m²)과, 눈이 붙들고 있는 물(눈 무게의 몇 할) */ export const FILM = 1.2, SPONGE = .06;
/* 새로 내린 눈의 빽빽함(kg/m³) */ export const fresh = T => clamp(67.9 + 51.3 * exp(T / 2.6), 60, 180);
/* 1m² 의 수관이 이고 있을 수 있는 눈(kg). 잎 넓이는 땅의 다섯 배쯤이다 */ const LEAF = 5; export const holds = rho => 5.9 * (.27 + 46 / rho) * LEAF;
/* 마른 눈과 젖은 눈이 비탈에 붙어 있는 힘(Pa). 갓 내린 가루는 약하고, 엉겨 붙으면 세고, 물에 젖으면 다시 약해진다. 안쪽 마찰은 따로 든다 */ export const cling = (loose, R, wet) => (120 + 9 * max(0, R - 100)) * (1 - .75 * loose) * (1 - .8 * wet), RUB = .62;
/* 바람이 눈알을 떼어 내기 시작하는 마찰 속도(m/s). loose: 엉겨 붙지 않은 몫 */ export const lift0 = (loose, T, wet) => wet ? .62 : (.24 + .0022 * max(0, T + 15)) * (1 + 1.6 * (1 - loose));
/* 가지 위의 눈이 붙어 있는 힘을 눈의 무게로 나눈 것(m/s²). 가지와 눈의 맞닿은 데가 견디는 힘 150Pa, 덩이 4kg/m² */ const STICK = 150 / 4;
/* 그림으로 옮길 때: 깊이 4m, 수관의 눈 32kg/m² 가 가득이다. 얇게 쌓인 것이 또렷하도록 제곱근으로 적는다 */ export const DEPTH = 4, LOAD = 32;

/* 10m 칸 넷을 하나로 묶는다. 눈은 20m 칸이면 넉넉하고 품이 넷의 하나로 준다 */ export function thin({ W, H, D, P, tree }) { const V = W >> 1, h = new Float32Array(V * V), d = new Uint8Array(V * V), q = new Uint8Array(V * V); for (let j = 0, k = 0; j < V; j++) for (let i = 0; i < V; i++, k++) { const a = 2 * j * W + 2 * i, b = a + W; h[k] = (H[a] + H[a + 1] + H[b] + H[b + 1]) / 4; d[k] = (D[a] + D[a + 1] + D[b] + D[b + 1]) / 4; q[k] = P[a] + P[a + 1] + P[b] + P[b + 1] > 2 ? 1 : 0; } return { W: V, H: h, D: d, P: q, tree }; }
/* 그 자리에 쌓인 것 { deep 눈의 깊이(m), load 수관의 눈(kg/m²), wet 젖은 정도, hard 굳은 정도 }. c: { d, W, half } */
export function coatAt(c, x, z, o = {}) { o.deep = o.load = o.wet = o.hard = 0; if (!c) return o; const { d, W, half } = c, X = clamp((x + half) / (2 * half) * W - .5, 0, W - 1.001), Z = clamp((z + half) / (2 * half) * W - .5, 0, W - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = (j * W + i) * 4, g = q => ((d[k + q] * (1 - u) + d[k + 4 + q] * u) * (1 - v) + (d[k + W * 4 + q] * (1 - u) + d[k + W * 4 + 4 + q] * u) * v) / 255; o.deep = g(0) ** 2 * DEPTH; o.load = g(1) ** 2 * LOAD; o.wet = g(2); o.hard = g(3); return o; }
/* 눈의 빽빽함(kg/m³)을 그림의 값에서. 그 눈이 견디는 누르는 힘(Pa)은 빽빽함의 네제곱을 따른다 */ export const dense = hard => 60 + 540 * hard, /* 200kg/m³ 에서 1만 Pa 쯤 */ firm = rho => 4.5e6 * (rho / 917) ** 4;
/* 선 사람의 발이 눈을 누르는 힘(Pa). 눈은 이만큼 견딜 때까지 다져지며 가라앉는다 */ const STEP = 12600, PACKED = 917 * (STEP / 4.5e6) ** .25, /* 신발의 모서리로 찍을 때 */ KICK = 6e4;
/* 그 땅에 쌓인 눈이 몸에 하는 일. 맵(earth.js 의 Ground)이 지닌다. c: 지금의 그림(coatAt 의 것), 없으면 눈이 없다 */
export class Snow {
  c = null; o = {}; at(x, z) { return this.c ? coatAt(this.c, x, z, this.o) : null; }
  /* 서면 가라앉는 깊이(m) */ sink(x, z) { const o = this.at(x, z); return o && o.deep > .01 ? o.deep * max(0, 1 - dense(o.hard) / PACKED) : 0; }
  /* 아무리 세게 눌러도 더 들어가지 않는 깊이 */ crush(x, z) { const o = this.at(x, z); return o && o.deep > .01 ? o.deep * max(0, 1 - dense(o.hard) / 520) : 0; }
  /* 겉에서 below(m) 묻힌 넓이 A 를 빠르기 v 로 밀 때 버티는 힘(N). 다져질수록 세고, 빠르면 밀려나는 눈의 무게까지 든다 */ hold(x, z, below, A, v) { const o = this.at(x, z); if (!o || o.deep < .02 || below <= 0) return 0; const rho = dense(o.hard), tight = min(560, rho / max(.08, 1 - min(below, o.deep * .95) / o.deep)); return A * (firm(tight) + rho * v * v); }
  /* 신발이 붙잡는 정도. 모서리가 박히는 눈에서는 디딘 자리가 턱이 된다. 단단히 얼어붙은 눈에는 덜 박히고, 얼음은 거의 붙잡지 못한다. 젖은 땅도 조금 미끄럽다 */ grip(x, z) { const o = this.at(x, z); if (!o) return 1; if (o.deep < .02) return 1 - .25 * o.wet; if (o.hard > .97) return .16; return .3 + .7 * clamp(1 - (firm(dense(o.hard)) - KICK) / (4 * KICK), 0, 1); }
  /* 옷이 쓸리는 마찰. 눈 위에서는 잘 미끄러진다 */ rub(x, z) { const o = this.at(x, z); return !o || o.deep < .02 ? .4 : o.hard > .97 ? .06 : .14; }
}
/* 칸마다의 붙은 힘은 조금씩 다르다. 언제나 같은 칸은 같다 */ const odd = k => { const x = sin(k * 12.9898) * 43758.5453; return x - floor(x); };
/* 그 칸이 붙들 수 있는 눈(kg/m²). 비탈이 누웠으면 끝이 없다 */ export const bears = (c, k) => { const s = c.S[k], up = c.ny[k], pull = sqrt(1 - up * up) - RUB * up; return pull <= 0 || s <= 0 ? 1e9 : cling(c.loose[k] / s, c.R[k], min(1, c.L[k] / (s * SPONGE + .01))) * (.7 + .6 * odd(k)) / (G * pull); };
/* 새 눈 층이 붙은 힘(Pa)과, 벼랑에서 겨우내 떨어지지 않고 붙어 남는 층의 수(어림) */ const NEW = 30, LAYERS = 6;
export class Coat {
  /* plain: 칸의 땅(carve.js 의 10m 칸을 thin 으로 묶은 것) { W, H 높이, D 숲(0~255), P 물, tree }, half: 맵의 절반(m) */
  constructor({ W, H, D, P, tree }, half, flat = false) {
    const N = H.length, w = 2 * half / W, F = () => new Float32Array(N); Object.assign(this, { W, N, H, D, P, tree, half, w, nx: F(), ny: F(), nz: F(), bend: F(), S: F(), L: F(), T: F(), /* 맞는 볕의 몫. 가렸으면 0 */ R: F().fill(100), loose: F(), C: F(), hold: F(), lit: new Float32Array(N).fill(1), /* 바람에 떠 있는 눈(kg/m²) */ K: F() });
    /* 장부의 합: 내린 물, 흘러 나간 물, 날아간 물(음수면 맺힌 물), 바람에 실려 맵 밖으로 간 것(kg/m² × 칸) */ this.sum = { fell: 0, ran: 0, dried: 0, blew: 0 }; /* 땅의 모양이 없는 표(past.js) */ if (flat) { this.ny.fill(1); return; }
    /* 비탈과, 둘레보다 솟은 정도. 솟은 능선에서는 바람이 모이고 움푹한 데서는 잦아든다 */ for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) { const a = i ? k - 1 : k, b = i < W - 1 ? k + 1 : k, c = j ? k - W : k, d = j < W - 1 ? k + W : k, x = (H[a] - H[b]) / ((b - a) * w), z = (H[c] - H[d]) / ((d - c) / W * w), l = 1 / sqrt(x * x + 1 + z * z); this.nx[k] = x * l; this.ny[k] = l; this.nz[k] = z * l; let s = 0, n = 0; for (const r of [3, 8]) for (const [p, q] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const u = i + p, v = j + q; if (u < 0 || v < 0 || u >= W || v >= W) continue; s += (H[k] - H[v * W + u]) / (r * w); n++; } this.bend[k] = clamp(s / (n || 1), -.6, .6); }
    /* 높은 데부터의 차례. 흘러내리는 눈은 이 차례로 한 번 훑으면 멈출 데까지 간다 */ const low = H.reduce((a, b) => min(a, b)), top = H.reduce((a, b) => max(a, b)), M = 4096, of = h => M - 1 - min(M - 1, floor((h - low) / (top - low + 1e-6) * M)), n = new Uint32Array(M + 1); for (const h of H) n[of(h) + 1]++; for (let i = 0; i < M; i++) n[i + 1] += n[i]; this.order = new Uint32Array(N); for (let k = 0; k < N; k++) this.order[n[of(H[k])]++] = k;
  }
  /* 땅은 함께 쓰고 쌓인 것만 따로 지닌 장부 */ twin() { const c = Object.assign(Object.create(Coat.prototype), this); for (const k of ['S', 'L', 'T', 'R', 'loose', 'C', 'hold', 'K', 'lit']) c[k] = this[k].slice(); c.edge = c.next = null; c.going = []; c.sum = { fell: 0, ran: 0, dried: 0, blew: 0 }; return c; }
  /* 해가 산에 가린 칸. 해 쪽의 이웃이 드리운 그림자의 높이를 이어받아 한 번에 훑는다. sun: 해가 있는 쪽 [동, 위, 남] */
  shade(sun) {
    const { W, H, lit, w } = this; if (sun[1] <= .01) { lit.fill(0); return; } const [x, y, z] = sun, m = max(abs(x), abs(z)) || 1e-6, dx = x / m, dz = z / m, drop = y / m * w, E = this.edge ||= new Float32Array(this.N), wide = abs(x) >= abs(z), s = (wide ? x : z) > 0 ? -1 : 1;
    for (let a = 0, u = s > 0 ? 0 : W - 1; a < W; a++, u += s) for (let v = 0; v < W; v++) { const k = wide ? v * W + u : u * W + v, p = u - s, q = v + (wide ? dz : dx), i = floor(q), f = q - i; let e = -1e9; if (p >= 0 && p < W && i >= 0 && i < W - 1) { const c = wide ? i * W + p : p * W + i, g = wide ? W : 1; e = E[c] * (1 - f) + E[c + g] * f - drop; } lit[k] = e > H[k] + .5 ? 0 : 1; E[k] = max(e, H[k]); }
  }
  /* dt 초를 보낸다. wx: { sun 해 쪽, beam 해를 마주 본 데의 볕(W/m²), glow 하늘 전체의 빛(W/m²), T(z) q(z) p(z) 높이마다의 기온 수증기 압력을 100m 마다 적은 것(z0 부터), at(칸) → [동풍, 남풍, 기온의 차이, 비, 눈(kg/m²/s), 드는 볕 0~1, 구름이 덮은 정도, 수증기의 비]를 out 에 적는다 }
     only: 이 줄부터 몇 줄만(나누어 할 때) */
  step(dt, wx, from = 0, to = this.N / this.W) {
    const { W, H, D, P, nx, ny, nz, bend, S, L, T, R, loose, C, hold, lit, sum, tree } = this, { sun, beam, glow, z0, T: TT, q: QQ, p: PP, at } = wx, o = this.wx ||= new Float64Array(8), days = dt / 86400, hours = dt / 3600, last = TT.length - 1.001; let fell = 0, ran = 0, dried = 0;
    for (let j = from; j < to; j++) for (let i = 0, k = j * W; i < W; i++, k++) {
      if (P[k]) continue; at(i, j, o); const h = H[k], x = clamp((h - z0) / 100, 0, last), a = x | 0, f = x - a, Ta = TT[a] + (TT[a + 1] - TT[a]) * f + o[2], q = (QQ[a] + (QQ[a + 1] - QQ[a]) * f) * o[7], p = PP[a] + (PP[a + 1] - PP[a]) * f, rho = p * 100 / (287 * (Ta + 273.15)), cov = D[k] / 255, crowns = .75 * cov;
      /* 땅 위 2m 의 바람. 능선에서 세고 골과 숲속에서 약하다 */ const U = hypot(o[0], o[1]) * (1 + bend[k]) * (1 - .8 * cov) + .3, up = ny[k];
      let s = S[k], l = L[k], t = T[k], r = R[k], n = loose[k], c = C[k]; const rain = o[3] * dt, snow = o[4] * dt; fell += rain + snow;
      /* ── 수관 ── 내리는 눈을 받고, 못 받은 것은 땅으로 간다 */ let down = snow, drip = rain; const hot = o[5] * beam, sky = glow * (1 - .3 * o[6]);
      if (crowns > .01) { const most = holds(fresh(Ta)); const got = snow > 0 ? min(most - c, snow * .75 * max(0, 1 - c / most)) : 0; if (got > 0) { c += got; down -= got * crowns; /* 새로 앉은 눈은 덜 붙어 있다. 0도 가까이의 축축한 눈은 잘 붙는다 */ hold[k] += ((Ta > -2 && Ta < 1 ? .8 : .35) - hold[k]) * min(1, got / (c + 1e-6)); }
        if (c > 0) { /* 잎에 얹힌 눈은 공기와 볕의 열을 그대로 받는다 */ const heat = (SWAP * (hypot(o[0], o[1]) + .5) * Ta + .12 * (hot * lit[k] * max(0, sun[1]) + sky)) * dt, m = clamp(heat / LF, 0, c); c -= m; drip += m * crowns; if (m > 0) hold[k] *= exp(-hours * 1.5); /* 마른 공기로 바로 날아간다 */ const e = clamp(SWAP * U / 1005 * (full(min(0, Ta), p) - q) * dt * 1.6, 0, c); c -= e; dried += e * crowns; /* 오래 얹혀 있으면 엉겨 붙는다 */ hold[k] += (.9 - hold[k]) * (1 - exp(-hours / 30)); } C[k] = c; }
      /* ── 땅 ── */ if (down > 0) { const d = fresh(Ta); r = s + down > 0 ? (s + down) / (s / r + down / d) : d; s += down; n += down; } l += drip;
      const bed = s > .3 ? 1 : s / .3, wet = min(1, l / FILM), old = clamp((r - 90) / 260, 0, 1), white = .87 - .34 * old - .1 * min(1, l / (s * SPONGE + .2)), dark = .20 - .08 * wet, back = white * bed + dark * (1 - bed), face = lit[k] * max(0, nx[k] * sun[0] + up * sun[1] + nz[k] * sun[2]), under = 1 - .8 * cov, view = .5 + .5 * up;
      /* 볕, 하늘과 둘레에서 오는 열, 공기와 주고받는 열, 마르는 데 드는 열, 땅속에서 오는 열 */ const Tk = Ta + 273.15, e0 = q * p / .622, em = clamp(1.24 * (max(.2, e0) / Tk) ** (1 / 7), .55, 1), sees = view * under, in4 = SB * Tk ** 4 * (sees * (em + (1 - em) * o[6]) + 1 - sees), sw = (1 - back) * (hot * face * under + sky * view * under), hc = SWAP * U + 1.5, ground = bed > .5 ? DEEPSNOW / (.3 + s / r) : DEEP, deep = clamp(4 + .25 * Ta, 0, 14), qs = full(t, p), moistly = bed > .5 ? 1 : wet, Lh = t < 0 || bed > .5 ? LV + LF : LV, E = hc / 1005 * (qs - q) * moistly;
      const heat = CRUST * bed + SOIL * (1 - bed), Q = sw + in4 - SB * .98 * (t + 273.15) ** 4 + hc * (Ta - t) - Lh * E + ground * ((bed > .5 ? min(0, deep) : deep) - t), slope = 4 * SB * (t + 273.15) ** 3 + hc + ground + Lh * hc / 1005 * moistly * qs * .07; /* 0도까지 가고 남는 열(J/m²). 눈이나 물이 있으면 이 열이 모두 녹고 어는 데 든다 */ const zero = heat * t + (Q + slope * t) * dt, soak = heat + slope * dt; t = zero / soak;
      if (zero > 0 && s > 0) { const m = min(s, zero / LF); s -= m; l += m; t = (zero - m * LF) / soak; } else if (zero < 0 && l > 0) { const m = min(l, -zero / LF); l -= m; /* 언 물은 빽빽한 얼음이다 */ r = (s + m) / (s / r + m / 850); s += m; t = (zero + m * LF) / soak; }
      { /* 마르고 맺힌 만큼 */ let e = hc / 1005 * (full(t, p) - q) * moistly * dt; if (e > 0) { const fromL = min(l, bed > .5 ? 0 : e); l -= fromL; const g = min(s, e - fromL); s -= bed > .5 ? g : 0; e = fromL + (bed > .5 ? g : 0); } else if (bed > .5 || t < 0) { s -= e; } else l -= e; dried += e; }
      /* 머금지 못한 물은 흘러간다 */ { const keep = FILM * (1 - bed) + s * SPONGE, over = l - keep; if (over > 0) { const g = over * (1 - exp(-dt / 500)); l -= g; ran += g; } }
      if (s > 0) { /* 다져지고 엉겨 붙는다. 따뜻할수록, 젖을수록 빠르다 */ const damp = l > s * .01, most = damp ? 480 : 340; r += (max(r, most) - r) * (1 - exp(-days / (damp ? 1.2 : 6) * exp(clamp(t, -20, 0) / 12))); n *= exp(-hours / (damp ? .5 : 14 * exp(-clamp(t, -25, 0) / 14))); n = min(n, s); if (s < 1e-4) { l += s; s = 0; n = 0; } } else { r = 100; n = 0; }
      S[k] = s; L[k] = l; T[k] = t; R[k] = r; loose[k] = n;
    } sum.fell += fell; sum.ran += ran; sum.dried += dried;
  }
  /* 비탈이 붙들지 못하는 눈은 아래 칸으로 흘러내린다. 벼랑에는 눈이 얇게만 남고 그 밑에 쌓인다. much: 한 번에 넘기는 몫
     old: 지난 몇 달 동안 그때그때 떨어진 것. 언제 마지막으로 떨어졌는지는 칸마다 달라, 붙들 수 있는 끝까지 찬 칸도 갓 비워진 칸도 있다 */
  slough(much = 1, old = false) {
    const { W, S, R, L, loose, nx, ny, nz, H, order, P } = this; for (let m = 0; m < order.length; m++) { const k = order[m], s = S[k]; if (s < .5 || P[k]) continue; const c = ny[k], sl = sqrt(1 - c * c), pull = sl - RUB * c; if (pull <= 0) continue; const keep = bears(this, k), /* 한번 떨어지면 붙들 수 있는 끝까지가 아니라 그 밑까지 비워진다 */ rest = keep * (.35 + .65 * abs(sin(k * 78.233 + s))), /* 갓 내려 아직 엉겨 붙지 않은 층은 45도까지는 결정끼리 걸려 버티고, 그보다 가파르면 붙은 힘 30Pa 만큼만 남고 바로 흘러내린다 */ steep = sl - c, thin = steep > 0 ? NEW / (G * steep) : 1e9; let over = s > (old ? rest : keep) ? s - rest : 0; over = max(over, old ? s - thin * LAYERS : loose[k] - thin) * much; if (over <= 0) continue; const i = k % W, j = k / W | 0; let best = k, drop = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = j + b; if (!a && !b || u < 0 || v < 0 || u >= W || v >= W) continue; const g = (H[k] - H[v * W + u]) / (a && b ? 1.414 : 1); if (g > drop) { drop = g; best = v * W + u; } } if (best === k) continue; const g = L[k] * over / s; S[k] -= over; L[k] -= g; loose[k] = max(0, loose[k] - over); if (P[best]) { this.sum.ran += over + g; continue; } /* 구르며 부서진 눈은 빽빽해진다 */ const d = max(R[k], 220); R[best] = (S[best] + over) / (S[best] / R[best] + over / d); S[best] += over; L[best] += g; /* 가파른 데서는 멈추지 못해 엉겨 붙을 틈이 없다 */ if (ny[best] < .707) loose[best] += over; }
  }
  /* 바람이 눈을 옮긴다. 겉에 엉겨 붙지 않은 눈이 있고 바람의 마찰이 그 붙은 힘을 넘으면 떠오르고, 바람이 잦아드는 데서 가라앉는다. 그래서 능선은 깎이고 바람 등진 데에 쌓인다. 떠 있는 눈은 바람을 따라 옆 칸으로 간다
     wind(칸 i, j, 받을 곳): 땅 위 50m 의 바람과 거친 정도. 실을 수 있는 양은 Pomeroy·Gray 의 튀는 눈에, 떠 있는 눈을 더한 것이다 */
  drift(dt, wind, T) {
    const { W, S, R, L, loose, K, D, P, bend, w } = this, o = [0, 0, 0], N = this.N, next = this.next ||= new Float32Array(N); next.fill(0); let gone = 0; for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) {
      wind(i, j, o); const cov = D[k] / 255, U = hypot(o[0], o[1]) * max(.2, 1 + 1.6 * bend[k]) * (1 - .85 * cov); let q = K[k]; if (U < 3 && q <= 0) continue; /* 눈 위의 마찰 속도. 돌풍이 문턱을 넘는 만큼도 친다 */ const us = .4 * U * (1 + o[2] * .5) / 8.5, s = P[k] ? 0 : S[k], wet = s > 0 && L[k] > s * .01, ut = lift0(s > 0 ? loose[k] / s : 0, T, wet), free = s > 0 ? min(loose[k], s) : 0; /* 이 바람이 띄워 둘 수 있는 눈(kg/m²) */ const cap = us > ut ? .8 * 1.1 / us * ut * (us * us - ut * ut) / G / max(1, 2.8 * ut) + 2.2e-4 * max(0, U - 5) ** 2.1 : 0;
      if (q < cap) { /* 떠오르는 데 걸리는 시간 */ const g = min(free, (cap - q) * (1 - exp(-dt / 60))); q += g; if (g) { S[k] = s - g; loose[k] -= g; } } else if (q > 0) { const g = (q - cap) * (1 - exp(-dt / 45)); q -= g; if (P[k]) this.sum.ran += g; else { const r = R[k], d = 260; R[k] = (s + g) / (s / r + g / d); S[k] = s + g; loose[k] += g * .4; } }
      if (q < 1e-6) { next[k] += q; continue; } /* 바람을 따라 간다. 한 번에 여러 칸을 건너뛰지 않도록 가는 거리를 나누어 받는다 */ const go = min(1, U * .8 * dt / w), l = abs(o[0]) + abs(o[1]) || 1, a = q * go * abs(o[0]) / l, b = q * go * abs(o[1]) / l; next[k] += q - a - b; const u = i + (o[0] > 0 ? 1 : -1), v = j + (o[1] > 0 ? 1 : -1); if (u < 0 || u >= W) gone += a; else next[k + (o[0] > 0 ? 1 : -1)] += a; if (v < 0 || v >= W) gone += b; else next[k + (o[1] > 0 ? W : -W)] += b;
    } this.sum.blew += gone; this.next = K; this.K = next;
  }
  /* 나무에 얹힌 눈이 떨어진다. 돌풍이 눈덩이를 미는 힘과 가지가 흔들리는 힘이 눈이 붙은 힘을 넘은 만큼이다. 붙은 힘은 덩이마다 달라 고르게 퍼져 있다(Weibull). 굵은 것은 밑의 땅에 떨어지고 가루는 바람에 실린다
     shed 에 칸마다 떨어진 양(kg/m²)을 적는다 */
  shake(dt, wind, shed = null) {
    const { W, S, R, loose, C, hold, D, K } = this, o = [0, 0, 0]; for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) { if (shed) shed[k] = 0; if (C[k] < .02 || !D[k]) continue; wind(i, j, o); const c = C[k], U = hypot(o[0], o[1]) * .55, gust = U * (1 + 2.2 * o[2]), pull = .5 * 1.15 * gust * gust * 1.1 / 4 * (1 + 1.2), bond = STICK * hold[k] / (1 + c / 12), weigh = pull / bond, /* 가장 센 돌풍은 1분에 한 번쯤 온다 */ part = 1 - exp(-dt / 60 * (1 - exp(-(weigh ** 4)))), g = c * part; if (g < 1e-5) continue; C[k] = c - g; /* 약하게 붙은 것부터 떨어져 남은 것은 더 단단히 붙은 것이다 */ hold[k] = min(1, hold[k] * (1 + .35 * part)); const m = g * .75 * D[k] / 255, fine = m * .35; K[k] += fine; const s = S[k], a = m - fine; R[k] = (s + a) / (s / R[k] + a / 220); S[k] = s + a; loose[k] += a * .5; if (shed) shed[k] = g; }
  }
  /* 지금 있는 물(kg/m² × 칸): 눈, 겉의 물, 수관 */ get held() { let t = 0; /* 눈사태로 내려가는 중인 것 */ for (const o of this.going || []) t += o[2] + o[3]; for (let k = 0; k < this.N; k++) { t += this.K[k]; if (!this.P[k]) t += this.S[k] + this.L[k] + this.C[k] * .75 * this.D[k] / 255; } return t; }
  /* 바람에 떠 있는 눈(kg/m²)의 그림. 0.3 제곱미터당 킬로그램이 가득이다 */ dusty() { const o = new Uint8Array(this.N); let any = false; for (let k = 0; k < this.N; k++) if (this.K[k] > 5e-4) { o[k] = min(255, 1 + sqrt(this.K[k] / .3) * 254); any = true; } return [o, any]; }
  /* 그림과 물리가 함께 읽는 넷(0~255): 눈의 깊이, 수관의 눈, 겉이 젖은 정도, 굳은 정도 */
  show(o = new Uint8Array(this.N * 4)) { const { N, S, R, C, L, loose, D } = this; for (let k = 0, q = 0; k < N; k++, q += 4) { const s = S[k]; o[q] = s > 0 ? min(255, round(sqrt(s / R[k] / DEPTH) * 255)) : 0; o[q + 1] = D[k] ? min(255, round(sqrt(C[k] / LOAD) * 255)) : 0; o[q + 2] = min(255, round(255 * L[k] / (s > .3 ? s * SPONGE + .1 : FILM))); o[q + 3] = s > 0 ? round(255 * clamp((R[k] - 60) / 540 * (1 - .5 * loose[k] / s), 0, 1)) : 0; } return o; }
}
