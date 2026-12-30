/* 첫 화면의 하늘. 땅은 없고 머리 위로 구름이 흐른다. 구름은 부피가 있는 무늬를 눈에서부터 짚어 가며 그리고, 햇빛이 지나온 만큼 어두워진다 */
import * as T from 'three'; import { plain } from './solid.js';
const { min, max, round, sqrt } = Math;
/* 땅이 없는 곳 */ export const AIRY = Object.assign(plain(-1e5), { skins: [] });
/* 구름 무늬 한 장의 크기(m). 무늬는 되풀이되므로 이만큼 옮겨도 보이는 하늘은 같다 */ export const TILE = 3600;
/* 제자리 가까이로 돌려놓으려면 옮길 만큼. 높이는 견줄 것이 없어 아무 때나 되돌린다 */ export const home = x => [-round(x[0] / TILE) * TILE, x[1] < 1000 || x[1] > 2000 ? 1500 - x[1] : 0, -round(x[2] / TILE) * TILE];
/* 뭉게구름 무늬(0~255). 가장 가까운 씨앗까지의 거리를 세 크기로 겹친다. 끝과 처음이 이어진다 */
export function noise(n, seed = 7) {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = new Float32Array(n ** 3); r();
  for (const [c, a] of [[4, .6], [8, .28], [16, .12]]) {
    const P = Float32Array.from({ length: c ** 3 * 3 }, r); for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x / n * c, Y = y / n * c, Z = z / n * c, i = X | 0, j = Y | 0, k = Z | 0; let d = 9; for (let K = k - 1; K < k + 2; K++) for (let J = j - 1; J < j + 2; J++) for (let I = i - 1; I < i + 2; I++) { const q = 3 * ((I + c) % c + c * ((J + c) % c + c * ((K + c) % c))), u = I + P[q] - X, v = J + P[q + 1] - Y, w = K + P[q + 2] - Z, l = u * u + v * v + w * w; if (l < d) d = l; } out[x + n * (y + n * z)] += a * max(0, 1 - sqrt(d)); } }
  let lo = 9, hi = -9; for (const v of out) { lo = min(lo, v); hi = max(hi, v); } return Uint8Array.from(out, v => round((v - lo) / (hi - lo) * 255));
}
const F = `precision highp float;precision highp sampler3D;varying vec2 u;uniform sampler2D sky;uniform sampler3D N;uniform mat4 inv;uniform vec3 at,sun,tone;uniform float low,high,cover,gold,blue;
const float PI=3.14159265;
vec3 air(vec3 d){return texture2D(sky,vec2(atan(d.z,d.x)/PI*.5+.5,asin(clamp(d.y,-1.,1.))/PI+.5)).rgb;}
float thick(vec3 p,bool fine){float h=(p.y-low)/(high-low);if(h<0.||h>1.)return 0.;float big=texture(N,p/${TILE}.*vec3(1.,1.6,1.)).r,vary=texture(N,vec3(p.xz/${TILE}.*2.,.37).xzy).r;float d=big*.8+vary*.2-(1.-cover)-.22*h*h-.35*smoothstep(.12,0.,h);if(d<=0.)return 0.;if(fine)d-=(1.-texture(N,p/${TILE}.*7.).r)*.17+(1.-texture(N,p/${TILE}.*29.).r)*.085;return clamp(d*6.,0.,1.);}
float hg(float m,float g){return (1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.25/PI;}
void main(){vec4 q=inv*vec4(u*2.-1.,0.,1.);vec3 d=normalize(q.xyz/q.w);vec3 back=air(vec3(d.x,max(d.y,.01),d.z)),c=vec3(0.);float see=1.;
 if(d.y>.015){float t0=max(0.,(low-at.y)/d.y),t1=min((high-at.y)/d.y,14000.);if(t1>t0){const int S=40;float ds=min((t1-t0)/float(S),150.),t=t0+ds*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float m=dot(d,sun),ph=mix(hg(m,.72),hg(m,-.15),.45);vec3 warm=tone*gold,cool=air(vec3(0.,1.,0.))*blue+air(normalize(vec3(sun.x,.12,sun.z)))*.10;
  for(int i=0;i<S;i++){vec3 p=at+d*t;float k=thick(p,true);if(k>.002){float l=0.,s=34.;vec3 o=p;for(int j=0;j<3;j++){o+=sun*s;l+=thick(o,false)*s;s*=2.6;}
    float lit=exp(-l*.02)+.3*exp(-l*.004),a=1.-exp(-k*ds*.03);vec3 e=warm*lit*ph*(1.-.6*exp(-k*6.))+cool*(.45+.55*(p.y-low)/(high-low));float far=1.-exp(-t/7500.);e=mix(e,back,far);c+=see*a*e;see*=1.-a;if(see<.02)break;}t+=ds;}}}
 gl_FragColor=vec4(back*see+c,1.);}`;
/* 한 점씩 어긋나게 짚은 자국을 이웃 아홉 점의 평균으로 지운다 */ const SOFT = 'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(t,u+vec2(i,j)*px).rgb;gl_FragColor=vec4(c/9.,1.);}';
let made = null; const grain = n => made ||= noise(n);
export class Heaven {
  constructor(gl, sky, sun) {
    const n = 64, t = this.grain = new T.Data3DTexture(grain(n), n, n, n); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
    this.gl = gl; [this.raw, this.to] = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false })); this.eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false }); this.soft = pass(SOFT, { t: { value: this.raw.texture }, px: { value: new T.Vector2() } }); this.mat = pass(F, { sky: { value: sky }, N: { value: t }, inv: { value: new T.Matrix4() }, at: { value: new T.Vector3() }, sun: { value: sun }, low: { value: 220 }, high: { value: 1250 }, cover: { value: .5 }, /* 구름에 닿는 햇빛의 빛깔 */ tone: { value: new T.Vector3(1, .67, .40) }, gold: { value: 52 }, blue: { value: .85 } }); const q = this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(q);
  }
  get texture() { return this.to.texture; }
  /* cam 에서 본 하늘. 구름은 사람(y)과 같은 높이를 두고 떠 있다. 부드러운 그림이라 절반 크기로 그리고, 화면이 커도 18만 점을 넘기지 않는다 */
  draw(cam, y, size) { const k = min(.5, sqrt(1.8e5 / (size.x * size.y))), w = max(2, round(size.x * k)), h = max(2, round(size.y * k)), { uniforms: U } = this.mat; if (this.to.width !== w || this.to.height !== h) { this.raw.setSize(w, h); this.to.setSize(w, h); this.soft.uniforms.px.value.set(1 / w, 1 / h); } U.inv.value.copy(cam.projectionMatrix).multiply(M.copy(cam.matrixWorldInverse).setPosition(0, 0, 0)).invert(); U.at.value.set(cam.position.x, cam.position.y - y, cam.position.z); const { gl } = this; for (const [m, to] of [[this.mat, this.raw], [this.soft, this.to]]) { this.quad.material = m; gl.setRenderTarget(to); gl.render(this.scene, this.eye); } gl.setRenderTarget(null); }
}
const M = new T.Matrix4();
