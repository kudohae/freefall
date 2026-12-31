/* 부딪힌 뒤의 몸과 눈. 몸은 관절의 한계 말고는 아무것도 시키지 않고(ragdoll.js), 눈은 옆으로 빠져서 몸과 부딪힌 면을 함께 본다 */
import * as T from 'three'; import { frame, pose } from './body.js'; import { joints, bends, Ragdoll } from './ragdoll.js'; import { DT } from './flight.js';
const { min, max, exp, hypot, sin } = Math, mix = (a, b, t) => a + (b - a) * t, ease = t => (t = min(1, max(0, t))) * t * (3 - 2 * t), V = a => new T.Vector3(...a), UP = new T.Vector3(0, 1, 0), Q = new T.Quaternion();
export class Wreck {
  constructor() { this.f = frame(); this.R = new Float64Array(9); this.x = new Float64Array(3); this.up = [0, 1, 0]; this.head = new T.Quaternion(); }
  /* was, now: 부딪히기 전 마지막 두 걸음의 { x, R, q }. v: 그때의 빠르기 */
  start(g, was, now, v, cam) {
    const { f } = this, at = s => { pose(s.q, f); return joints(f, s.R, s.x); }, a = at(was), b = at(now); this.g = g; this.doll = new Ragdoll(g, b, a, DT, bends(f, now.R)); this.doll.wind = g.wind; this.doll.sky = g.sky; this.doll.frame(f, this); f.com.fill(0); this.at = V(now.x); this.look = this.at.clone(); this.last = this.at.clone(); 
    /* 부딪힌 면이 보는 쪽 */ const n = [0, 1, 0]; g.gap(now.x, n, .2, true); this.n = V(n); this.side = new T.Vector3().crossVectors(UP, this.n); if (this.side.lengthSq() < .05) this.side.crossVectors(UP, V(v)); if (this.side.lengthSq() < .05) this.side.set(1, 0, 0); this.side.normalize(); this.tail = V(v).setY(0); if (this.tail.lengthSq() < 1) this.tail.copy(this.n).setY(0); this.tail.normalize().negate();
    /* 몸의 왼쪽과 오른쪽 가운데 트인 쪽으로 빠진다 */ const room = s => { const d = this.side.clone().multiplyScalar(s * 4).addScaledVector(this.n, 1.6).addScaledVector(UP, .8), p = this.at.clone().addScaledVector(this.n, .4); const t = g.sweep(p.toArray(), d.toArray()); return t < 0 ? 1 : t; }; if (room(-1) > room(1)) this.side.negate(); this.from = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov };
  }
  /* t: 부딪힌 뒤의 시간, pace: 몸의 시간이 흐르는 빠르기. 돌려주는 것은 이 사이에 가장 세게 부딪힌 빠르기 */
  step(dt, t, pace, cam) {
    const { doll: d, f, g, look } = this; const bump = d.run(dt * pace); d.frame(f, this); f.com.fill(0); this.head.setFromUnitVectors(UP, V(this.up)); this.at.set(...d.heart()); this.speed = hypot(...(d.u || [0, 0, 0])) * pace;
    const X = this.at, far = 1 + .45 * ease(t / 2.4), P = X.clone().addScaledVector(this.side, 2.5 * far).addScaledVector(this.n, 1.25 * far).addScaledVector(this.tail, 1.1 * far).addScaledVector(UP, .55 * far), a = [0, 0, 0], clear = (p, r) => { const l = r - g.gap(p.toArray(), a, .3, true); if (l > 0) p.addScaledVector(V(a), l); }; clear(P, .5);
    /* 사이에 땅이 있으면 그 앞까지만 */ { const p = X.clone().addScaledVector(this.n, .4), w = P.clone().sub(p), k = g.sweep(p.toArray(), w.toArray()); if (k >= 0) { P.copy(p).addScaledVector(w, max(.2, k * .9)); clear(P, .3); } }
    const m = ease(t / .42); cam.position.lerpVectors(this.from.p, P, m); if (m < 1) clear(cam.position, .3); /* 튀는 것은 조금 늦게 따라가되, 나아가는 만큼은 놓치지 않는다 */ look.add(X).sub(this.last); this.last.copy(X); look.lerp(X, 1 - exp(-dt / .06)); cam.up.copy(UP); cam.lookAt(look); if (m < .999) { Q.copy(cam.quaternion); cam.quaternion.copy(this.from.q).slerp(Q, ease(t / .3)); }
    cam.fov = mix(this.from.fov, 46, m) - 3 * exp(-t * 14); /* 부딪힌 충격 */ const j = exp(-t * 11) * .05 + min(.02, bump / 1500); cam.position.x += sin(t * 171) * j; cam.position.y += sin(t * 233 + 1) * j; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return bump;
  }
  /* 렌즈: 색이 빠지고 둘레가 어두워진다. 닿는 순간은 번쩍한다. 흰 글자가 읽히게 조금 가라앉는다 */ lens(o, t) { const k = ease(t / 1.2); o.sat = mix(o.sat, .22, k); o.con = mix(o.con, .6, k); o.vig = mix(o.vig, .85, k); o.ex *= mix(1, .62, k) + .85 * exp(-t * 34); return o; }
}
