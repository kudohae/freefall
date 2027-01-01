/* 고글 바깥 면에 맺힌 물방울. 하나하나가 물건이고, 세 힘만 셈한다
   붙는 힘: 물의 겉이 유리를 문 만큼(둘레에 비례). 작은 방울은 이 힘이 이겨 그 자리에 남는다
   무게: 몸이 느끼는 힘의 반대쪽으로 끌린다. 서 있으면 아래로 흐르고, 떨어지는 동안에는 무게가 없다
   바람: 맞바람은 얼굴에 부딪혀 둘레로 퍼진다. 바람이 오는 데에서는 잔잔하고 멀수록 빠르다. 그래서 방울은 날아가는 쪽에서 바깥으로 쓸려 나간다
   맺히는 물은 그때 몸이 맞는 비와 안개(soak.js)다. 흐르는 방울은 만난 방울을 삼켜 커지고, 지나간 자리에 잔 방울을 남긴다 */
import * as T from 'three'; const { min, max, hypot, sqrt, exp, log, cos, PI, random } = Math;
/* 화면 높이가 고글 위에서 차지하는 길이(m). 눈에서 3cm 앞이다 */ export const TALL = .052;
/* 붙는 힘(N/m. 물이 잘 미끄러지게 바른 유리), 물(kg/m³), 공기(kg/m³), 바람을 받는 넓이와 저항(반지름의 제곱에 곱한다), 미끄러질 때의 끈적임(N·s/m²), 얼굴의 둥근 정도(m) */ const HOLD = .02, WATER = 1000, AIR = 1.1, DRAG = .38, STICKY = .26, ROUND = .06;
/* 부딪힌 빗방울에서 튀지 않고 남는 몫, 빗방울과 안개가 모인 방울의 반지름(m), 이보다 작으면 마른다, 한꺼번에 두는 수 */ const STAY = .3, RAIN = .0010, MIST = .00035, TINY = .00012, MOST = 180;
export class Beads {
  /* 방울 하나: 자리(m, 가운데에서 오른쪽과 위), 반지름, 가는 빠르기, 흘린 거리 */
  constructor() { this.all = []; this.due = [0, 0]; }
  clear() { this.all.length = 0; this.due[0] = this.due[1] = 0; }
  /* 눈(cam)에 걸린 고글로 옮겨 잰다. rel: 공기에 대한 빠르기, felt: 몸이 느끼는 힘(m/s²), water: 공기 1m³ 에 든 [빗물, 안개](kg). 비는 가만히 있어도 6m/s 로 떨어지고, 얼굴이 마주 간 만큼 맞는다. 비껴 갈 때도 조금은 튄다 */
  wear(dt, cam, rel, felt, water) { const m = cam.matrixWorld.elements, on = (v, i) => v[0] * m[i] + v[1] * m[i + 1] + v[2] * m[i + 2], ahead = -on(rel, 8); this.step(dt, [water[0] * max(.6, ahead - 6 * m[9]), water[1] * max(0, ahead)], [-on(felt, 0), -on(felt, 4)], [-on(rel, 0), -on(rel, 4), ahead], cam.aspect); }
  /* hit: 1초에 고글 1m² 를 때리는 [비, 안개](kg), pull: 방울을 끄는 무게(m/s², [오른쪽, 위]), wind: 눈에서 잰 바람(m/s, [오른쪽, 위, 뒤]. 앞에서 오는 바람이면 뒤가 +), wide: 화면의 가로세로 비 */
  step(dt, hit, pull, wind, wide, dry = .00002) {
    if (!(dt > 0)) return; const { all } = this, H = TALL / 2, W = H * wide, rnd = this.rnd || random;
    for (const k of [0, 1]) { const r = k ? MIST : RAIN, keep = k ? 1 : STAY; this.due[k] = min(40, this.due[k] + hit[k] * keep * 4 * H * W * dt / (WATER * r ** 3)); while (this.due[k] >= 1) { this.due[k]--; const s = r * exp(.35 * sqrt(-2 * log(1 - rnd())) * cos(2 * PI * rnd())), b = { x: (rnd() * 2 - 1) * W, y: (rnd() * 2 - 1) * H, r: min(.0022, s), vx: 0, vy: 0, gone: 0, age: 0 }; const on = all.find(o => hypot(o.x - b.x, o.y - b.y) < o.r + b.r * .5); if (on) on.r = (on.r ** 3 + b.r ** 3) ** (1 / 3); else if (all.length < MOST) all.push(b); } }
    const n = Math.ceil(dt / .008), h = dt / n, born = []; for (const b of all) { b.age += dt; b.r -= dry * dt * (b.r < .0005 ? 1 : .3);
      for (let i = 0; i < n; i++) { /* 얼굴을 타고 흐르는 바람 */ const face = max(0, wind[2]) / ROUND, ux = wind[0] + face * b.x, uy = wind[1] + face * b.y, u = hypot(ux, uy), m = WATER * b.r ** 3, air = .5 * AIR * DRAG * 2 * b.r * b.r * u, fx = m * pull[0] + air * ux, fy = m * pull[1] + air * uy, f = hypot(fx, fy), v = max(0, f - HOLD * b.r) / (STICKY * b.r); if (!v) { b.vx = b.vy = 0; break; } const s = min(v, .6); b.vx = fx / f * s; b.vy = fy / f * s; b.x += b.vx * h; b.y += b.vy * h; b.gone += s * h; if (b.gone > b.r * 5) { b.gone = 0; const c = b.r * (.16 + .2 * rnd()); b.r = (b.r ** 3 - c ** 3) ** (1 / 3) * .985; born.push({ x: b.x - b.vx / s * b.r, y: b.y - b.vy / s * b.r, r: c, vx: 0, vy: 0, gone: 0, age: 1 }); } }
      if (b.r > TINY && (b.vx || b.vy)) for (const o of all) if (o !== b && o.r > TINY && hypot(o.x - b.x, o.y - b.y) < (o.r + b.r) * .85) { const [p, q] = o.r > b.r ? [o, b] : [b, o]; p.r = (p.r ** 3 + q.r ** 3) ** (1 / 3); q.r = 0; if (q === b) break; } }
    for (const b of born) if (all.length < MOST) all.push(b); let k = 0; for (const b of all) if (b.r > TINY && Math.abs(b.x) < W + b.r * 2 && Math.abs(b.y) < H + b.r * 2) all[k++] = b; all.length = k;
  }
}
/* 방울마다 볼록한 렌즈라 뒤의 것이 거꾸로 비친다. 비틀 만큼과 어두운 테를 작은 그림에 적어 두고, 마지막 셰이더(post.js)가 한 번 읽는다 */
export class Film {
  constructor(gl) {
    this.gl = gl; this.at = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(T.DynamicDrawUsage); this.go = new T.InstancedBufferAttribute(new Float32Array(MOST * 2), 2).setUsage(T.DynamicDrawUsage); const g = this.geo = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', this.at); g.setAttribute('go', this.go);
    this.mat = new T.ShaderMaterial({ uniforms: { wide: { value: 1 } }, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, toneMapped: false,
      vertexShader: 'attribute vec4 at;attribute vec2 go;uniform float wide;varying vec2 p;varying vec3 k;void main(){p=position.xy;vec2 e=vec2(go.y,-go.x);k=vec3(e,at.z);/* 달리는 방울은 길쭉하다 */ vec2 q=at.xy+(e*p.x*at.w+go*p.y/at.w)*at.z;gl_Position=vec4(q.x*2./wide,q.y*2.,0.,1.);}',
      fragmentShader: 'varying vec2 p;varying vec3 k;void main(){float q=length(p);if(q>=1.)discard;float e=1.-q*q,a=smoothstep(1.,.86,q);vec2 d=k.xy*p.x+vec2(-k.y,k.x)*p.y;gl_FragColor=vec4(-d*k.z*1.1*sqrt(e),q*q*q*.35,1.)*a;}' });
    const m = new T.Mesh(g, this.mat); m.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(m); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.to = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  }
  size(w, h) { this.to.setSize(max(1, w >> 1), max(1, h >> 1)); this.mat.uniforms.wide.value = w / h; }
  draw(all) { const n = this.geo.instanceCount = min(MOST, all.length), A = this.at.array, G = this.go.array; for (let i = 0; i < n; i++) { const b = all[i], v = hypot(b.vx, b.vy), /* 막 맺힐 때는 퍼지며 자란다 */ grow = min(1, b.age / .05 + .3); A[i * 4] = b.x / TALL; A[i * 4 + 1] = b.y / TALL; A[i * 4 + 2] = b.r / TALL * grow; A[i * 4 + 3] = 1 / sqrt(1 + min(1.2, v * 6)); G[i * 2] = v ? b.vx / v : 0; G[i * 2 + 1] = v ? b.vy / v : 1; } this.at.needsUpdate = this.go.needsUpdate = true; const c = this.gl.getClearColor(new T.Color()), a = this.gl.getClearAlpha(); this.gl.setRenderTarget(this.to); this.gl.setClearColor(0, 0); this.gl.clear(); this.gl.render(this.sc, this.cam); this.gl.setClearColor(c, a); return this.to.texture; }
}
