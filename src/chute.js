/* 낙하산. 몸과 줄로 이어진 또 하나의 물체다. "펴짐"이라는 상태는 없다. 천에 공기가 얼마나 들어찼는가(fill)만 있다.
   천에 힘을 주는 것은 바람, 줄, 중력, 땅뿐이고, 줄은 당기기만 한다. 몸은 오직 줄로만 천을 느낀다.
   천 좌표: x 오른쪽, y 위(몸에서 먼 쪽), z 뒤. 원점은 천 한가운데 */
import { spin, headingOf } from './flight.js';
const { hypot, sqrt, sin, cos, abs, atan2, min, max, exp, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), G = 9.81;
/* 베이스점프용 사각 낙하산(약 235제곱피트): 폭, 앞뒤 길이, 줄 길이, 앞으로 숙여 단 각도 */
export const SPAN = 6.8, CHORD = 3.2, ARC = 4, HALF = SPAN / 2 / ARC, N = 7; const RIG = .17, AREA = SPAN * CHORD / N, AR = SPAN / CHORD;
/* 천 무게, 가득 찼을 때 함께 움직이는 공기, 작은 보조 낙하산의 저항 면적, 접힌 틈으로 드는 공기, 한 배로 부푸는 데 지나는 거리(m), 새는 빠르기(m/s) */
const HOLD = .3, /* 구겨진 천의 굵기(m) */ BUNDLE = .6, CLOTH = 4.5, INSIDE = 12, /* 부푼 천이 제 면을 거슬러 움직일 때 함께 밀리는 바깥 공기(kg). 넓고 납작한 것은 앞으로는 쉽게 미끄러지지만 위아래로는 큰 공기 덩이를 데리고 가야 한다: π/4 × 폭 × 앞뒤² × 밀도 × 폭비/(1+폭비) (Barrows 2002) */ AROUND = PI / 4 * SPAN * CHORD * CHORD * 1.2 * AR / (1 + AR), /* 바닷가 공기의 밀도. 천 안의 공기는 바깥만큼 옅다 */ THICK = 1.2, PILOT = .45, LIP = .05, GULP = 13, LEAK = 2;
/* 줄: 당김(N/m), 늘어나는 빠르기를 막는 힘, 조종줄이 끝까지 당겨지는 길이, 조종줄이 천을 접는 넓이 */
/* 쥔 조종줄이 팽팽해지기까지 늘어진 길이 */ export const SLACK = .16;
const PULL = 12000, DAMP = 170, THROW = .72, FLAP = 1.1, /* 갤 때 조종줄을 이만큼 당겨 묶어 둔다. 펴지며 앞으로 고꾸라지는 것을 막는다. 그보다 더 당기면 풀린다 */ STOW = .6;
/* 앞 어깨끈: 손으로 줄일 수 있는 길이(m)와 한 손이 버티는 당김(N). 천이 더 세게 당기면 끌려 올라간다 */
const RISER = .3, GRAB = 400; /* 조종줄을 당기는 길이에 견준 몫 */ export const DRAW = RISER / THROW; /* 다리끈 하나가 다 풀렸을 때 그쪽이 딸려 올라가는 길이(m) */ const LOOSE = .3;
/* 줄이 천에 붙는 곳(펼친 각도, 앞뒤)과 어깨끈에 붙는 곳. 왼앞, 왼뒤, 오른앞, 오른뒤 */
const TIE = [[-1, -1], [-1, 1], [1, -1], [1, 1]], WING = .55, FORE = -.38 * CHORD, AFT = .3 * CHORD, WEB = .09, NOSE = -CHORD / 4 - ARC * sin(RIG);
const at = (a, z, k = 1) => [k * ARC * sin(a), k * (ARC * cos(a) - ARC), k * z];
const ties = k => TIE.map(([s, e]) => { const p = at(s * WING * HALF, e < 0 ? FORE : AFT, k); return hypot(p[0] - s * .19, p[1] + k * ARC, p[2] - k * NOSE - e * WEB); }); export const LINES = ties(1);
/* 고르는 장비. size: 천의 넓이(제곱피트), pilot: 보조 낙하산의 지름(인치), mesh: 줄을 모으는 그물이 버티는 정도(작은 눈일수록 천천히 펴진다), stow: 조종줄을 당겨 묶은 깊이.
   크기가 다른 천은 같은 모양을 늘인 것이다. 길이 k 배면 넓이와 천 무게는 k², 안에 찬 공기는 k³ 이 된다 */
