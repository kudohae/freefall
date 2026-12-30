/* 관절 게이지. 관절마다 위 토막에서 아래 토막까지의 각도를 호 하나로 그린다. 밝은 호는 지금 각도, 옅은 호는 닿을 수 있는 끝까지다.
   어깨와 고관절은 벌린 만큼, 팔꿈치와 무릎은 편 만큼 길다. 허리는 곧은 자리에서 비틀고 굽힌 쪽으로 자란다 */
import { LO, HI, WAIST, LIMB, NQ, spread, pose, frame } from './body.js'; import { Line } from './stroke.js';
const { sin, cos, acos, abs, hypot, min, max } = Math, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(c => c / l); };
/* 호의 반지름(m) */ const R = { shoulder: .17, elbow: .1, hip: .24, knee: .14, twist: .3, bend: .3 };
/* 관절 o 에서 방향 d 를 축 n 둘레로 돌린 자리 */ const turn = (o, r, d, n) => { const m = cross(n, d); return t => o.map((c, i) => c + r * (d[i] * cos(t) + m[i] * sin(t))); };
/* q: 자세, f: pose 가 푼 몸. 자리는 몸 좌표다. limb: 그 관절을 움직이는, 잡을 수 있는 것 */
export function arcs(q, f) {
  const { a, t, C, hinge } = f, out = [], seg = (i, s = 1) => [t[i * 3] * s, t[i * 3 + 1] * s, t[i * 3 + 2] * s], at = i => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], angle = (u, v) => acos(min(1, max(-1, dot(u, v))));
  for (const [root, mid, k, i, h, down, front] of [['shoulder', 'elbow', 'H', 3, 0, [-C[1], -C[4], -C[7]], [C[2], C[5], C[8]]], ['hip', 'knee', 'F', 9, 6, [0, -1, 0], [0, 0, 1]]]) for (let n = 0; n < 2; n++) {
    const j = i + n * 3, s = n ? 1 : -1, S = 'LR'[n], limb = S + k, up = seg(j), low = seg(j + 1);
    { /* 몸통을 따라 내려간 쪽에서 위팔(허벅지)까지. 몸에 붙인 팔다리도 옆으로 벌어질 것으로 안다 */ const now = angle(down, up), c = cross(down, up), n = unit(hypot(...c) > 1e-6 ? c : front.map(x => x * s)); out.push({ key: root + S, limb, o: at(j), r: R[root], from: 0, now, full: max(now, END[root + S] || 0), at: turn(at(j), R[root], down, n) }); }
    { /* 위 토막에서 접힌 안쪽으로 돌아 아래 토막까지. 곧게 편 언저리에서도 굽는 축은 정해져 있다 */ const back = up.map(x => -x), x = [0, 1, 2].map(l => -hinge[h + n * 3 + l]); out.push({ key: mid + S, limb, o: at(j + 1), r: R[mid], from: 0, now: angle(back, low), full: max(angle(back, low), END[mid + S] || 0), at: turn(at(j + 1), R[mid], back, x) }); }
  }
  const o = [0, WAIST, 0], tw = q[0]; out.push({ key: 'twist', limb: 'waist', o, r: R.twist, from: LO[0], now: tw, full: HI[0], at: t => [R.twist * sin(t), WAIST, R.twist * cos(t)] }, { key: 'bend', limb: 'waist', o, r: R.bend, from: LO[1], now: q[1], full: HI[1], at: t => [R.bend * sin(tw) * sin(t), WAIST + R.bend * cos(t), R.bend * cos(tw) * sin(t)] }); return out;
}
/* 닿을 수 있는 끝: 팔다리를 다 벌리고 다 편 몸에서 잰 각도 */ const END = {}; { const q = new Float64Array(NQ), p = [0, 0, 0]; for (const k in LIMB) q.set(spread(1, 1, 0, LIMB[k], p), LIMB[k]); for (const g of arcs(q, pose(q, frame()))) END[g.key] = g.now; }
const FINE = .12;
export class Joints {
  constructor(root) { this.root = root; this.lines = {}; }
  /* spot: 몸 좌표를 화면의 자리로(눈 뒤면 null), held: 잡고 있는 손발 */
  draw(on, q, f, spot, held) {
    if (!on) { for (const k in this.lines) for (const l of this.lines[k]) l.set(''); return; }
    for (const g of arcs(q, f)) { const [rest, now] = this.lines[g.key] ||= [new Line(this.root, 'joint'), new Line(this.root, 'joint')], path = (a, b) => { const n = max(1, Math.ceil(abs(b - a) / FINE)); let d = ''; for (let i = 0; i <= n; i++) { const p = spot(g.at(a + (b - a) * i / n)); if (!p) return ''; d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); } return d; }, hot = held.has(g.limb); rest.set(path(g.from, g.full), hot ? .4 : .22); now.set(path(0, g.now), hot ? 1 : .62); }
  }
}
