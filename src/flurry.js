/* 출정 화면에 내리는 눈비. 고른 바람과 떨어지는 빠르기로 나는 알갱이를, 산을 보는 눈과 같은 쪽을 보고 선 눈으로 그린다. 산을 돌리면 바람이 오는 쪽도 함께 돈다.
   바람만으로는 아무것도 그리지 않는다. 자리는 그래픽카드가 셈하므로 알갱이 수만큼 일이 늘지 않는다 */
import * as T from 'three';
const { min, max, sin, cos, round, exp, tan, PI } = Math, R = PI / 180, /* 눈앞 몇 m 부터 몇 m 까지 */ NEAR = 4, DEEP = 26, MOST = 9000, /* 1m³ 에 든 수. 시간에 1mm 가 1m/s 로 내릴 때. 실제로는 백이 넘지만 다 그리면 뿌옇기만 하다 */ THICK = .7, /* 눈을 뜨고 있는 동안(초). 이만큼 움직인 길이 꼬리다 */ OPEN = .012;
/* 바람이 dir 에서 speed 로 불고 sink 로 떨어질 때 알갱이가 가는 쪽(m/s). x 동, y 위, z 남 */ export const blown = (dir, speed, sink) => [-sin(dir * R) * speed, -sink, cos(dir * R) * speed];
/* 그것을 yaw 쪽에서 산을 보는 눈에 대면 오른쪽으로 얼마나 가는가 */ export const across = (dir, speed, yaw) => { const [x, , z] = blown(dir, speed, 0); return x * cos(yaw) - z * sin(yaw); };
export class Flurry {
  constructor() {
    const g = new T.InstancedBufferGeometry(), seed = new Float32Array(MOST * 4).map(() => Math.random()), two = () => [new T.Vector3(), new T.Vector3()]; g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4));
    this.off = two(); this.go = two(); this.see = null; this.mesh = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { box: { value: new T.Vector3(1, 1, DEEP) }, off: { value: this.off }, go: { value: this.go }, few: { value: 0 }, view: { value: new T.Vector2(1, 1) }, lit: { value: 1 } },
      vertexShader: `attribute vec4 seed;uniform vec3 box,off[2],go[2];uniform float few;uniform vec2 view;varying vec2 vAt;varying float vLong,vDim;
void main(){int k=float(gl_InstanceID)<few?1:0;vec3 p=mod(seed.xyz*box+off[k],box)-vec3(box.xy*.5,box.z+${NEAR}.),q=p-go[k]*${OPEN};vec4 a=projectionMatrix*vec4(p,1.),b=projectionMatrix*vec4(q,1.);vec2 A=a.xy/a.w*view*.5,B=b.xy/b.w*view*.5,d=A-B;float l=length(d),z=-p.z,/* 눈송이는 3cm, 빗방울은 3mm 안팎. 한 점보다 작으면 그만큼 옅다 */ w=(k==1?.009+.012*seed.w:.0018)*projectionMatrix[1][1]*view.y*.5/z,r=max(w,.75);vec2 n=l>.01?d/l:vec2(0.,1.);
vDim=min(1.,w/r*1.6)*sqrt(2.*r/(2.*r+l*.5))*smoothstep(0.,.1,(z-${NEAR}.)/box.z)*smoothstep(1.,.8,(z-${NEAR}.)/box.z)*(k==1?.95:1.5);vLong=l/r;vAt=vec2(position.x,position.y>0.?vLong+1.:-1.);r+=.75;vec2 at=(position.y>0.?A:B)+r*(n*position.y+vec2(-n.y,n.x)*position.x);vAt=vec2(position.x,position.y>0.?vLong+1.:-1.);gl_Position=vec4(at/(view*.5),0.,1.);}`,
      fragmentShader: `uniform float lit;varying vec2 vAt;varying float vLong,vDim;void main(){float d=length(vec2(vAt.x,vAt.y-clamp(vAt.y,0.,vLong)));gl_FragColor=vec4(vec3(.96,.98,1.)*lit,min(1.,vDim)*smoothstep(1.,.45,d));}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 99; this.mesh.visible = false;
  }
  /* v: 내리는 것(almanac.js 의 at), dir, speed: 고른 바람, cam: 산을 보는 눈, w, h: 그리는 크기(점) */
  step(dt, v, dir, speed, cam, w, h, lit) {
    const { uniforms: u } = this.mesh.material, H = 2 * (NEAR + DEEP) * tan(cam.fov / 2 * R) * 1.12, box = u.box.value.set(H * cam.aspect, H, DEEP), /* 고른 것이 바뀌면 그리로 서서히 간다 */ to = { rain: v.rate * (1 - v.snow) / v.sink[0], snow: v.rate * v.snow / v.sink[1], vr: v.sink[0], vs: v.sink[1] }, k = this.see ? 1 - exp(-dt * 5) : 1, s = this.see ||= { ...to }; for (const i in to) s[i] += (to[i] - s[i]) * k;
    const many = THICK * box.x * box.y * box.z, flakes = s.snow * many, all = min(MOST, flakes + s.rain * many); this.mesh.visible = all > 8; if (!this.mesh.visible) return; this.mesh.geometry.instanceCount = round(all); u.few.value = all * flakes / max(1e-6, flakes + s.rain * many); u.view.value.set(w, h); u.lit.value = lit;
    [s.vr, s.vs].forEach((sink, i) => { const go = this.go[i].set(...blown(dir, speed, sink)).transformDirection(cam.matrixWorldInverse).multiplyScalar(Math.hypot(speed, sink)), o = this.off[i].addScaledVector(go, dt); for (const a of ['x', 'y', 'z']) o[a] = ((o[a] % box[a]) + box[a]) % box[a]; });
  }
}
