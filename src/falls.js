/* 폭포. 물이 벼랑을 만나는 자리와 벼랑의 단면은 측량 자료에서 왔고(tools/cover.mjs), 떨어지는 모습은 낙하와 공기 저항과 바람의 셈에서 나온다.
   물은 떨어지며 덩이로 갈라진다. 덩이는 제 무게와 공기가 버티는 힘이 같아지는 빠르기(FALL)까지 빨라지고, 둘레의 바람을 늦게 따라간다. 덩이에서 뜯긴 잔 물방울(MIST)은 금세 바람을 따라 흩어진다 */
import { AIR, TALL, BREATH } from './breeze.js'; import * as T from 'three';
const { min, max, exp, log, hypot, sqrt, PI, ceil, round } = Math, G = 9.81, FALL = 18, MIST = 4.5, /* 벼랑 끝에서 튀어나가는 빠르기(m/s) */ LEAP = 2.2;
/* 한 줄: 머리(폭, 수량 m³/s, 벽에서 멀어지는 쪽 동, 남) 다음에 높이를 고르게 나눈 STEPS 점의 자리(동, 해발, 남) */ export const STEPS = 16, ROW = 4 + STEPS * 3;
/* 물길의 폭에서 수량을. 폭은 수량의 제곱근을 따른다(Leopold·Maddock 1953) */ export const flow = w => (w / 4.5) ** 2;
/* 떨어진 깊이 d 까지 걸리는 시간. 빠르기는 v 에 다가간다 */ export const since = (d, v) => { const L = v * v / G, e = d / L; return v / G * (e > 20 ? e + Math.LN2 : Math.acosh(exp(e))); };
/* 그 깊이에서 물줄기의 반지름(m). 덩이들은 저마다의 소용돌이에 밀려 떨어진 만큼 퍼진다 */ export const girth = (w, d) => w * .3 + .035 * d;
export class Falls {
  /* rows: 위의 줄들, air: 그 땅의 공기를 주는 함수 */
  constructor(rows, air = () => null) { this.air = air; this.n = rows.length / ROW | 0; this.list = Array.from({ length: this.n }, (_, k) => { const a = rows.subarray(k * ROW, (k + 1) * ROW), P = Array.from({ length: STEPS }, (_, i) => [a[4 + i * 3], a[5 + i * 3], a[6 + i * 3]]); return { w: a[0], q: a[1], out: [a[2], a[3]], P, top: P[0][1], drop: P[0][1] - P[STEPS - 1][1] }; }); }
  /* 높이 y 에서 물줄기의 가운데 [동, 남] */ mid(f, y) { const d = f.top - y, s = min(STEPS - 1.001, max(0, d / f.drop * (STEPS - 1))), i = s | 0, u = s - i, A = f.P[i], B = f.P[i + 1], t = since(max(0, d), FALL), lag = FALL / G, k = t - lag * (1 - exp(-t / lag)), x = A[0] + (B[0] - A[0]) * u, z = A[2] + (B[2] - A[2]) * u, o = this.air()?.mean?.(x + f.out[0] * 6, y, z + f.out[1] * 6) || [0, 0, 0], /* 벽 쪽으로는 밀리지 않는다 */ on = o[0] * f.out[0] + o[2] * f.out[1], wall = (x - f.P[0][0]) * f.out[0] + (z - f.P[0][2]) * f.out[1], free = LEAP * lag * (1 - exp(-t / lag)) + on * k, e = max(0, free - wall) ; return [x + f.out[0] * e + (o[0] - on * f.out[0]) * k, z + f.out[1] * e + (o[2] - on * f.out[1]) * k]; }
  /* 그 자리에 떨어지는 물(kg/m³) */ at(x, y, z) { let m = 0; for (const f of this.list) { if (y > f.top || y < f.top - f.drop || hypot(x - f.P[0][0], z - f.P[0][2]) > 60 + f.drop) continue; const [a, b] = this.mid(f, y), r = girth(f.w, f.top - y) + .3, d = (x - a) ** 2 + (z - b) ** 2; if (d < r * r * 9) m += f.q * 1000 / (min(FALL, sqrt(2 * G * (f.top - y)) + 1) * PI * r * r) * exp(-d / r / r); } return m; }
  /* 들리는 세기(0~1). 물이 떨어지며 내놓는 힘(수량 × 높이)의 아주 작은 몫이 소리가 되어 거리의 제곱으로 옅어진다. 1초에 0.4m³ 가 300m 떨어지면 100m 앞에서 65dB 쯤이다 */
  loud(x, y, z) { let I = 0; for (const f of this.list) { const A = f.P[0], B = f.P[STEPS - 1], t = min(1, max(0, (A[1] - y) / f.drop)), d = (x - A[0] - (B[0] - A[0]) * t) ** 2 + (z - A[2] - (B[2] - A[2]) * t) ** 2 + (y > A[1] ? y - A[1] : max(0, B[1] - y)) ** 2; I += f.q * f.drop / (d + 25); } return I > 1e-5 ? min(1, 10 ** ((10 * Math.log10(I) + 84 - 88) / 20)) : 0; }
}
/* 그리기. 물 덩이 하나가 세로로 긴 네모 하나다. 모두 한 번에 그린다 */
export class Pour {
  constructor(falls, light) {
    const tex = new T.DataTexture(new Float32Array((STEPS + 1) * max(1, falls.n) * 4), STEPS + 1, max(1, falls.n), T.RGBAFormat, T.FloatType), D = tex.image.data, S = []; falls.list.forEach((f, k) => { const o = k * (STEPS + 1) * 4; D.set([f.w, f.drop, ...f.out], o); f.P.forEach((p, i) => D.set([...p, 0], o + 4 + i * 4)); /* 덩이의 수는 공중에 떠 있는 물의 양을 따른다 */ const n = min(3200, ceil(f.drop * sqrt(f.w) * 4)); for (let i = 0; i < n; i++) S.push(k, (i + .5) / n, i % 4 ? 0 : 1, 0); }); tex.needsUpdate = true;
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('drop', new T.InstancedBufferAttribute(Float32Array.from(S), 4)); g.instanceCount = S.length / 4; this.tex = tex;
    this.uni = { ...AIR, sun: light.sun, hot: light.hot, cool: light.cool, rows: { value: tex }, time: AIR.flowT, tallPx: { value: 900 } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.uni, transparent: true, depthWrite: false, vertexShader: `precision highp sampler3D;uniform sampler2D rows;uniform float time,tallPx,dim;uniform vec3 sun,hot,cool;attribute vec4 drop;varying vec2 q;varying float v;varying vec3 tone;${TALL}${BREATH}
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
void main(){int k=int(drop.x);vec4 H=texelFetch(rows,ivec2(0,k),0);float id=drop.y*977.+drop.x*13.7,mist=drop.z,vt=mix(${FALL.toFixed(1)}*(.82+.3*h1(id)),${MIST.toFixed(1)}*(.7+.7*h1(id)),mist),lag=vt/${G},L=vt*lag,/* 잔 물방울은 내려오는 도중의 덩이에서 뜯겨 난다 */ from=mist*h1(id+3.)*.8*H.y,deep=H.y-from,e=deep/L,all=lag*(e>20.?e+.6931:log(exp(e)+sqrt(max(0.,exp(2.*e)-1.))));all=mist>.5?min(all,26.):all;
float ph=fract(time/all+h1(id+1.)),t=ph*all,x=t/lag,fell=from+L*(x-.6931+log(1.+exp(-2.*x)));if(fell>H.y){gl_Position=vec4(2.,2.,2.,1.);return;}
float s=clamp(fell/H.y*${STEPS - 1}.,0.,${STEPS - 1}.-.001);int i=int(s);vec3 A=texelFetch(rows,ivec2(1,k),0).xyz,P=mix(texelFetch(rows,ivec2(1+i,k),0).xyz,texelFetch(rows,ivec2(2+i,k),0).xyz,fract(s));P.y=A.y-fell;vec3 out3=vec3(H.z,0.,H.w),side=vec3(-H.w,0.,H.z);
vec3 W=windAt(P+out3*6.);float ride=t-lag*(1.-exp(-t/lag)),on=dot(W,out3),wall=dot(P-A,out3),free=${LEAP.toFixed(1)}*lag*(1.-exp(-t/lag))+on*ride,r=H.x*.3+.035*fell+mist*.06*t*(2.+length(W.xz));
/* 퍼지는 쪽은 덩이마다 다르다 */ float a=h1(id+5.)*6.283,b=sqrt(-log(1.-.97*h1(id+7.)))*.8;vec3 c=P+out3*(max(0.,free-wall)+max(-.2,cos(a)*b*r))+side*(dot(W,side)*ride+sin(a)*b*r)+out3*.35;
vec3 vel=vec3(W.x*(1.-exp(-t/lag)),-vt*tanh(x)-.6,W.z*(1.-exp(-t/lag))),eye=cameraPosition-c,n=normalize(vel),u=normalize(cross(n,eye));float far=length(eye),size=mist>.5?1.2+.12*t*(1.5+length(W.xz)*.3):(.09+.22*h1(id+9.)*h1(id+10.))*(1.+fell/80.)*sqrt(H.x),px=size*projectionMatrix[1][1]*tallPx*.5/far,w=size*max(1.,1.1/px),l=mist>.5?w:w+length(vel)*(.06+.16*h1(id+11.));
vec3 z=c+u*position.x*w+n*position.y*l;q=position.xy;/* 1km 너머는 여럿이 겹쳐 한 줄기로 보인다 */v=(mist>.5?.05*smoothstep(0.,.12,ph)*(1.-ph):.60*smoothstep(0.,.02,fell/H.y+.01)*(1.-.35*fell/(fell+120.)))*min(1.,px/.9+.15)*smoothstep(1.2,5.,far);
float m=max(0.,dot(normalize(-eye),sun)),day=wetAt(c).a;tone=cool*.85+hot*day*(.20+.9*pow(m,6.));gl_Position=projectionMatrix*viewMatrix*vec4(z,1.);}`, fragmentShader: 'varying vec2 q;varying float v;varying vec3 tone;void main(){float a=v*smoothstep(1.,.1,abs(q.x))*smoothstep(1.,.35,abs(q.y));if(a<.004)discard;gl_FragColor=vec4(tone,a);}' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; }
  update(dt, tall) { this.uni.time.value = (this.uni.time.value + dt) % 36000; this.uni.tallPx.value = tall; }
  free() { this.g.dispose(); this.tex.dispose(); this.mesh.material.dispose(); }
}
