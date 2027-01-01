/* 윙슈트. 팔다리 사이에 달린 천이다. "나는 상태"는 없고, 천이 얼마나 펼쳐졌는가(팔다리의 자리)와 공기가 얼마나 들어찼는가(puff)만 있다.
   천은 바람에 수직으로 밀리고, 그 힘은 천이 달린 손목, 허벅지, 발목이 버틴다. 활공, 기울기, 돌기는 모두 여기서 나온다 */
const { hypot, sqrt, abs, exp, min, max } = Math;
/* 옷의 모양은 네 치수로 정해진다. 활짝 폈을 때 폭²÷넓이가 실제 옷(1.05~1.5, 작은 옷은 더 홀쭉하다)과 맞게 골랐다. cuff: 손목 밑 끝단이 발목 쪽으로 내려온 정도, flap: 그 끝단이 다리와 나란히 뒤로 내려온 길이(허벅지의 몇 배), dip: 뒷단이 다리 쪽으로 파인 정도(음수면 불룩하다), tail: 꼬리가 발목 밑으로 나온 길이(종아리의 몇 배) */
export const CUTS = [
  { name: '제비', note: '작고 재빠르다. 빨리 날고 빨리 가라앉는다.', cuff: 0, flap: .3, dip: .15, tail: .06 },
  { name: '솔개', note: '밸런스가 좋다.', cuff: 0, flap: .9, dip: 0, tail: .06 },
  { name: '가오리', note: '좌우로 넓고 꼬리가 길다. 비교적 느긋하게 난다.', cuff: 0, flap: .9, dip: -.3, tail: .15 }
];
/* 천의 꼭짓점은 팔다리 끝을 섞은 자리다: [토막, 끝(0 시작, 1 끝), 몫]. 천이 받은 힘도 같은 몫으로 그 끝들이 버틴다 */
const mixp = (a, b, t) => [...a.map(([i, e, w]) => [i, e, w * (1 - t)]), ...b.map(([i, e, w]) => [i, e, w * t])], tri = (side, rear, ...p) => ({ side, rear, p });
export const corners = (c, n) => { const S = [[3 + n * 3, 0, 1]], W = [[4 + n * 3, 1, 1]], H = [[9 + n * 3, 0, 1]], K = [[9 + n * 3, 1, 1]], A = [[10 + n * 3, 1, 1]], G = [...mixp(W, A, c.cuff), [9 + n * 3, 1, c.flap], [9 + n * 3, 0, -c.flap]]; return { S, W, H, K, A, G, /* 뒷단에서 가장 파인 곳 */ N: mixp(mixp(G, A, .45), mixp(H, K, .7), c.dip), T: [[10 + n * 3, 1, 1 + c.tail], [9 + n * 3, 1, -c.tail]] }; };
for (const c of CUTS) { const [l, r] = [corners(c, 0), corners(c, 1)]; c.sail = [...[l, r].flatMap((q, n) => [tri(n, 0, q.S, q.W, q.H), tri(n, 0, q.H, q.W, q.G), tri(n, .5, q.H, q.G, q.N), tri(n, 1, q.H, q.N, q.A)]), tri(2, 1, l.H, l.A, r.H), tri(2, 1, r.H, l.A, r.A), tri(2, 1, l.A, l.T, r.T), tri(2, 1, l.A, r.T, r.A)]; }
/* 날개가 짧아 각도에 따라 이렇게 힘을 받는다: 붙어 흐르는 몫, 가장자리에서 말려 드는 몫, 다 떨어졌을 때 판으로 받는 몫. 앞의 둘은 폭²÷넓이가 1.5쯤인 날개의 이론값(1.9, 3.1)에 가깝다(Polhamus 1966) */
export const W = { KP: 1.9, KV: 3.1, PLATE: 1.2, STALL: .66, SOFT: .07, /* 스치는 저항, 접혀 펄럭이는 천의 저항, 앞으로 옮겨 걸리는 정도 */ RUB: .012, /* 부푼 천의 칸막이가 옆바람을 막는 정도 */ SKIN: .3, FLAP: .018, LEAD: .33, /* 뒤쪽 천은 앞 천이 아래로 꺾어 놓은 바람을 맞아 이만큼만 받는다 */ WASH: .72,
  /* 부푼 천이 팔다리와 몸을 매끈하게 감싸 줄이는 저항 */ SLEEK: .9, /* 한 배로 부푸는 데 지나는 거리(m), 새는 빠르기(m/s) */ GULP: 14, LEAK: 4 };
