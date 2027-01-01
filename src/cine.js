/* 시네마틱 카메라. 카메라의 자리는 사람과 상관없이 세상에 정해져 있다: 크고 작은 눈금의 칸마다 하나씩이고, 땅에 걸친 칸이면 땅 위에 삼각대로 선다. 언제 와도 같은 자리다.
   고르는 법은 하나다. 앞으로 몇 초 동안 사람이 얼마나 잘 담기는가(worth)를 자리마다 셈해, 지금 카메라보다 나으면 넘긴다. 막 넘겼으면 더 나아야 넘기고(CUT), 오래 본 그림은 물린다(BORED).
   카메라를 돌리는 것은 사람이다. 도는 빠르기와 힘에 끝이 있어서, 코앞을 빠르게 지나가면 놓쳤다가 따라잡는다 */
const { min, max, exp, hypot, sin, cos, atan, atan2, floor, imul, abs, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI;
/* 눈금의 크기(m). 천천히 걸으면 가까운 자리가, 빠르게 날면 먼 자리가 저절로 낫다 */ const SPAN = [12, 24, 48, 96, 192];
/* 삼각대의 높이, 둘레에 비어 있어야 하는 거리(m) */ const TRIPOD = 1.7, ROOM = 1.2;
/* 내다보는 시간(초)과 그것을 나눈 수 */ const LONG = 7, STEPS = 12;
/* 몸의 몇 배 거리에서 반으로 작게 치는가, 이보다 빨리 돌려야 하면(라디안/초) 담기 어렵다 */ const FAR = 45, QUICK = .6;
/* 막 넘긴 그림을 지키는 세기와 그것이 잦아드는 시간, 그림이 물리는 시간, 떠난 자리가 도로 새로워지는 시간(초), 이만큼은 달라 보여야 넘긴 티가 난다(라디안) */ const CUT = .9, SETTLE = 3, BORED = 11, AGAIN = 25, TURNED = .45, TASTE = .3, /* 올려다볼수록 하늘만 담긴다 */ SKY = .6;
/* 아무 자리에서도 보이지 않으면 몸을 따라가는 눈이 낫다 */ const CHASE = .03;
/* 카메라맨: 따라붙는 빠르기(1/초), 도는 빠르기를 미리 아는 몫, 힘과 빠르기의 끝 */ const HAND = 6, KNOW = .8, FORCE = 14, SPIN = 2.5;
/* 넘겨받을 때는 이만큼(초) 뒤에 올 자리를 먼저 보고 있다 */ const EARLY = .2;
/* 렌즈의 끝에서 끝(도), 몸이 화면 높이에서 차지하게 하려는 몫 */ const LENS = [15, 50], FILL = .16;
const hash = (i, j, k, l) => { let h = imul(i, 0x27d4eb2d) ^ imul(j, 0x165667b1) ^ imul(k, 0x9e3779b1) ^ imul(l + 1, 0x85ebca6b); h = imul(h ^ h >>> 15, 0x2c1b3c6d); h = imul(h ^ h >>> 12, 0x297a2d39); return (h ^ h >>> 15) >>> 0; };
export class Cine {
  constructor() { this.on = false; this.yaw = this.pitch = this.fov = 0; this.land = null; this.round = 0; this.kept = new Map(); this.reset(); }
  /* 처음부터 다시 고른다. 기다리지 않고 그 장에서 고른다 */ reset() { this.site = null; this.age = 0; this.now = 0; this.left = new Map(); this.job = null; this.raw = true; this.rate = [0, 0]; this.was = null; }
  /* 눈금 l 의 칸 (i, k, j)에 놓인 카메라. 땅속이면 없다 */
  place(g, l, i, j, k) {
    const key = (((i + 4096) * 8192 + j + 4096) * 1024 + k + 64) * 8 + l, had = this.kept.get(key); if (had !== undefined) return had; if (this.kept.size > 20000) this.kept.clear();
    const s = SPAN[l], h = hash(i, j, k, l), x = (i + (h & 1023) / 1023) * s, z = (j + (h >>> 10 & 1023) / 1023) * s; let y = (k + (h >>> 20 & 1023) / 1023) * s, o = null; const low = g.height(x, z) + TRIPOD;
    if (low - y < s) { y = max(y, low); const p = [x, y, z]; if (g.gap(p, [0, 0, 0]) > ROOM && !g.leaf?.(x, y, z)) o = { key, p, /* 자리마다 타고난 맛. 그래서 컷의 길이가 고르지 않다 */ charm: 1 + TASTE * ((h >>> 7 & 255) / 127.5 - 1) }; } this.kept.set(key, o); return o;
  }
  /* 앞으로 지나갈 길의 점마다 이 자리에서 얼마나 잘 담기는가. 가려지는 것은 아직 모른다 */
  worth(p, S, out) {
    let sum = 0; const { v, big, murk } = S; for (let n = 0; n <= STEPS; n++) { const q = S.path[n], x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], h = x * x + z * z, d = Math.sqrt(h + y * y), cx = v[1] * z - v[2] * y, cy = v[2] * x - v[0] * z, cz = v[0] * y - v[1] * x, turn = max(hypot(cx, cy, cz) / (d * d + 1), abs(cy) / (h + 1)) / QUICK, far = d / (FAR * big), near = d / (1.5 * big);
      sum += out[n] = S.w[n] * exp(-murk * d) * near * near / (1 + near * near) * (1 - SKY * max(0, y / d)) / ((1 + far * far) * (1 + turn * turn)); } return sum;
  }
  sees(g, p, q) { return g[g.see ? 'see' : 'sweep'](p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]]) < 0; }
  /* 둘레의 자리를 모두 견준다. 오래 걸리므로 토막마다 쉬어 간다 */
  *hunt(g, { x, v, big, murk, still }) {
    const S = { v, big, murk, w: [], path: [] }; let all = 0; for (let n = 0; n <= STEPS; n++) { const t = n * LONG / STEPS; all += S.w[n] = exp(-t / LONG); S.path.push(x.map((c, i) => c + v[i] * t)); } S.w = S.w.map(w => w / all);
    const part = new Float64Array(STEPS + 1), { site } = this, real = p => { let sum = this.worth(p, S, part); return { sum, *check(least) { for (let n = 0; n <= STEPS && sum > least; n++) { if (!see(p, S.path[n])) sum -= part[n]; yield; } return sum; } }; }, see = (p, q) => this.sees(g, p, q);
    let had = CHASE; if (site) had = (yield* real(site.p).check(0)) * site.charm * (still ? 1 : exp(-this.age / BORED));
    /* 지금 그림과 보는 쪽이 너무 비슷하면 넘긴 것이 아니라 튄 것으로 보인다 */ const from = site ? x.map((c, i) => c - site.p[i]) : null, L = from ? hypot(...from) || 1 : 1, other = p => { if (!from) return 1; const a = x[0] - p[0], b = x[1] - p[1], c = x[2] - p[2], k = (a * from[0] + b * from[1] + c * from[2]) / (L * (hypot(a, b, c) || 1)), t = Math.acos(clamp(k, -1, 1)) / TURNED; return 1 - exp(-t * t); };
    const list = [], met = new Set(); for (let l = 0; l < SPAN.length; l++) { const s = SPAN[l]; for (let n = 0; n <= STEPS; n++) { const [a, b, c] = S.path[n], i = floor(a / s), k = floor(b / s), j = floor(c / s), id = (i * 8192 + j) * 1024 + k; if (met.has(id)) continue; met.add(id); for (let m = 0; m < 27; m++) { const o = this.place(g, l, i + m % 3 - 1, j + (m / 3 | 0) % 3 - 1, k + (m / 9 | 0) - 1); if (!o || o.round === this.round || o === site) { if (m % 9 === 8) yield; continue; } o.round = this.round; const gone = this.left.get(o.key), f = o.charm * other(o.p) * (gone === undefined ? 1 : 1 - exp((gone - this.now) / AGAIN)), w = this.worth(o.p, S, part) * f; if (w > CHASE) list.push({ o, f, w }); if (m % 9 === 8) yield; } } met.clear(); }
    this.round++; list.sort((a, b) => b.w - a.w); yield; let best = null, top = 0; for (const { o, f, w } of list) { if (w <= top) break; const sum = (yield* real(o.p).check(top / f)) * f; if (sum > top) { top = sum; best = o; } }
    /* 따라가는 눈도 카메라 하나로 친다. 처음 고를 때만 지킬 그림이 없다 */ const need = had + (this.raw ? 0 : CUT * exp(-this.age / SETTLE)); this.saw = { had, top, count: list.length }; if (best && top > need) return best; return site && had < CHASE && this.age > SETTLE ? null : site;
  }
  /* 화면 한 장마다. x 사람의 자리, v 빠르기, g 땅. big: 사람의 크기(m. 낙하산이 펴지면 커진다), high: 그 가운데가 몸보다 얼마나 위인가, murk: 공기가 가리는 정도(1/m), still: 쓰러진 몸이면 물리지 않고 지켜본다, ms: 고르는 데 쓸 시간. 보이는 자리가 없으면 거짓 */
  step(dt, x, v, g, { big = 2, high = 0, murk = 0, still = false, ms = .3 } = {}) {
    if (!dt) return !!this.site; if (g !== this.land) { this.land = g; this.kept.clear(); this.reset(); } this.age += dt; this.now += dt; const at = [x[0], x[1] + high, x[2]], t0 = performance.now();
    do { this.job ||= this.hunt(g, { x: at, v: [...v], big, murk, still }); const r = this.job.next(); if (!r.done) continue; this.job = null; this.raw = false; if (r.value !== this.site) this.take(r.value, at, v, big); break; } while (this.raw || performance.now() - t0 < ms);
    if (!this.site) return false; this.follow(dt, at, big); return true;
  }
  /* 넘겨받는다 */ take(o, at, v, big) { if (this.site) this.left.set(this.site.key, this.now); this.site = o; this.age = 0; this.was = null; this.rate = [0, 0]; if (!o) return; [this.yaw, this.pitch] = this.to(at.map((c, i) => c + v[i] * EARLY)); this.fov = this.lens(at, big); }
  to(q) { const { p } = this.site, x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2]; return [atan2(-x, -z), atan2(y, hypot(x, z))]; }
  lens(q, big) { const { p } = this.site; return clamp(2 * atan(big / (2 * FILL * max(1, hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])))) * 180 / PI, ...LENS); }
  follow(dt, at, big) {
    const to = this.to(at), was = this.was || to, had = [this.yaw, this.pitch]; this.was = to; /* 큰 걸음에서도 떨지 않게 나눠 푼다 */ const n = Math.ceil(dt / .01), h = dt / n; for (let a = 0; a < 2; a++) { const goes = wrap(to[a] - was[a]) / dt; for (let i = 0; i < n; i++) { const off = wrap(to[a] - goes * (dt - h * (i + 1)) - had[a]); this.rate[a] = clamp(this.rate[a] + clamp(HAND * HAND * off + 2 * HAND * (KNOW * goes - this.rate[a]), -FORCE, FORCE) * h, -SPIN, SPIN); had[a] += this.rate[a] * h; } }
    this.yaw = wrap(had[0]); this.pitch = clamp(had[1], -1.54, 1.54); this.fov *= (this.lens(at, big) / this.fov) ** (1 - exp(-dt * 1.5));
  }
  see(view) { const c = view.cam; c.position.set(...this.site.p); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); /* 원래 눈의 시야각(view.fov)은 두어, 돌아갈 때 당긴 렌즈가 풀리는 것이 보이지 않는다 */ c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); view.right.setFromMatrixColumn(c.matrixWorld, 0); view.up.setFromMatrixColumn(c.matrixWorld, 1); view.ahead.setFromMatrixColumn(c.matrixWorld, 2).negate(); }
}
