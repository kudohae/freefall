/* 눈. s: 서 있는 정도(0 공중, 1 땅), h: 줄에 매달린 정도. 매달리면 천이 보이게 물러난다. 3인칭은 몸이 앞을 가리지 않게 조금 위에서, 1인칭은 머리에서 본다 */
import * as T from 'three'; const { min, max, exp } = Math, mix = (a, b, t) => a + (b - a) * t; import { AROUND } from './prep.js';
const BODY = new T.Quaternion(), BM = new T.Matrix4();
export class View {
  constructor(ground) { this.g = ground; this.cam = new T.PerspectiveCamera(68, 1, .12, 60000); this.cam.layers.enable(1); this.first = false; this.far = 1; this.lift = 0; this.vs = [0, 0, 0]; this.fov = this.wide = 68; /* wide: 고른 시야각. 1인칭은 여기서 14도 넓다 */ this.right = new T.Vector3(1, 0, 0); this.up = new T.Vector3(0, 1, 0); this.ahead = new T.Vector3(0, 0, -1); this.mini = new T.PerspectiveCamera(30, 1, .1, 50); this.mini.layers.set(1); }
  /* 제 몸을 살필 때: 고개를 내밀어 어깨 둘레에서 발 쪽을 본다. 서 있든 엎드려 날든 몸(R)을 기준으로 돈다 */
  over(at, R, yaw, pitch, dt) { const c = this.cam, r = AROUND; c.position.set(-Math.sin(yaw) * r, 0, -Math.cos(yaw) * r).applyQuaternion(BODY.setFromRotationMatrix(BM.set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1))).add(at); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.quaternion.premultiply(BODY); this.fov += (64 - this.fov) * (1 - exp(-dt * 9)); c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.right.setFromMatrixColumn(c.matrixWorld, 0); }
  /* w: 바람을 느끼는 정도. 나는 동안은 갈 길이 몸에 가리지 않게 더 위에서 본다 */ set(x, look, s, v, eye, dt, h = 0, w = 0) {
    const speed = Math.hypot(...v); /* 몸이 빨라지고 느려질 때 눈은 조금 늦게 따라간다. 그래서 몸이 바람에 밀리는 것이 보인다 */ if (Math.hypot(v[0] - this.vs[0], v[1] - this.vs[1], v[2] - this.vs[2]) > 14) this.vs = [...v]; const gl = 1 - exp(-dt / .4), lag = [0, 1, 2].map(i => { this.vs[i] += (v[i] - this.vs[i]) * gl; return max(-1.1, min(1.1, (this.vs[i] - v[i]) * mix(.24, .06, s))); });
    const c = this.cam; c.rotation.set(look.pitch, look.yaw, 0, 'YXZ'); c.updateMatrixWorld(); this.right.setFromMatrixColumn(c.matrixWorld, 0); this.up.setFromMatrixColumn(c.matrixWorld, 1); this.ahead.setFromMatrixColumn(c.matrixWorld, 2).negate();
    if (this.first) c.position.copy(eye); else {
      const p = [x[0], x[1] + mix(.15, .66, s), x[2]], u = mix(mix(1.15 + .75 * w, .35, s), .5, h), r = .45 * s, D = mix(mix(4.2, 3.4, s), 10.5, h), d = [0, 1, 2].map(i => -this.ahead.getComponent(i) * D + this.up.getComponent(i) * u + this.right.getComponent(i) * r + lag[i]), low = [p[0], p[1] - .3, p[2]], lift = this.g.height(p[0] + d[0], p[2] + d[2], p[1] + 2.4) + .35 - p[1] - d[1]; /* 뒤가 조금 높으면 카메라를 올리고, 벽이면 당긴다 */ this.lift += ((lift > 0 && lift < 2.4 ? lift : 0) - this.lift) * (1 - exp(-dt * 8)); d[1] += this.lift; const t = this.g.sweep([low[0], low[1] + .7, low[2]], d), k = t < 0 ? 1 : max(.12, t * .92); this.far = k < this.far ? k : this.far + (k - this.far) * (1 - exp(-dt * 5));
      c.position.set(p[0] + d[0] * this.far, p[1] + d[1] * this.far, p[2] + d[2] * this.far); { /* 눈도 겉면에서 조금 떨어진다 */ const n = this.n ||= [0, 0, 0], q = c.position.toArray(), l = .25 - this.g.gap(q, n, .25, true); if (l > 0) c.position.set(q[0] + n[0] * l, q[1] + n[1] * l, q[2] + n[2] * l); }
    }
    const f = (this.wide + (this.first ? 14 : 0) + min(14, max(0, speed - 20) * .27)) / (this.zoom || 1); this.fov += (f - this.fov) * (1 - exp(-dt * (this.zoom > 1 ? 12 : 3))); c.fov = this.fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.mini.position.copy(this.ahead).multiplyScalar(-4.6).addScaledVector(this.up, 1.2).add(new T.Vector3(...x)); this.mini.up.copy(this.up); this.mini.lookAt(x[0], x[1], x[2]);
  }
  size(w, h) { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
}
