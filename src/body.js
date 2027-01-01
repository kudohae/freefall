/* 15토막 몸과, 그 토막들이 공기에서 받는 힘. 화면은 모른다.
   몸 좌표: x 오른쪽, y 머리 쪽, z 등 쪽. 원점은 두 어깨 가운데. 단위 m, kg, 초.
   자세 q(14): 가슴 비틀기, 가슴 젖히기, 그리고 왼손·오른손(어깨에서)·왼발·오른발(엉덩이에서)의 자리. 손발의 x 는 바깥쪽이 + */
import { CUTS, sails, sleek, cloth } from './wing.js';
const { sqrt, hypot, min, max, sin, cos, abs } = Math;
export const G = 9.81, NQ = 14, NS = 15;
export const LIMB = { LH: 2, RH: 5, LF: 8, RF: 11 };
export const PART = ['head', 'chest', 'pelvis', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shankL', 'footL', 'thighR', 'shankR', 'footR'];
export const LEN = { uarm: .28, farm: .26, thigh: .43, shank: .42 };
export const WAIST = -.22;
const both = a => [...a, ...a], sides = (h, l) => [...both(h), ...both(l)];
/* 몸(kg)과, 토막마다 걸친 것: 헬멧과 고글 1.2, 어깨에서 허리까지 걸친 배낭 8.5(천 4.5, 배낭과 끈 4. 가슴과 골반에 나눈다), 옷 .6, 장갑 .25씩, 신발 .6씩 */
const BODY = 78, WORN = [1.2, 5, 4.1, ...sides([0, 0, .25], [0, 0, .6])]; export const MASS = BODY + WORN.reduce((a, b) => a + b), /* 윙슈트의 무게 */ SUIT = 3.5;
/* 토막 무게, 굵기, 원기둥에 가로로 부는 바람의 저항 계수, 끝을 맞바람에 세웠을 때의 저항 면적 */
const M = [.069, .216, .219, ...sides([.027, .016, .006], [.142, .043, .014])].map((x, i) => x * BODY + WORN[i]);
const DIA = [.17, 0, 0, ...sides([.09, .075, 0], [.15, .105, 0])], CD = [.6, 0, 0, ...sides([1.05, 1.05, 0], [1, 1.05, 0])], END = [.018, 0, 0, ...sides([.003, .003, 0], [.008, .005, 0])];
/* 몸통은 판으로 본다: 옆, 끝, 앞뒤에서 맞을 때의 저항 면적 */
const SLAB = { 1: [.055, .075, .34 * .27 * 1.2], 2: [.055, .07, .31 * .33 * 1.2] }, OWN = [.12, .25, .3];
/* 관절이 닿는 범위와, 편하게 바꾸는 크기. 손은 몸 앞으로 엇갈려 반대쪽 가슴까지 간다 */
/* 허리는 엉덩이 관절까지 합쳐 앞으로 80도쯤 숙인다 */ export const LO = [-.8, -1.4, ...both([-.17, -.52, -.42]), ...both([-.05, -.845, -.45])], HI = [.8, .6, ...both([.53, .52, .4]), ...both([.55, -.2, .5])];
export const EASE = [.29, .3, ...Array(12).fill(.2)], RATE = [2.2, 3, ...Array(6).fill(2.5), ...Array(6).fill(2)];

/* 손발을 벌린 정도(0~1)와 자리. 어깨나 엉덩이를 축으로 도는 활이다: 0은 몸에 붙인 것, 1은 활짝 벌린 것. 벌리면 손발은 바깥으로 가며 머리 쪽으로 올라간다.
   far: 팔다리를 편 정도(0~1). 앞뒤(z)는 건드리지 않는다 */
const SWING = i => i < 8 ? [.08, 1.75, (LEN.uarm + LEN.farm) * .99] : [-.03, .66, (LEN.thigh + LEN.shank) * .99];
export const openOf = (q, i) => { const [a, b] = SWING(i); return min(1, max(0, (Math.atan2(q[i], -q[i + 1]) - a) / (b - a))); };
export const farOf = (q, i) => min(1, hypot(q[i], q[i + 1], q[i + 2]) / SWING(i)[2]);
/* 무릎을 굽힌 각도는 엉덩이에서 발목까지의 길이로 정해진다. 허벅지는 그대로 두고 종아리를 접으면 발은 이만큼 등 쪽으로 온다 */
export const heel = far => { const { thigh: a, shank: b } = LEN, c = min(1, max(-1, ((far * (a + b) * .99) ** 2 - a * a - b * b) / (2 * a * b))); return b * sqrt(1 - c * c); };
/* 허리 위의 토막들이 허리를 굽히려는 돌림힘(가슴 비틀기, 젖히기). 바람이 토막마다 미는 힘에서, 온몸과 함께 빨라지는 데 드는 몫을 뺀다. a: 온몸의 가속, al: 도는 가속, w: 도는 빠르기 */
const UPPER = [0, 1, 3, 4, 5, 6, 7, 8], LOWER = [2, 9, 10, 11, 12, 13, 14];
/* 토막들을 한 덩어리로 보고 제 무게중심을 지나는 축(x, y, z) 둘레로 돌릴 때의 관성 */
function lump(f, set, x, y, z) { let m = 0, X = 0, Y = 0, Z = 0, s = 0; const { a, b, t, len } = f, mid = (j, k) => (a[j + k] + b[j + k]) / 2; for (const i of set) { const j = i * 3; m += M[i]; X += M[i] * mid(j, 0); Y += M[i] * mid(j, 1); Z += M[i] * mid(j, 2); } X /= m; Y /= m; Z /= m; for (const i of set) { const j = i * 3, p = mid(j, 0) - X, q = mid(j, 1) - Y, r = mid(j, 2) - Z, d = p * x + q * y + r * z, u = t[j] * x + t[j + 1] * y + t[j + 2] * z; s += M[i] * (p * p + q * q + r * r - d * d + len[i] * len[i] / 12 * (1 - u * u)); } return s + (OWN[0] * x * x + OWN[1] * y * y + OWN[2] * z * z) / 2; }
/* 허리를 비틀고 굽힐 때 움직이는 관성. 윗몸이 돌면 아랫몸은 거꾸로 돈다. 그래서 둘 가운데 가벼운 쪽보다도 가볍다 */
export function supple(f, q, o) { const c = cos(q[0]), s = sin(q[0]), two = (x, y, z) => { const a = lump(f, UPPER, x, y, z), b = lump(f, LOWER, x, y, z); return a * b / (a + b); }; o[0] = two(0, 1, 0); o[1] = two(c, 0, -s); return o; }
export function waist(f, q, a, al, w, o) { const { com } = f, P = f.P; let X = 0, Y = 0, Z = 0; for (const i of UPPER) { const j = i * 3, x = (f.a[j] + f.b[j]) / 2, y = (f.a[j + 1] + f.b[j + 1]) / 2, z = (f.a[j + 2] + f.b[j + 2]) / 2, rx = x - com[0], ry = y - com[1], rz = z - com[2], wr = w[0] * rx + w[1] * ry + w[2] * rz, ww = w[0] * w[0] + w[1] * w[1] + w[2] * w[2], m = M[i], fx = P[j] - m * (a[0] + al[1] * rz - al[2] * ry + w[0] * wr - rx * ww), fy = P[j + 1] - m * (a[1] + al[2] * rx - al[0] * rz + w[1] * wr - ry * ww), fz = P[j + 2] - m * (a[2] + al[0] * ry - al[1] * rx + w[2] * wr - rz * ww), h = y - WAIST; X += h * fz - z * fy; Y += z * fx - x * fz; Z += x * fy - h * fx; } o[0] = Y; o[1] = X * cos(q[0]) - Z * sin(q[0]); return o; }
export function spread(open, far, z, i, o) { const [a, b, l] = SWING(i), t = a + (b - a) * open, r = sqrt(max(.01, (l * far) ** 2 - z * z)); o[0] = r * sin(t); o[1] = -r * cos(t); o[2] = z; return o; }
export const frame = () => ({ /* 윙슈트: 천의 양(맨몸 0, 입으면 1), 부푼 정도, 두 팔 밑 천의 지퍼가 잠긴 정도 */ suit: 0, puff: 0, zip: [1, 1], cut: CUTS[0], a: new Float64Array(45), b: new Float64Array(45), t: new Float64Array(45), len: new Float64Array(15), hinge: new Float64Array(12), C: new Float64Array(9), com: new Float64Array(3), F: new Float64Array(3), T: new Float64Array(3), /* 토막마다 받는 힘 */ P: new Float64Array(45) });
/* 두 마디 팔다리: 끝을 p 에 두려면 가운데 마디는 어디에 있는가. pole 쪽으로 굽는다 */
const E = new Float64Array(9);
function bend(px, py, pz, l1, l2, ox, oy, oz) {
  let d = hypot(px, py, pz) || 1e-9; const ux = px / d, uy = py / d, uz = pz / d; d = min((l1 + l2) * .998, max(.12, d));
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)), k = ox * ux + oy * uy + oz * uz; let vx = ox - k * ux, vy = oy - k * uy, vz = oz - k * uz; const n = hypot(vx, vy, vz) || 1e-9; vx /= n; vy /= n; vz /= n;
  E[0] = ux * a + vx * h; E[1] = uy * a + vy * h; E[2] = uz * a + vz * h; E[3] = ux * d; E[4] = uy * d; E[5] = uz * d;
  E[6] = vy * uz - vz * uy; E[7] = vz * ux - vx * uz; E[8] = vx * uy - vy * ux;   // 굽는 축
}
export function pose(q, f) {
  const cy = cos(q[0]), sy = sin(q[0]), cx = cos(q[1]), sx = sin(q[1]), C = f.C, { a, b, t, len } = f;
  C[0] = cy; C[1] = sy * sx; C[2] = sy * cx; C[3] = 0; C[4] = cx; C[5] = -sx; C[6] = -sy; C[7] = cy * sx; C[8] = cy * cx;
  const ch = (x, y, z, o, i) => { o[i] = C[0] * x + C[1] * y + C[2] * z; o[i + 1] = C[3] * x + C[4] * y + C[5] * z + WAIST; o[i + 2] = C[6] * x + C[7] * y + C[8] * z; };
  ch(0, .32, -.02, a, 0); ch(0, .54, -.02, b, 0); ch(0, 0, 0, a, 3); ch(0, .25, 0, b, 3); a[6] = 0; a[7] = -.55; a[8] = 0; b[6] = 0; b[7] = WAIST; b[8] = 0;
  for (let n = 0; n < 2; n++) {
    const s = n ? 1 : -1, k = 2 + n * 3, i = (3 + n * 3) * 3; /* 팔을 내리면 팔꿈치가 옆이 아니라 뒤를 향한다 */ const dn = min(1, max(0, (-q[k + 1] - .1) / .13)); bend(q[k] * s, q[k + 1], q[k + 2], LEN.uarm, LEN.farm, s * (1 - .85 * dn), -.6, -.15 + 1.15 * dn);
    const X = s * .19, Y = .22, g = .17 / LEN.farm, ex = E[0], ey = E[1], ez = E[2], wx = E[3], wy = E[4], wz = E[5];
    ch(X, Y, 0, a, i); ch(X + ex, Y + ey, ez, b, i); ch(X + ex, Y + ey, ez, a, i + 3); ch(X + wx, Y + wy, wz, b, i + 3); ch(X + wx, Y + wy, wz, a, i + 6); ch(X + wx + (wx - ex) * g, Y + wy + (wy - ey) * g, wz + (wz - ez) * g, b, i + 6);
    f.hinge[n * 3] = C[0] * E[6] + C[1] * E[7] + C[2] * E[8]; f.hinge[n * 3 + 1] = C[4] * E[7] + C[5] * E[8]; f.hinge[n * 3 + 2] = C[6] * E[6] + C[7] * E[7] + C[8] * E[8];
  }
  for (let n = 0; n < 2; n++) {
    const s = n ? 1 : -1, k = 8 + n * 3, i = (9 + n * 3) * 3; bend(q[k] * s, q[k + 1], q[k + 2], LEN.thigh, LEN.shank, s * .25, 0, -1); const X = s * .09, Y = -.52;
    a[i] = X; a[i + 1] = Y; a[i + 2] = 0; b[i] = a[i + 3] = X + E[0]; b[i + 1] = a[i + 4] = Y + E[1]; b[i + 2] = a[i + 5] = E[2]; b[i + 3] = a[i + 6] = X + E[3]; b[i + 4] = a[i + 7] = Y + E[4]; b[i + 5] = a[i + 8] = E[5];
    const g = .18 / LEN.shank; for (let j = 0; j < 3; j++) { b[i + 6 + j] = a[i + 6 + j] + (E[3 + j] - E[j]) * g; f.hinge[6 + n * 3 + j] = E[6 + j]; }
  }
  const c = f.com; c[0] = c[1] = c[2] = 0;
  for (let i = 0; i < 15; i++) { const j = i * 3, x = b[j] - a[j], y = b[j + 1] - a[j + 1], z = b[j + 2] - a[j + 2], L = len[i] = hypot(x, y, z), m = M[i] / MASS / 2; t[j] = x / L; t[j + 1] = y / L; t[j + 2] = z / L; c[0] += m * (a[j] + b[j]); c[1] += m * (a[j + 1] + b[j + 1]); c[2] += m * (a[j + 2] + b[j + 2]); }
  return f.suit ? sails(f) : f;
}
/* 유체(공기나 물)가 이 자세에 하는 일. u: 몸이 맞는 흐름(몸 좌표), w: 도는 속도. 힘 F 와 무게중심 둘레의 돌림힘 T.
   물은 무거운 공기일 뿐이다. 물가에서는 h(무게중심의 높이)와 R 을 주어 토막마다 잠겼는지 보고, 밀어낸 만큼 뜬다 */
