/* 장면 위에 겹치는 표시. 흰 선 한 굵기로만 그리고, 색으로 경고하지 않는다. 읽고 판단하는 것은 플레이어다.
   aim 조준점: 마우스가 겨누는 곳. 2 면 움직일 때만 뜬다
   mark 진로 표식: 계기(gauge.js)가 잰 몸이 가는 쪽. 둘레에 지평선에서 잰 각도 눈금이 옅게 뜬다
   force 힘의 선: 몸이 바람과 줄에서 받는 힘을, 가는 쪽을 막는 몫(항력)과 떠받치는 몫(양력)으로 나눈 것
   ahead 도착 예측: 지금 받는 힘 그대로 풀어 본 길의 끝(sight.js) */
import * as T from 'three'; import { course, feel } from './sight.js'; import { G } from './body.js'; import { svg, put, Line } from './stroke.js';
const { min, max, sin, cos, tan, atan, atan2, hypot, exp, abs, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), P = new T.Vector3(), V = new T.Vector3(), RAD = PI / 180;
const n1 = x => x.toFixed(1), at2 = p => n1(p[0]) + ' ' + n1(p[1]);
/* 내다보는 시간(초), 1G 를 그리는 길이(m), 눈금 간격과 보이는 폭(도), 손을 멈춘 뒤 조준점이 남는 시간(초) */
const FAR = 4, LONG = 1.3, STEP = 10, NEAR = 13, STAY = .7;
class Text { constructor(root, c = '') { this.e = svg('text', c); root.append(this.e); } set(s, p, o = 1) { if (!s || !p) { put(this.e, { opacity: '0' }); return; } if (this.said !== s) this.e.textContent = this.said = s; put(this.e, { x: n1(p[0]), y: n1(p[1]), opacity: o.toFixed(2) }); } }
const ring = ([x, y], r) => `M${n1(x + r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0`;
export class Reticle {
  constructor(root) {
    this.root = root; this.scale = Array.from({ length: 17 }, (_, i) => ({ deg: (i - 8) * STEP, line: new Line(root), text: new Text(root, 'end') })); this.path = new Line(root); this.spot = new Line(root); this.left = new Text(root, 'mid'); this.lift = new Line(root); this.drag = new Line(root); this.liftName = new Text(root); this.dragName = new Text(root); this.mark = new Line(root); this.dot = new Line(root, 'dot'); this.reset();
  }
  reset() { this.a = this.n = this.was = null; this.stay = 0; }
  /* 화면에서의 자리. 눈 뒤에 있으면 없다 */ at(p, cam) { P.set(...p); V.copy(P).applyMatrix4(cam.matrixWorldInverse); if (V.z > -.3) return null; P.project(cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; }
  /* 아득히 먼 그 방향 */ way(yaw, pitch, cam) { const e = cam.position, F = 1e4; return this.at([e.x - sin(yaw) * cos(pitch) * F, e.y + sin(pitch) * F, e.z - cos(yaw) * cos(pitch) * F], cam); }
  /* f: 몸, x: 그리는 자리, look: 겨누는 쪽, kit: 계기, show: 켜 둔 것, wind: 그 자리의 바람 */
  draw(on, { f, x, look, kit, show, cam, wind, ground, dt }) {
    this.root.classList.toggle('off', !on); if (!on) { this.reset(); return; } const u = innerHeight / 100, a = feel(f), k = this.a ? 1 - exp(-dt / .12) : 1; this.a ||= [...a]; for (let i = 0; i < 3; i++) this.a[i] += (a[i] - this.a[i]) * k; const free = 1 - f.stand;
    this.ends(show.ahead, x, f, cam, wind, ground, u, dt); this.pull(show.force, x, f, cam, wind, u, free); this.course(show.mark, kit, cam, u, free); this.aim(show.aim, look, cam, u, free * (1 - f.hang), dt);
  }
  aim(on, { yaw, pitch }, cam, u, free, dt) {
    const w = this.was; if (w && hypot(yaw - w[0], pitch - w[1]) > 1e-4) this.stay = STAY; else this.stay = max(0, this.stay - dt); this.was = [yaw, pitch]; const o = free * (on === 2 ? min(1, this.stay / .3) : on), c = o > .02 && this.way(yaw, pitch, cam); this.dot.set(c && `M${at2(c)}h.01`, o);
  }
  course(on, kit, cam, u, free) {
    const v = kit.v || [0, 0, 0], s = hypot(...v), o = on ? free * clamp((s - 4) / 6, 0, 1) : 0, down = atan2(v[1], hypot(v[0], v[2])), c = o > .02 && this.way(atan2(-v[0], -v[2]), down, cam), r = u * .95; this.mark.set(c && ring(c, r) + `M${n1(c[0] - r)} ${n1(c[1])}h${n1(-u * 1.1)}M${n1(c[0] + r)} ${n1(c[1])}h${n1(u * 1.1)}`, o);
    /* 눈금은 표식이 놓인 세로줄의 방향에서 잰다. 똑바로 떨어질 때도 뜻이 있다 */ const d = cam.getWorldDirection(V), yaw = c ? atan2(-d.x, -d.z) - atan((c[0] / innerWidth * 2 - 1) * tan(cam.fov * RAD / 2) * cam.aspect) : 0;
    for (const t of this.scale) { const near = c ? o * .8 * exp(-(((down / RAD - t.deg) / NEAR) ** 2)) : 0, p = near > .03 && this.way(yaw, t.deg * RAD, cam); if (!p) { t.line.set(''); t.text.set(''); continue; } const X = p[0] - u * 5, l = u * (t.deg ? 1.1 : 2.6); t.line.set(`M${n1(X)} ${n1(p[1])}h${n1(-l)}`, near); t.text.set(`${abs(t.deg)}`, [X - l - u * .7, p[1] + u * .5], near); }
  }
  pull(on, x, f, cam, W, u, free) {
    const r = [0, 1, 2].map(i => f.v[i] - W[i]), s = hypot(...r), all = [this.lift, this.drag, this.liftName, this.dragName]; if (!on || s < 3 || free < .02) { for (const e of all) e.set(''); return; } const e = r.map(c => c / s), along = this.a.reduce((m, c, i) => m + c * e[i], 0), D = e.map(c => c * along), L = this.a.map((c, i) => c - D[i]), from = this.at(x, cam);
    for (const [F, line, name, say] of [[L, this.lift, this.liftName, '양력'], [D, this.drag, this.dragName, '항력']]) { const to = this.at(x.map ? [0, 1, 2].map(i => x[i] + F[i] / G * LONG) : x, cam), far = from && to ? hypot(to[0] - from[0], to[1] - from[1]) : 0; line.set(far && `M${at2(from)}L${at2(to)}`, free); name.set(far > u && `${say} ${(hypot(...F) / G).toFixed(1)}G`, far && [to[0] + u * 1.2, to[1] + u * .4], free); }
  }
  ends(on, x, f, cam, wind, ground, u, dt) {
    this.hit = null; const no = () => { this.path.set(''); this.spot.set(''); this.left.set(''); }; if (!on) { this.n = null; no(); return; } const { at, hit } = course(x, f.v, this.a, wind, ground, FAR), to = hit ? hit.x : at.at(-1), c = this.at(to, cam); this.hit = hit; if (!c) { no(); return; }
    /* 하늘에 있는 동안은 몸을 마주 보고, 땅에 닿으면 그 기울기대로 눕는다 */ const s = hypot(...f.v) || 1, N = hit ? hit.n : [0, 1, 2].map(i => -f.v[i] / s), k = this.n ? 1 - exp(-dt / .12) : 1; this.n ||= [...N]; for (let i = 0; i < 3; i++) this.n[i] += (N[i] - this.n[i]) * k; const L = hypot(...this.n) || 1, [nx, ny, nz] = this.n.map(c => c / L), e = cam.position, S = hypot(to[0] - e.x, to[1] - e.y, to[2] - e.z) * .034, l = hypot(ny, nx), A = l > .01 ? [ny / l, -nx / l, 0] : [1, 0, 0], B = [-nz * A[1], nz * A[0], nx * A[1] - ny * A[0]];
    let d = ''; for (let i = 0; i < 32; i++) { const a = cos(i / 16 * PI) * S, b = sin(i / 16 * PI) * S; d += (i ? 'L' : 'M') + at2(this.at([0, 1, 2].map(j => to[j] + A[j] * a + B[j] * b), cam) || c); } this.spot.set(d + 'Z'); this.left.set(hit && hit.t.toFixed(1), [c[0], c[1] - u * 4]);
    /* 몸에서 고리의 가장자리까지 */ const pts = []; for (let i = 3; i < at.length; i++) { const q = this.at(at[i], cam); if (!q) continue; if (hypot(q[0] - c[0], q[1] - c[1]) < u * 2.5) break; pts.push(q); } this.path.set(pts.length > 1 && 'M' + pts.map(at2).join('L'), .5);
  }
}