const V = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
export const corner = (f, q, o) => { o[0] = o[1] = o[2] = 0; for (const [i, e, w] of q) { const P = e ? f.b : f.a, j = i * 3; o[0] += P[j] * w; o[1] += P[j + 1] * w; o[2] += P[j + 2] * w; } return o; };
/* 이 자세에서 천이 펼쳐진 넓이와 향한 쪽 */
export function sails(f) {
  const cut = f.cut, SAIL = cut.sail, s = f.sail ||= SAIL.map(() => ({ c: [0, 0, 0], n: [0, 0, 0], A: 0 })), o = f.open ||= [0, 0, 0]; o[0] = o[1] = o[2] = 0;
  for (let i = 0; i < SAIL.length; i++) { const { side, p } = SAIL[i], q = s[i], [A, B, C] = V; corner(f, p[0], A); corner(f, p[1], B); corner(f, p[2], C); const x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2], X = C[0] - A[0], Y = C[1] - A[1], Z = C[2] - A[2], n = q.n; n[0] = y * Z - z * Y; n[1] = z * X - x * Z; n[2] = x * Y - y * X; const l = hypot(n[0], n[1], n[2]) || 1e-9, g = n[2] < 0 ? -1 : 1; for (let k = 0; k < 3; k++) { n[k] *= g / l; q.c[k] = (A[k] + B[k] + C[k]) / 3 - f.com[k]; } q.A = l / 2; o[side] += l / 2; }
  for (let k = 0; k < 3; k++) o[k] = min(1, o[k] / (cut.full ? cut.full[k] : 1)); return f;
}
/* 받음각의 사인 s 와 코사인 c 에서 천을 수직으로 미는 힘의 계수 */
export function normal(s, c) { const on = 1 / (1 + exp((s - W.STALL) / W.SOFT)); return on * (W.KP * s * c + W.KV * s * s) + (1 - on) * W.PLATE * s; }
/* 팔다리 토막이 천에 싸여 덜 받는 저항의 몫 */
const SIDE = [3, 3, 3, 0, 0, 3, 1, 1, 3, 2, 2, 3, 2, 2, 3];
export function sleek(f, i) { const k = SIDE[i], o = f.open; return 1 - W.SLEEK * f.suit * f.puff * sqrt(k < 3 ? o[k] * (k < 2 ? f.zip[k] : 1) : (o[0] * f.zip[0] + o[1] * f.zip[1]) / 2); }
/* 천이 받는 힘을 push(자리, 힘)로 준다. u: 몸이 맞는 바람, w: 도는 속도, dens(자리): 그 자리 유체의 밀도 */
export function cloth(f, u, w, dens, push) {
  const { sail: SAIL, full } = f.cut, Q = f.shear; for (let i = 0; i < SAIL.length; i++) {
    const { side, rear, p } = SAIL[i], { c, n, A } = f.sail[i], on = f.suit * (side < 2 ? f.zip[side] : 1); if (on * A < 1e-5) continue;
    let x = u[0] - (w[1] * c[2] - w[2] * c[1]), y = u[1] - (w[2] * c[0] - w[0] * c[2]), z = u[2] - (w[0] * c[1] - w[1] * c[0]); if (Q) { x += Q[0] * c[0] + Q[1] * c[1] + Q[2] * c[2]; y += Q[3] * c[0] + Q[4] * c[1] + Q[5] * c[2]; z += Q[6] * c[0] + Q[7] * c[1] + Q[8] * c[2]; } const sp = hypot(x, y, z) || 1e-9, k = .5 * dens(c) * on * sp, un = x * n[0] + y * n[1] + z * n[2], s = abs(un) / sp, co = sqrt(max(0, 1 - s * s));
    /* 덜 부푼 천은 늘어져 힘을 덜 받고 펄럭인다 */ const N = k * A * (.25 + .75 * f.puff) * normal(s, co) * (1 - (1 - W.WASH) * rear * co) * sp * (un < 0 ? -1 : 1), r = k * (A * W.RUB * 2 + full[side] * (1 - f.open[side]) * A / max(.02, full[side] * f.open[side]) * W.FLAP), d = W.LEAD * sqrt(A) * co / sp;
    /* 칸막이는 머리~발 쪽으로 서 있다. 그것을 가로지르는 바람만 막는다 */ let ex = n[2], ez = -n[0]; const el = hypot(ex, ez) || 1; ex /= el; ez /= el; const S = k * A * f.puff * W.SKIN * (x * ex + z * ez);
    /* 비스듬히 맞으면 힘이 바람이 드는 쪽에 걸린다 */ const X = c[0] - (x - un * n[0]) * d, Y = c[1] - (y - un * n[1]) * d, Z = c[2] - (z - un * n[2]) * d; push(X, Y, Z, n[0] * N, n[1] * N, n[2] * N, p); /* 스치는 힘과 옆을 막는 힘은 천 한가운데에 걸린다 */ push(c[0], c[1], c[2], x * r + ex * S, y * r, z * r + ez * S, p);
  }
}
/* 앞 구멍으로 드는 바람이 천을 부풀리고, 새는 만큼 꺼진다 */
export const inflate = (puff, V, dt) => min(1, max(0, puff + (V * (.15 + puff) * (1 - puff * .6) - W.LEAK * puff) / W.GULP * dt));