export const WATER = 1025, SHORE = 1.6;
/* 토막마다의 밀도(kg/m³). 숨을 들이쉰 가슴은 뜨고 다리는 가라앉는다. 그래서 물에서는 몸이 저절로 선다. 온몸으로는 985다 */ const DENSE = [1110, 795, 1010, ...sides([1070, 1130, 1160], [1050, 1090, 1100])];
const SPOT = [-.387, 0, .387];
/* f.shear: 몸 둘레에서 바람이 자리마다 달라지는 정도(몸 좌표, 1/초). 없으면 온몸이 같은 바람을 맞는다 */
export function air(f, u, w, rho, h, R) {
  const { a, b, t, len, com, F, T, C, shear: Q } = f, P = f.P; let k = .5 * rho; F.fill(0); T.fill(0); P.fill(0);
  for (let i = 0; i < 15; i++) {
    const j = i * 3, tx = t[j], ty = t[j + 1], tz = t[j + 2], cx = (a[j] + b[j]) / 2 - com[0], cy = (a[j + 1] + b[j + 1]) / 2 - com[1], cz = (a[j + 2] + b[j + 2]) / 2 - com[2], L = len[i], bare = f.suit ? sleek(f, i) : 1;
    for (const e of SPOT) {
      let rx = cx + tx * L * e, ry = cy + ty * L * e, rz = cz + tz * L * e, fx, fy, fz; if (R) k = .5 * (h + R[3] * rx + R[4] * ry + R[5] * rz < 0 ? WATER : rho); let x = u[0] - (w[1] * rz - w[2] * ry), y = u[1] - (w[2] * rx - w[0] * rz), z = u[2] - (w[0] * ry - w[1] * rx); if (Q) { x += Q[0] * rx + Q[1] * ry + Q[2] * rz; y += Q[3] * rx + Q[4] * ry + Q[5] * rz; z += Q[6] * rx + Q[7] * ry + Q[8] * rz; } const sp = hypot(x, y, z);
      if (DIA[i]) { const al = x * tx + y * ty + z * tz, nx = x - al * tx, ny = y - al * ty, nz = z - al * tz, p = k * bare * CD[i] * DIA[i] * L * hypot(nx, ny, nz) / 3, s = k * bare * (END[i] + .0628 * DIA[i] * L) * abs(al) * al / 3; fx = p * nx + s * tx; fy = p * ny + s * ty; fz = p * nz + s * tz; }
      else if (i < 3) { const S = SLAB[i], g = k * sp / 3; let lx = x, ly = y, lz = z; if (i === 1) { lx = C[0] * x + C[3] * y + C[6] * z; ly = C[1] * x + C[4] * y + C[7] * z; lz = C[2] * x + C[5] * y + C[8] * z; } const px = lx * S[0] * g, py = ly * S[1] * g * bare, pz = lz * S[2] * g, h = -.12 * ly / max(sp, 1e-6);   // 비스듬히 맞으면 힘이 앞쪽에 걸린다
        if (i === 1) { fx = C[0] * px + C[1] * py + C[2] * pz; fy = C[3] * px + C[4] * py + C[5] * pz; fz = C[6] * px + C[7] * py + C[8] * pz; rx += h * C[1]; ry += h * C[4]; rz += h * C[7]; } else { fx = px; fy = py; fz = pz; ry += h; } }
      else if (i < 9) { const n = x * C[2] + y * C[5] + z * C[8], p = k * .01836 * sp * n / 3, s = k * .004 * sp / 3; fx = p * C[2] + s * x; fy = p * C[5] + s * y; fz = p * C[8] + s * z; }
      else { const s = k * .02 * sp / 3; fx = s * x; fy = s * y; fz = s * z; }
      if (R && k > rho) { const l = k * 2 / DENSE[i] * M[i] * G / 3; fx += l * R[3]; fy += l * R[4]; fz += l * R[5]; }
      if (bare < 1 && i > 2 && !DIA[i]) { fx *= bare; fy *= bare; fz *= bare; }
      F[0] += fx; F[1] += fy; F[2] += fz; P[j] += fx; P[j + 1] += fy; P[j + 2] += fz; T[0] += ry * fz - rz * fy; T[1] += rz * fx - rx * fz; T[2] += rx * fy - ry * fx;
    }
  }
  if (f.suit) cloth(f, u, w, c => R && h + R[3] * c[0] + R[4] * c[1] + R[5] * c[2] < 0 ? WATER : rho, (x, y, z, X, Y, Z, at) => { F[0] += X; F[1] += Y; F[2] += Z; T[0] += y * Z - z * Y; T[1] += z * X - x * Z; T[2] += x * Y - y * X; /* 천이 달린 곳이 나눠 버틴다 */ for (const v of at) for (const [i, e, w] of v) { /* 어깨와 엉덩이에 걸린 몫은 가슴과 골반이 버틴다 */ const j = (e ? i : i < 9 ? 1 : 2) * 3, k = w / 3; P[j] += X * k; P[j + 1] += Y * k; P[j + 2] += Z * k; } });
  return f;
}
/* 관성: 팔다리를 오므리면 줄어든다 */
export function inertia(f, I) {
  const { a, b, t, len, com } = f; I.fill(0); for (let i = 0; i < 15; i++) { const j = i * 3, x = (a[j] + b[j]) / 2 - com[0], y = (a[j + 1] + b[j + 1]) / 2 - com[1], z = (a[j + 2] + b[j + 2]) / 2 - com[2], m = M[i], e = m * len[i] * len[i] / 12, X = t[j], Y = t[j + 1], Z = t[j + 2]; I[0] += m * (y * y + z * z) + e * (1 - X * X); I[4] += m * (x * x + z * z) + e * (1 - Y * Y); I[8] += m * (x * x + y * y) + e * (1 - Z * Z); I[1] -= m * x * y + e * X * Y; I[2] -= m * x * z + e * X * Z; I[5] -= m * y * z + e * Y * Z; }
  I[0] += OWN[0]; I[4] += OWN[1]; I[8] += OWN[2]; I[3] = I[1]; I[6] = I[2]; I[7] = I[5]; return I;
}
/* 팔다리가 몸 안에서 움직이며 갖는 각운동량. f 에서 g 로 dt 동안 */
export function swing(f, g, dt, o) {
  o[0] = o[1] = o[2] = 0; for (let i = 0; i < 15; i++) { const j = i * 3, x = (f.a[j] + f.b[j]) / 2 - f.com[0], y = (f.a[j + 1] + f.b[j + 1]) / 2 - f.com[1], z = (f.a[j + 2] + f.b[j + 2]) / 2 - f.com[2], X = ((g.a[j] + g.b[j]) / 2 - g.com[0] - x) / dt, Y = ((g.a[j + 1] + g.b[j + 1]) / 2 - g.com[1] - y) / dt, Z = ((g.a[j + 2] + g.b[j + 2]) / 2 - g.com[2] - z) / dt, m = M[i]; o[0] += m * (y * Z - z * Y); o[1] += m * (z * X - x * Z); o[2] += m * (x * Y - y * X); } return o;
}
/* 온도, 습도, 고도에서 공기의 무게 */
/* 기압(hPa), 공기가 품을 수 있는 수증기의 압력(hPa), 축축한 공기의 밀도(kg/m³) */ export const press = y => 1013.25 * (1 - 2.2558e-5 * y) ** 5.2559, vapor = T => 6.112 * Math.exp(17.67 * T / (T + 243.5)), thick = (p, T, e) => (p - .378 * e) * 100 / (287.05 * (T + 273.15));
/* 기온과 수증기에서 높이마다의 기압. 공기의 무게가 아래를 누른다(정역학 평형). 더운 공기는 가벼워서 위로 갈수록 기압이 천천히 준다. z0 에서는 표준 기압이다 */
export function column(temp, moist, z0) { const up = [Math.log(press(z0))], down = [up[0]], S = 100, k = G / 287.05, go = (L, s) => { const i = L.length - 1, z = z0 + s * (i + .5) * S, p = Math.exp(L[i]), T = (temp(z) + 273.15) / (1 - .378 * moist(z) / p); L.push(L[i] - s * k * S / T); }; return z => { const d = (z - z0) / S, L = d < 0 ? down : up, a = abs(d), i = min(200, Math.floor(a)); while (L.length < i + 2) go(L, d < 0 ? -1 : 1); return Math.exp(L[i] + (L[i + 1] - L[i]) * (a - i)); }; }
export const density = (y, temp = 12, hum = .6) => { const T = temp - .0065 * y; return thick(press(y), T, hum * vapor(T)); };
/* 활짝 폈을 때의 넓이: 왼팔, 오른팔, 다리 */
for (const c of CUTS) { const f = frame(), q = new Float64Array(NQ), p = [0, 0, 0]; for (const k in LIMB) q.set(spread(k[1] === 'H' ? .8 : .85, 1, 0, LIMB[k], p), LIMB[k]); f.suit = 1; f.cut = c; pose(q, f); c.full = [...f.open]; }
