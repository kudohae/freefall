/* 공기에 떠다니는 꽃가루와 먼지. 낮은 해에 반짝인다. 저마다 제자리의 바람에 실려 가므로, 이것을 보면 바람이 보인다. 셔터가 열린 동안 지나간 만큼 길게 찍힌다 */
import * as T from 'three';
const COUNT = 2400, BOX = 10, SHUTTER = 1 / 55, SINK = .02;
export class Motes {
  /* 셔터를 얼마나 길게 여는가. 화면의 속도 번짐과 같은 몫이다 */ open = 1;
  constructor(scene, sun) {
    this.p = Float64Array.from({ length: COUNT * 3 }, () => Math.random() * 2 * BOX); this.w = new Float32Array(COUNT * 3); const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new T.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(T.DynamicDrawUsage); this.b = new T.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(T.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.instanceCount = COUNT;
    this.uni = { res: { value: new T.Vector2(1, 1) }, sun: { value: sun.clone() }, box: { value: BOX }, on: { value: 1 } };
    /* 멀수록 흐리고, 해 쪽을 볼수록 밝다. 길게 찍히면 그만큼 옅다 */
    this.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec3 a,b;uniform vec2 res;uniform vec3 sun;uniform float box,on;varying float v,s;varying vec2 q;
void main(){vec4 A=projectionMatrix*viewMatrix*vec4(cameraPosition+a,1.),B=projectionMatrix*viewMatrix*vec4(cameraPosition+b,1.);if(A.w<.3||B.w<.3){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 P=A.xy/A.w*res*.5,Q=B.xy/B.w*res*.5,d=Q-P;float l=length(d);vec2 n=l>.001?d/l:vec2(1.,0.);float r=length(a),px=.0036/A.w*projectionMatrix[1][1]*res.y*.5,w=max(px,.9);float end=position.x*2.-1.;vec4 C=position.x<.5?A:B;vec2 off=(n*end+vec2(-n.y,n.x)*position.y)*w;gl_Position=C+vec4(off/res*2.*C.w,0.,0.);
v=on*smoothstep(box,box*.55,r)*smoothstep(.5,1.6,r)*min(1.,px/w*px/w*3.)*w*2./(w*2.+l*.35)*(.35+2.4*pow(max(0.,dot(normalize(a),sun)),4.));q=vec2(end*(1.+l*.5/w),position.y);s=l*.5/w;}`, fragmentShader: `varying float v,s;varying vec2 q;void main(){float d=length(vec2(max(0.,abs(q.x)-s),q.y));gl_FragColor=vec4(vec3(1.,.86,.66)*v*2.*smoothstep(1.,.2,d),1.);}` })); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false; scene.add(this.m);
  }
  /* cam: 눈의 자리, v: 눈의 빠르기, wind(x, y, z) */
  update(cam, v, wind, dt, res) {
    this.m.visible = !!wind; if (!wind) return; this.uni.res.value.copy(res); const { p, w, a, b } = this, S = 2 * BOX, wrap = c => (c % S + S) % S, c = [cam.x, cam.y, cam.z];
    /* 바람은 한 장에 4분의 1씩 새로 읽는다. 그사이에는 먼지가 읽은 바람을 지닌다 */ this.n = ((this.n || 0) + 1) % 4; for (let i = 0; i < COUNT; i++) { const k = i * 3, r = [0, 1, 2].map(l => wrap(p[k + l] - c[l]) - BOX); if (i % 4 === this.n) { const u = wind(c[0] + r[0], c[1] + r[1], c[2] + r[2]); w[k] = u[0]; w[k + 1] = u[1] - SINK; w[k + 2] = u[2]; } for (let l = 0; l < 3; l++) { p[k + l] = wrap(p[k + l] + w[k + l] * dt); a.array[k + l] = r[l]; b.array[k + l] = r[l] - (w[k + l] - v[l]) * SHUTTER * this.open; } } a.needsUpdate = b.needsUpdate = true;
  }
}
