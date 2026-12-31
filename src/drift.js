/* 공기에 떠서 실려 가는 것. 자리는 그림카드가 옮긴다: 저마다 제자리의 바람(breeze.js)을 읽어 그만큼 가고, 눈에서 멀어지면 반대쪽에서 다시 든다. 셔터가 열린 동안 지나간 만큼 길게 찍힌다 */
import * as T from 'three'; import { AIR, TALL, BREATH } from './breeze.js';
const FULL = 'void main(){gl_Position=vec4(position.xy,0.,1.);}', SHUTTER = 1 / 55; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export class Drift {
  /* 셔터를 얼마나 길게 여는가. 화면의 속도 번짐과 같은 몫이다 */ open = 1;
  /* n: 수(64의 배수), box: 눈에서 이만큼(m) 안에만 있다, sink: 가만한 공기에서 가라앉는 빠르기, look: 모양과 밝기를 정하는 셰이더, uni: 거기에 쓰는 값, sway: 떨어지며 흔들리는 정도 */
  constructor(gl, scene, { n, box, sink, vert, frag, uni = {}, additive = true, move = '', head = '' }) {
    this.gl = gl; this.box = box; this.n = n; const W = 64, H = Math.ceil(n / W), fresh = new Float32Array(W * H * 4); for (let i = 0; i < fresh.length; i++) fresh[i] = i % 4 === 3 ? rnd() : (rnd() * 2 - 1) * box; const first = new T.DataTexture(fresh, W, H, T.RGBAFormat, T.FloatType); first.needsUpdate = true; this.at = [0, 1].map(() => new T.WebGLRenderTarget(W, H, { count: 2, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false })); this.first = first; this.now = 0; this.was = null;
    this.go = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: FULL, uniforms: { ...AIR, ...uni, P: { value: first }, eye: { value: new T.Vector3() }, gone: { value: new T.Vector3() }, dt: { value: 0 }, time: { value: 0 } }, fragmentShader: `precision highp float;precision highp sampler3D;layout(location=0) out vec4 oP;layout(location=1) out vec4 oV;uniform sampler2D P;uniform vec3 eye,gone;uniform float dt,time;${TALL}${BREATH}${head}
void main(){vec4 p=texelFetch(P,ivec2(gl_FragCoord.xy),0);vec3 r=p.xyz-gone;r=mod(r+${box.toFixed(2)},${(box * 2).toFixed(2)})-${box.toFixed(2)};vec3 q=eye+r,v=windAt(q)-vec3(0.,${sink.toFixed(3)},0.);float alive=1.;${move}
oP=vec4(r+v*dt,p.w);oV=vec4(v,alive);}` });
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; this.g = g;
    this.uni = { ...AIR, ...uni, P: { value: null }, V: { value: null }, res: { value: new T.Vector2(1, 1) }, eyeV: { value: new T.Vector3() }, span: { value: SHUTTER }, on: { value: 1 } };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uni, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, vertexShader: `uniform sampler2D P,V;uniform vec2 res;uniform vec3 eyeV;uniform float span,on;varying float v,s;varying vec2 q;const float box=${box.toFixed(2)};${vert}`, fragmentShader: frag })); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false; scene.add(this.m);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.go); this.quad.frustumCulled = false; this.stage = new T.Scene(); this.stage.add(this.quad);
  }
  /* cam: 눈의 자리, v: 눈의 빠르기, on: 보이는가, much: 그릴 몫(0~1) */
  update(cam, v, on, dt, res, much = 1) {
    this.m.visible = !!on; if (!on) { this.was = null; return; } const { gl, go: { uniforms: U } } = this; this.g.instanceCount = Math.round(this.n * much); const w = this.was ||= cam.clone(); U.gone.value.copy(cam).sub(w); w.copy(cam); U.eye.value.copy(cam); U.dt.value = dt; U.time.value = (U.time.value + dt) % 1000; const to = this.at[this.now ^= 1]; U.P.value = this.ran ? this.at[this.now ^ 1].textures[0] : this.first; this.ran = true;
    const old = gl.getRenderTarget(), sh = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(to); gl.render(this.stage, this.cam); gl.setRenderTarget(old); gl.shadowMap.autoUpdate = sh; this.uni.P.value = to.textures[0]; this.uni.V.value = to.textures[1]; this.uni.res.value.copy(res); this.uni.eyeV.value.set(...v); this.uni.span.value = SHUTTER * this.open;
  }
}
/* 셔터가 열린 동안의 처음과 끝을 잇는 줄. a: 지금 자리(눈에서), b: 셔터가 열릴 때의 자리. size: 알갱이의 반지름(m) */
export const STREAK = `ivec2 id=ivec2(gl_InstanceID&63,gl_InstanceID>>6);vec4 T0=texelFetch(P,id,0),V0=texelFetch(V,id,0);vec3 a=T0.xyz,b=a-(V0.xyz-eyeV)*span;vec4 A=projectionMatrix*viewMatrix*vec4(cameraPosition+a,1.),B=projectionMatrix*viewMatrix*vec4(cameraPosition+b,1.);if(A.w<.3||B.w<.3||V0.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 P0=A.xy/A.w*res*.5,Q0=B.xy/B.w*res*.5,d=Q0-P0;float l=length(d);vec2 n=l>.001?d/l:vec2(1.,0.);float r=length(a),px=size/A.w*projectionMatrix[1][1]*res.y*.5,w=max(px,.9);float end=position.x*2.-1.;vec4 C=position.x<.5?A:B;vec2 off=(n*end+vec2(-n.y,n.x)*position.y)*w;gl_Position=C+vec4(off/res*2.*C.w,0.,0.);q=vec2(end*(1.+l*.5/w),position.y);s=l*.5/w;`;