export const RIGGED = { size: 235, pilot: 36, mesh: 1, stow: STOW }; const cutOf = g => { const k = sqrt(g.size / 235); return { k, cloth: CLOTH * k * k, inside: INSIDE * k ** 3, around: AROUND * k ** 3, area: AREA * k * k, pull: PILOT * (g.pilot / 36) ** 2, gulp: GULP * k * g.mesh, stow: g.stow, lines: ties(k), span: SPAN * k, chord: CHORD * k }; };
const mul = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]], mulT = (A, v) => [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/* 뒷자락을 끝까지 내렸을 때 느는 휨과 저항, 그 양력이 뒤로 옮겨 걸리는 정도, 한쪽 양력이 옆으로 퍼지는 정도, 옆으로 스치는 저항, 어깨끈이 비벼지는 정도 */
const CAMBER = .3, SPOIL = .35, SHIFT = .05, SPREAD = .7, SKIN = .22, TWIST = 10;
/* 날개 조각 하나. al: 바람이 아래에서 드는 각도, d: 뒷자락을 내린 정도, k: 부푼 정도.
   작은 각도에서는 날개, 큰 각도에서는 판이고, 덜 부푼 천은 바람에 끌리는 뭉치다. 뒷자락을 내리면 더 휘어 양력과 저항이 늘고, 더 일찍 떨어진다 */
export const attached = (al, d, k) => k * k / (1 + exp((abs(al) - .40 + .04 * d) / .035)), wing = (al, d) => 3 * (al + .06 + CAMBER * d);
/* lift: 날개로서의 양력 계수, on: 바람이 붙어 흐르는 정도. [양력, 저항, 힘이 걸리는 앞뒤 자리] */
export function polar(al, d, k, on, lift) { const s = sin(al), c = cos(al), plate = 1.25 * s; return [on * lift + (1 - on) * k * plate * c, .085 + SPOIL * d * d + on * lift * lift / (PI * .8 * AR) + (1 - on) * (k * abs(plate * s) + (1 - k) * .9), on * (-.25 + SHIFT * CAMBER * d / max(.12, al + .06 + CAMBER * d)) - (1 - on) * k * .25 * c * abs(c)]; }
/* 바람은 각도가 바뀐 순간이 아니라, 천을 이만큼(앞뒤 길이의 배수) 지나간 뒤에야 떨어지거나 도로 붙는다. 두 줄을 끝까지 당기고 5~6초에 날개를 잃는다는 교본에 맞춘 값이다 */ const LATE = 5;
/* 보조 낙하산이 벌어진 넓이. 천이 부풀수록 준다 */
export const pilot = k => 1 - .85 * k;
/* 뒷자락에서 조종줄이 묶인 곳을 몸 좌표로 */
const pc0 = (i, half, x, R, bx, bR, size) => { const c = mul(R, at((i ? .75 : -.75) * half, CHORD / 2, size)); return mulT(bR, [x[0] + c[0] - bx[0], x[1] + c[1] - bx[1], x[2] + c[2] - bx[2]]); };
const STILL = [0, 0, 0];
export class Chute {
  constructor() { this.x = new Float64Array(3); this.v = new Float64Array(3); this.R = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]); this.w = new Float64Array(3); this.F = [0, 0, 0]; this.T = [0, 0, 0]; this.hand = [[0, 0, 0], [0, 0, 0]]; this.brake = [0, 0]; /* 고리를 쥐었는가 */ this.grip = [0, 0]; /* 손이 조종줄에서 앞 어깨끈으로 옮겨 간 정도(0~1)와 그 끈이 줄어든 길이 */ this.fore = [0, 0]; this.short = [0, 0]; /* 어깨끈이 몸에 붙은 네 자리(왼앞, 왼뒤, 오른앞, 오른뒤) */ this.root = [0, 1, 2, 3].map(() => [0, 0, 0]); /* 쥘 자리(몸 좌표): 앞 어깨끈과, 뒤 어깨끈에 달린 조종줄 고리 */ this.strap = [[0, 0, 0], [0, 0, 0]]; this.ring = [[0, 0, 0], [0, 0, 0]]; /* 조각마다 바람이 붙어 흐르는 정도 */ this.flow = new Float64Array(N); this.fit(RIGGED); }
  /* 장비를 갖춘다 */
  fit(gear) { this.g = cutOf({ ...RIGGED, ...gear }); return this.pack(); }
  /* out: 배낭에서 나왔는가, tied: 몸에 매여 있는가, taut: 줄이 다 풀려 자루가 벗겨졌는가 */
  pack() { this.out = false; this.tied = true; this.taut = false; this.fill = 0; this.load = 0; this.flow.fill(0); this.stow = this.g.stow; this.grip.fill(0); this.fore.fill(0); this.short.fill(0); this.brake.fill(0); this.F.fill(0); this.T.fill(0); for (const h of this.hand) h.fill(0); return this; }
  /* 보조 낙하산을 던진다. 천은 등에서 나오고, 앞은 어깨가 보는 쪽이다 */
  toss(b) { if (this.out) return; b.belt.seat[0] = 0; const { x, v, R, f0: f } = b, p = mul(R, [-f.com[0], .12 - f.com[1], .22 - f.com[2]]), /* 보조 낙하산은 땅이 아니라 맞는 바람에 실려 나간다 */ up = [0, 1, 2].map(i => b.W[i] - v[i]); const l = hypot(...up); const y = l > 3 ? up.map(k => k / l) : [0, 1, 0], X = [R[0], R[3], R[6]], d = X[0] * y[0] + X[1] * y[1] + X[2] * y[2]; for (let i = 0; i < 3; i++) X[i] -= d * y[i]; const n = hypot(...X) || 1, u = X.map(k => k / n), z = cross(u, y); for (let i = 0; i < 3; i++) { this.x[i] = x[i] + p[i]; this.v[i] = v[i]; this.w[i] = 0; this.R[i * 3] = u[i]; this.R[i * 3 + 1] = y[i]; this.R[i * 3 + 2] = z[i]; } this.out = true; this.tied = true; this.taut = false; this.fill = 0; }
  /* 줄을 놓는다. 천은 제 갈 길을 간다 */
  cut() { this.tied = false; this.load = 0; this.brake.fill(0); this.F.fill(0); this.T.fill(0); for (const h of this.hand) h.fill(0); }
  get heading() { return headingOf(this.R); }
  /* 부푼 만큼 옆으로 펼쳐진다 */
  get half() { return HALF * (.08 + .92 * this.fill); }
  step(h, b, wind, ground) {
    const { x, v, R, w, F, T, brake: B } = this, k = this.fill, { chord, span, gulp } = this.g, W = wind ? wind(x[0], x[1], x[2]) : [0, 0, 0], a = mulT(R, sub(W, v)), rho = b.sky(x[0], max(0, x[1]), x[2]), inside = this.g.inside * rho / THICK, m = this.g.cloth + inside * k, half = this.half, f = [0, 0, 0], t = [0, 0, 0], g = mulT(R, [0, -this.g.cloth * G, 0]);
    const push = (r, p) => { for (let i = 0; i < 3; i++) f[i] += p[i]; t[0] += r[1] * p[2] - r[2] * p[1]; t[1] += r[2] * p[0] - r[0] * p[2]; t[2] += r[0] * p[1] - r[1] * p[0]; };
    for (let i = 0; i < 3; i++) f[i] += g[i];
    if (this.taut) this.air(h, a, rho, push, wind && ((c) => { /* 넓은 천은 자리마다 다른 바람을 맞는다 */ const r = mul(R, c), q = wind(x[0] + r[0], x[1] + r[1], x[2] + r[2]); return mulT(R, sub(q, W)); }));
    { /* 보조 낙하산은 등판 한가운데를 바람 쪽으로 끈다. 천이 펼쳐지면 안쪽 끈이 당겨져 쭈그러든다 */ const V = hypot(...a), q = .5 * rho * this.g.pull * V * pilot(k); push([0, 0, 0], a.map(c => c * q)); }
    /* 덜 부푼 천은 길게 늘어진 뭉치다. 돌면 그 길이로 공기를 휘젓는다 */ if (this.taut) { const q = -.5 * rho * BUNDLE * chord ** 4 / 32 * (1 - k) * hypot(...w); for (let i = 0; i < 3; i++) t[i] += q * w[i]; }
    /* 입은 앞아래로 열려 있다. 그리로 드는 바람이 천을 채우고, 새는 만큼 꺼진다 */ if (this.taut) { const into = -(a[2] * -.6 + a[1] * -.8), /* 입을 벌리고 꼴을 지키는 것은 줄이다. 놓은 천은 버틸 데가 없어, 맞는 바람(돌며 맞는 것까지)만큼 눌려 꺼진다 */ dk = (this.tied ? into * (LIP + k) - LEAK * k : -(LEAK + hypot(...a) + hypot(...w) * chord / 2) * k) / gulp; this.fill = clamp(k + dk * h, 0, 1); /* 새로 든 공기는 바람의 빠르기로 와서 천과 함께 가게 된다. 그만큼 천이 늦춰진다 */ const more = inside * (this.fill - k); if (more > 0) { for (let i = 0; i < 3; i++) v[i] += (W[i] - v[i]) * more / (m + more); /* 천이 넓어진 만큼 바깥에서 새로 데리고 갈 공기도 는다 */ const M = this.g.around * rho / THICK, n = this.fill ** 2 * M, s = a[1] * (n - k * k * M) / (m + n); for (let i = 0; i < 3; i++) v[i] += R[i * 3 + 1] * s; } }
    /* 천이 맞는 바람의 누르는 힘(Pa) */ this.dash = .5 * rho * (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); F.fill(0); T.fill(0); if (this.tied) this.lines(b, push, h, t);
    /* 천의 위아래로는 바깥 공기까지 함께 빨라진다. 그 공기의 빠르기는 바람에 대해 재고, 천이 돌면 방향이 바뀐 만큼 되민다 */ { const M = this.g.around * rho / THICK * this.fill ** 2, un = -a[1]; /* 돌면서 바람에 대한 빠르기의 방향이 바뀌는 몫 */ f[0] += M * un * w[2]; f[2] -= M * un * w[0]; f[1] += M * (w[2] * -a[0] - w[0] * -a[2]); f[1] *= m / (m + M); /* 위의 되미는 힘과 짝인 돌림힘. 옆으로 미끄러지는 넓은 판은 바람을 마주 보게 돌아온다. 짝을 빼면 도는 천이 거저 힘을 얻는다. 앞뒤 쪽의 짝은 양력이 앞에서 1/4 되는 곳에 걸리는 것(polar)에 이미 들어 있다 */ t[2] += M * un * a[0]; } const fw = mul(R, f); for (let i = 0; i < 3; i++) v[i] += fw[i] / m * h; if (ground) { this.lie(ground, h, m, push, t); /* 천은 나무에 걸린다 */ const l = ground.leaf?.(x[0], x[1], x[2]); if (l) { const s = 1 / (1 + .5 * l * this.g.area * N * (.05 + .5 * k) / m * hypot(...v) * h); for (let i = 0; i < 3; i++) { v[i] *= s; w[i] *= s; } } }
    const own = m * (chord * chord / 12) + 1.5, wide = m * (span * (.1 + .9 * k)) ** 2 / 14 + 1.5, /* 바깥 공기는 천이 구르고 끄덕일 때도 함께 돈다. 납작한 천이 제자리에서 도는 데는 끼지 않는다 */ rim = this.g.around * rho / THICK * k * k, broad = span * (.1 + .9 * k), I = [own + rim * chord * chord / 32, wide + own * .5, wide + rim * broad * broad / 12]; const gy = [w[1] * I[2] * w[2] - w[2] * I[1] * w[1], w[2] * I[0] * w[0] - w[0] * I[2] * w[2], w[0] * I[1] * w[1] - w[1] * I[0] * w[0]]; for (let i = 0; i < 3; i++) w[i] = clamp(w[i] + (t[i] - gy[i]) / I[i] * h, -12, 12);
    for (let i = 0; i < 3; i++) x[i] += v[i] * h; spin(R, w, h);
  }
  air(h, a, rho, push, stir) {
    const { w, brake: B, fill: k, half } = this, { k: size, area, chord } = this.g; const P = []; let mean = 0;
    /* 조각마다 제자리에서 맞는 바람. 받음각은 앞에서 3/4 되는 곳에서 잰다 */ for (let i = 0; i < N; i++) {
      const s = (i - 3) / 3.5, an = s * half, r = at(an, CHORD / 4, size), n = [sin(an), cos(an), 0], e = [cos(an), -sin(an), 0], g = stir ? stir(r) : STILL, u = [a[0] + g[0] - w[1] * r[2] + w[2] * r[1], a[1] + g[1] - w[2] * r[0] + w[0] * r[2], a[2] + g[2] - w[0] * r[1] + w[1] * r[0]], un = u[0] * n[0] + u[1] * n[1], us = u[0] * e[0] + u[1] * e[1], d = s < 0 ? B[0] * min(1, -s * 1.6) : B[1] * min(1, s * 1.6), al = atan2(un, u[2]), sp = hypot(...u), on = k * k * (this.flow[i] += (attached(al, d, 1) - this.flow[i]) * (1 - exp(-h * sp / (chord * LATE)))), cl = wing(al, d); mean += on * cl / N; P.push({ r, n, e, un, uc: u[2], us, d, al, on, cl, sp }); }
      /* 폭이 짧은 날개에서는 한쪽 양력만 따로 커지지 못하고 옆으로 퍼진다 */ for (const { r, n, e, un, uc, us, d, al, on, cl, sp } of P) { const V = hypot(un, uc), q = .5 * rho * area * (.03 + .97 * k), c = polar(al, d, k, on, cl * (1 - SPREAD) + mean * SPREAD), L = q * V * c[0], Dg = q * V * c[1], S = q * SKIN * sp * us; r[2] = chord * c[2]; push(r, [n[0] * (L * uc + Dg * un) + e[0] * S, n[1] * (L * uc + Dg * un) + e[1] * S, Dg * uc - L * un]); }
  }
  /* 줄. 어깨끈 넷과 조종줄 둘. 몸이 받는 힘은 F, 무게중심 둘레의 돌림힘은 T (세상 좌표) */
  lines(b, push, h, turn) {
    /* 끈이 헐거우면 하네스가 몸에서 그만큼 딸려 올라간 뒤에야 버틴다. 줄이 길어진 것과 같다 */ const { leg, chest } = b.belt, slip = [0, 1].map(i => LOOSE * (1 - leg[i]) + LOOSE / 3 * (1 - chest[0])); const { x, v, R, w, F, T, hand } = this, { x: bx, v: bv, R: bR, w: bw, f1: f } = b, C = f.C, Wb = mul(bR, bw), Wc = mul(R, w), half = this.half, { k: size, lines: LINES } = this.g; let far = 0, sum = 0; const dir = [], front = [0, 0];
    const line = (rb, pc, rest, stiff, damp) => { const r = mul(bR, rb), c = mul(R, pc), d = [0, 1, 2].map(i => x[i] + c[i] - bx[i] - r[i]), l = hypot(...d) || 1e-6, u = d.map(k => k / l), a = cross(Wc, c), e = cross(Wb, r), vr = u[0] * (v[0] + a[0] - bv[0] - e[0]) + u[1] * (v[1] + a[1] - bv[1] - e[1]) + u[2] * (v[2] + a[2] - bv[2] - e[2]), P = max(0, typeof stiff === 'function' ? stiff(l) : l > rest ? stiff * (l - rest) + damp * vr : 0); if (P > 0) { const p = u.map(k => k * P), q = cross(r, p); for (let i = 0; i < 3; i++) { F[i] += p[i]; T[i] += q[i]; } push(pc, mulT(R, p.map(k => -k))); } return [l, u, P]; };
    for (let i = 0; i < 4; i++) { const [s, e] = TIE[i], j = s < 0 ? 9 : 18, rb = [0, 1, 2].map(n => f.a[j + n] - f.com[n] + C[n * 3 + 1] * .06 + C[n * 3 + 2] * e * WEB), side = s < 0 ? 0 : 1, o = line(rb, at(s * WING * half, e < 0 ? FORE : AFT, size), LINES[i] + slip[side] - (e < 0 ? this.short[side] : 0), PULL, DAMP); this.root[i] = rb; if (e < 0) { front[side] = o[2]; const u = mulT(bR, o[1]); this.strap[side] = rb.map((c, n) => c + u[n] * .5); } far += o[0] / (LINES[i] + slip[side]) / 4; sum += o[2]; if (e > 0) dir.push([rb, mulT(bR, o[1])]); }
    if (!this.taut && far > .97) this.taut = true;
    /* 조종줄: 뒤쪽 어깨끈의 고리를 지나 손에 잡힌다. 손이 고리에 잠깐 머물면 쥐고, 쥐기 전과 묶인 동안은 고리가 버틴다. 고리에서 멀어진 만큼 뒷자락이 내려온다 */
    const q = this.dash * FLAP * size * size * this.fill; let both = true; for (let i = 0; i < 2; i++) { const [rb, u] = dir[i], ring = this.ring[i] = rb.map((c, n) => c + u[n] * .5), o = i ? 24 : 15, hd = [f.b[o] - f.com[0], f.b[o + 1] - f.com[1], f.b[o + 2] - f.com[2]], d = sub(ring, hd), l = hypot(...d) || 1e-6; if (this.grip[i] < 1) this.grip[i] = this.taut && l < .25 ? this.grip[i] + h / HOLD : 0; { /* 손이 내려온 만큼, 그 손이 쥔 것이 당겨진다. 앞 어깨끈은 힘에 부치면 도로 늘어난다 */ const to = this.grip[i] >= 1 ? clamp(hypot(...sub(this.strap[i], hd)) - SLACK, 0, RISER) * this.fore[i] * min(1, GRAB / max(1, front[i])) : 0; this.short[i] += (to - this.short[i]) * (1 - exp(-h / .1)); } const p = this.grip[i] >= 1 ? clamp((l - SLACK) / (THROW * size), 0, 1.1) * (1 - this.fore[i]) : 0, free = p > this.stow, P = q * (this.brake[i] = free ? p : this.stow), from = free ? hd : ring; both &&= free; const way = sub(pc0(i, half, x, R, bx, bR, size), from), wl = hypot(...way) || 1e-6, fb = (free ? d.map(c => c / l) : way.map(c => c / wl)).map(c => c * P); this.hand[i] = free ? fb : [0, 0, 0]; if (P > 0) { const fw = mul(bR, fb), tq = cross(mul(bR, from), fw); const pc = at((i ? .75 : -.75) * half, CHORD / 2, size); for (let n = 0; n < 3; n++) { F[n] += fw[n]; T[n] += tq[n]; } push(pc, mulT(R, fw.map(c => -c))); } }
    /* 어깨끈이 비벼져, 줄을 축으로 몸만 따로 도는 것을 말린다 */ { const u = [R[1], R[4], R[7]], q = -TWIST * min(1, sum / 400) * ((Wb[0] - Wc[0]) * u[0] + (Wb[1] - Wc[1]) * u[1] + (Wb[2] - Wc[2]) * u[2]); for (let i = 0; i < 3; i++) T[i] += u[i] * q; turn[1] -= q; }
    if (both && this.stow) this.stow = 0; this.load = sum;
  }
  /* 천이 땅이나 물에 닿으면 그 위에 얹힌다 */
  lie(g, h, m, push, t) { const { x, v, R, w } = this, W = mul(R, w); for (const [s, z] of [[-1, -.5], [-1, .5], [0, -.5], [0, .5], [1, -.5], [1, .5]]) { const p = at(s * this.half, z * CHORD, this.g.k), r = mul(R, p), n = [0, 0, 0], far = g.gap([x[0] + r[0], x[1] + r[1], x[2] + r[2]], n, 1.5, true); if (far > 0) continue; const d = min(1, -far), a = cross(W, r), V = [v[0] + a[0], v[1] + a[1], v[2] + a[2]], vn = V[0] * n[0] + V[1] * n[1] + V[2] * n[2], P = max(0, m * (60 * d - 6 * vn)), s2 = V.map((c, i) => c - vn * n[i]), sp = hypot(...s2) || 1e-6, fr = min(.6 * P, m / 6 * sp / h * .5); const q = n.map((c, i) => c * P - s2[i] / sp * fr), qb = mulT(R, q); for (let i = 0; i < 3; i++) v[i] += q[i] / m * h; const tb = cross(p, qb); for (let i = 0; i < 3; i++) t[i] += tb[i]; } }
}
