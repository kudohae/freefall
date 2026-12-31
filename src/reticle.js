/* 장면 위에 겹치는 표시. 한 굵기의 선으로만 그리고, 색으로 경고하지 않는다. 읽고 판단하는 것은 플레이어다.
   흰 것은 게임이, 고글의 색(.gog)인 것은 고글이 보여 준다. 고글의 것은 표시 영역 밖으로 나가면 사라진다
   aim 조준점: 마우스가 겨누는 곳. 2 면 움직일 때만 뜬다
   mark 진로 표식: 계기(gauge.js)가 잰 몸이 가는 쪽. 둘레에 지평선에서 잰 각도 눈금이 옅게 뜬다
   force 힘의 선: 몸이 바람과 줄에서 받는 힘을, 가는 쪽을 막는 몫(항력)과 떠받치는 몫(양력)으로 나눈 것
   ahead 도착 예측: 지금 가는 쪽으로 곧게 그은 길(sight.js)이 땅에 닿는 자리에 붉은 빛점을 비춘다(lase.js). FAR 초 안에 닿지 않으면 비추지 않고, 먼 것은 흐리다 */
import * as T from 'three'; import { reach, feel } from './sight.js'; import { G } from './body.js'; import { svg, put, Line } from './stroke.js'; import { lase } from './lase.js';
const { min, max, sin, cos, tan, atan, atan2, hypot, exp, abs, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), P = new T.Vector3(), V = new T.Vector3(), RAD = PI / 180;
const n1 = x => x.toFixed(1), at2 = p => n1(p[0]) + ' ' + n1(p[1]);
/* 내다보는 시간(초), 1G 를 그리는 길이(m), 눈금 간격과 보이는 폭(도), 손을 멈춘 뒤 조준점이 남는 시간(초) */
const FAR = 30, /* 빛점이 흐려지기 시작하는 때(초), 떨어진 거리의 이만큼이 반지름이고 이보다 작지는 않다(m) */ SURE = 5, WIDE = .027, LEAST = .8, LONG = 1.3, STEP = 10, NEAR = 13, STAY = .7;
class Text { constructor(root, c = '') { this.e = svg('text', c); root.append(this.e); } set(s, p, o = 1) { if (!s || !p) { put(this.e, { opacity: '0' }); return; } if (this.said !== s) this.e.textContent = this.said = s; put(this.e, { x: n1(p[0]), y: n1(p[1]), opacity: o.toFixed(2) }); } }
const ring = ([x, y], r) => `M${n1(x + r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0`;
export class Reticle {
  constructor(root) {
    this.root = root; this.scale = Array.from({ length: 17 }, (_, i) => ({ deg: (i - 8) * STEP, line: new Line(root, 'gog'), text: new Text(root, 'end gog') })); this.lift = new Line(root); this.drag = new Line(root); this.liftName = new Text(root); this.dragName = new Text(root); this.mark = new Line(root, 'gog'); this.dot = new Line(root, 'dot'); this.reset();
  }
  reset() { lase.on.value = 0; this.hit = this.a = this.lamp = this.was = null; this.stay = 0; }
  /* 화면에서의 자리. 눈 뒤에 있으면 없다 */ at(p, cam) { P.set(...p); V.copy(P).applyMatrix4(cam.matrixWorldInverse); if (V.z > -.3) return null; P.project(cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; }
  /* 아득히 먼 그 방향 */ way(yaw, pitch, cam) { const e = cam.position, F = 1e4; return this.at([e.x - sin(yaw) * cos(pitch) * F, e.y + sin(pitch) * F, e.z - cos(yaw) * cos(pitch) * F], cam); }
  /* f: 몸, x: 그리는 자리, look: 겨누는 쪽, kit: 계기, show: 켜 둔 것, wind: 그 자리의 바람 */
  /* 고글의 표시 영역 안에 있는 만큼. 끝에서 2칸에 걸쳐 흐려진다 */ within([x, y]) { const u = min(innerWidth / 100, innerHeight * .0178), X = abs(x - innerWidth / 2) / u, Y = (y - innerHeight / 2) / u; return clamp(min(26 - X, Y + 21, 24 - Y) / 2, 0, 1); }
  /* glow: 고글의 밝기 */ draw(on, { f, x, look, kit, show, cam, wind, ground, dt, glow = 1 }) {
    this.root.classList.toggle('off', !on); if (!on) { this.reset(); return; } const u = innerHeight / 100, a = feel(f), k = this.a ? 1 - exp(-dt / .12) : 1; this.a ||= [...a]; for (let i = 0; i < 3; i++) this.a[i] += (a[i] - this.a[i]) * k; const free = 1 - f.stand;
    this.ends(show.ahead && free > .5, x, f, cam, ground, dt); this.pull(show.force, x, f, cam, wind, u, free); this.course(show.mark, kit, cam, u, free * glow); this.aim(show.aim, look, cam, u, free * (1 - f.hang), dt);
  }
  aim(on, { yaw, pitch }, cam, u, free, dt) {
    const w = this.was; if (w && hypot(yaw - w[0], pitch - w[1]) > 1e-4) this.stay = STAY; else this.stay = max(0, this.stay - dt); this.was = [yaw, pitch]; const o = free * (on === 2 ? min(1, this.stay / .3) : on), c = o > .02 && this.way(yaw, pitch, cam); this.dot.set(c && `M${at2(c)}h.01`, o);
  }
  course(on, kit, cam, u, free) {
    const v = kit.v || [0, 0, 0], s = hypot(...v), o = on ? free * clamp((s - 4) / 6, 0, 1) : 0, down = atan2(v[1], hypot(v[0], v[2])), c = o > .02 && this.way(atan2(-v[0], -v[2]), down, cam), r = u * .95; this.mark.set(c && ring(c, r) + `M${n1(c[0] - r)} ${n1(c[1])}h${n1(-u * 1.1)}M${n1(c[0] + r)} ${n1(c[1])}h${n1(u * 1.1)}`, c ? o * this.within(c) : 0);
    /* 눈금은 표식이 놓인 세로줄의 방향에서 잰다. 똑바로 떨어질 때도 뜻이 있다 */ const d = cam.getWorldDirection(V), yaw = c ? atan2(-d.x, -d.z) - atan((c[0] / innerWidth * 2 - 1) * tan(cam.fov * RAD / 2) * cam.aspect) : 0;
    for (const t of this.scale) { const near = c ? o * .8 * exp(-(((down / RAD - t.deg) / NEAR) ** 2)) : 0, p = near > .03 && this.way(yaw, t.deg * RAD, cam); if (!p) { t.line.set(''); t.text.set(''); continue; } const X = p[0] - u * 5, l = u * (t.deg ? 1.1 : 2.6), lit = near * this.within([X, p[1]]); t.line.set(`M${n1(X)} ${n1(p[1])}h${n1(-l)}`, lit); t.text.set(`${abs(t.deg)}`, [X - l - u * .7, p[1] + u * .5], lit); }
  }
  pull(on, x, f, cam, W, u, free) {
    const r = [0, 1, 2].map(i => f.v[i] - W[i]), s = hypot(...r), all = [this.lift, this.drag, this.liftName, this.dragName]; if (!on || s < 3 || free < .02) { for (const e of all) e.set(''); return; } const e = r.map(c => c / s), along = this.a.reduce((m, c, i) => m + c * e[i], 0), D = e.map(c => c * along), L = this.a.map((c, i) => c - D[i]), from = this.at(x, cam);
    for (const [F, line, name, say] of [[L, this.lift, this.liftName, '양력'], [D, this.drag, this.dragName, '항력']]) { const to = this.at(x.map ? [0, 1, 2].map(i => x[i] + F[i] / G * LONG) : x, cam), far = from && to ? hypot(to[0] - from[0], to[1] - from[1]) : 0; line.set(far && `M${at2(from)}L${at2(to)}`, free); name.set(far > u && `${say} ${(hypot(...F) / G).toFixed(1)}G`, far && [to[0] + u * 1.2, to[1] + u * .4], free); }
  }
  ends(on, x, f, cam, ground, dt) {
    const hit = this.hit = on ? reach(x, [...f.v], ground, FAR) : null, want = hit ? 1 - .5 * clamp((hit.t - SURE) / (FAR - SURE), 0, 1) : 0, o = lase.on, k = 1 - exp(-dt / .1); o.value += (want - o.value) * k; if (o.value < .01) o.value = 0; if (!hit) return;
    /* 떨림은 고르고, 새로 비출 때와 다른 바위로 건너뛸 때는 바로 옮긴다 */ const p = this.lamp, far = p ? hypot(...hit.x.map((c, i) => c - p[i])) : 1e9, e = cam.position, d = hypot(hit.x[0] - e.x, hit.x[1] - e.y, hit.x[2] - e.z); if (far > d * .25) this.lamp = [...hit.x]; else for (let i = 0; i < 3; i++) p[i] += (hit.x[i] - p[i]) * k; lase.at.value.set(...this.lamp, max(LEAST, d * WIDE));
  }
}
