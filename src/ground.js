/* 땅의 높이. 실제 고도 자료(near 약 5m, far 약 80m 간격)를 그대로 쓰고, 보이는 땅과 막는 땅이 같다. 바다는 높이 0 */
const { floor, max, min, hypot } = Math;
/* 시에라그 절벽 턱에서 18m 뒤 */
export const HOME = { x: 704.3, z: 653.1, yaw: .393 };
/* 옆 칸과의 차이로 적힌 것을 높이(m)로 */
export function unpack(b, n) { const H = new Float32Array(n * n), N = n * n; for (let j = 0, i = 0; j < n; j++) { let v = 0; for (let k = 0; k < n; k++, i++) { v = (v + b[i] + (b[N + i] << 8)) & 65535; H[i] = v * .05 - 20; } } return H; }
/* 물가가 물인 칸과 땅인 칸 사이에 오게 하는 깊이(m) */ export const EDGE = 1.5;
export class Ground {
  constructor(near, far, T) { Object.assign(this, { near, far }, T); this.half = T.n * T.cell / 2; }
  grid(H, n, u, v) { const i = min(n - 2, max(0, floor(u))), j = min(n - 2, max(0, floor(v))), a = min(1, max(0, u - i)), b = min(1, max(0, v - j)), k = j * n + i; /* 그리는 삼각형과 같은 두 면. 칸은 높이가 덜 다른 두 귀를 이어 접는다. 늘 같은 쪽으로 접으면 비스듬히 지나는 축대와 둑이 톱니가 된다 */ if (Math.abs(H[k] - H[k + n + 1]) < Math.abs(H[k + 1] - H[k + n])) return a > b ? H[k] + (H[k + 1] - H[k]) * a + (H[k + n + 1] - H[k + 1]) * b : H[k] + (H[k + n] - H[k]) * b + (H[k + n + 1] - H[k + n]) * a; return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + n] - H[k]) * b : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - a) + (H[k + 1] - H[k + n + 1]) * (1 - b); }
  inside(x, z) { const h = this.half - this.cell; return x > -h && x < h && z > -h && z < h; }
  /* 호수의 깊이. 물가에서 0 이고 안쪽으로 갈수록 깊다(earth.js). 바다는 따로 없이 높이 0 아래가 물이다 */ depth(x, z) { const { deep: D, deepN: n } = this; if (!D || !this.inside(x, z)) return 0; const c = this.half * 2 / n; return max(0, this.grid(D, n, (x + this.half) / c - .5, (z + this.half) / c - .5) - EDGE); }
  /* 발이 닿는 바닥. 물속이면 물 밑이다 */ bed(x, z) { return this.rock(x, z) - (this.snow ? this.snow.sink(x, z) : 0); }
  /* 눈과 물 밑의 단단한 바닥 */ rock(x, z) { return this.deep ? this.crust(x, z) - this.depth(x, z) : this.crust(x, z); } /* 몸이 아무리 세게 떨어져도 여기까지다 */ last(x, z) { return this.rock(x, z) - (this.snow ? this.snow.crush(x, z) : 0); }
  /* 푹신한 눈에 묻힌 만큼 버티는 힘(N)과 미는 쪽 n */ pad(p, r, n, V, dt) { const s = this.snow; if (!s?.c) return 0; const below = this.crust(p[0], p[2]) + r - p[1]; if (below <= 0) return 0; this.normal(p[0], p[2], n, 1.5); /* 겉면으로 파고드는 빠르기만 친다. 스치며 미끄러지는 것은 박히는 것이 아니다 */ return s.hold(p[0], p[2], below, .05, V ? max(0, -(V[0] * n[0] + V[1] * n[1] + V[2] * n[2])) : 0, dt); }
  grip(x, z) { return this.snow ? this.snow.grip(x, z) : 1; } rub(x, z) { return this.snow ? this.snow.rub(x, z) : .4; }
  /* 자료에 적힌 겉면. 호수에서는 물의 겉면이다 */ crust(x, z) { return this.inside(x, z) ? this.grid(this.near, this.n, (x + this.half) / this.cell - .5, (z + this.half) / this.cell - .5) : this.grid(this.far, this.farN, (x - this.farX) / this.farCell - .5, (z - this.farZ) / this.farCell - .5); }
  height(x, z) { return max(0, this.crust(x, z)); }
  wet(x, z) { return this.crust(x, z) < 0 || this.depth(x, z) > 0; }
  /* 그 자리 물의 겉면 높이 */ level(x, z) { return this.depth(x, z) > 0 ? this.crust(x, z) : 0; }
  /* 겉면이 보는 쪽 */ face(x, z, o = [0, 0, 0], e = 1.5) { const a = this.height(x - e, z) - this.height(x + e, z), b = this.height(x, z - e) - this.height(x, z + e), n = hypot(a, 2 * e, b); o[0] = a / n; o[1] = 2 * e / n; o[2] = b / n; return o; }
  /* e: 얼마나 넓게 재는가. 발밑은 좁게 잰다 */
  /* 멀리까지 보아 가장 가까운 겉면까지의 거리. 옆에 선 절벽도 잡힌다. n: 거기서 나를 보는 쪽 */
  clear(p, n) { let best = p[1] - this.height(p[0], p[2]), X = 0, Z = 0, Y = best; for (let r = 2; r < best; r *= 1.5) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = r * Math.cos(a), z = r * Math.sin(a), y = max(0, p[1] - this.height(p[0] + x, p[2] + z)), l = hypot(r, y); if (l < best) { best = l; X = x; Z = z; Y = y; } } /* 고리는 성기다. 가장 가까웠던 자리에서 걸음을 줄여 가며 더 가까운 데로 내려간다 */ for (let step = best * .4, k = 0; step > best * .01 && k < 40; k++) { let to = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = X + step * Math.cos(a), z = Z + step * Math.sin(a), y = max(0, p[1] - this.height(p[0] + x, p[2] + z)), l = hypot(x, y, z); if (l < best) { best = l; to = [x, y, z]; } } if (to) [X, Y, Z] = to; else step /= 2; } const l = best || 1; n[0] = -X / l; n[1] = Y / l; n[2] = -Z / l; return best; }
  /* 눈은 땅을 따라 덮이므로 바닥의 기울기는 땅의 것이다 */ normal(x, z, o = [0, 0, 0], e = 1.5) { const a = this.rock(x - e, z) - this.rock(x + e, z), b = this.rock(x, z - e) - this.rock(x, z + e), n = hypot(a, 2 * e, b); o[0] = a / n; o[1] = 2 * e / n; o[2] = b / n; return o; }
  /* 가장 가까운 면까지의 거리와 그 면이 보는 쪽 n. water 면 물도 면으로 친다 */
  gap(p, n, e = .25, water) { const b = water ? this.rock(p[0], p[2]) : this.last(p[0], p[2]); if (water && this.wet(p[0], p[2])) { n[0] = n[2] = 0; n[1] = 1; return p[1] - this.level(p[0], p[2]); } this.normal(p[0], p[2], n, e); return (p[1] - b) * n[1]; }
  /* p 에서 d 만큼 가는 길에 땅(solid 면 물 밑바닥)에 닿으면 그 비율(0~1), 아니면 -1 */
  sweep(p, d, solid) { const at = solid ? (x, z) => this.last(x, z) : (x, z) => this.height(x, z); const L = hypot(d[0], d[1], d[2]), n = max(1, Math.ceil(L / .5)); for (let i = 0; i <= n; i++) { const t = i / n; if (p[1] + d[1] * t < at(p[0] + d[0] * t, p[2] + d[2] * t)) { let a = max(0, (i - 1) / n), b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (p[1] + d[1] * m < at(p[0] + d[0] * m, p[2] + d[2] * m)) b = m; else a = m; } return b; } } return -1; }
}
