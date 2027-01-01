/* 바람에 휘는 나무. 줄기는 땅에 박힌 뾰족한 기둥이고, 바람이 수관을 밀면 나무의 뻣뻣함이 되민다. 흔들리는 빠르기를 정해 두지 않는다. 키, 굵기, 나무의 뻣뻣함, 얹힌 눈의 무게에서 나온다.
   바람의 작은 소용돌이는 물결의 합이고(air.js), 휘는 기둥은 물결마다 정해진 만큼 늦게 따라간다. 그래서 어느 때의 휜 정도든 앞의 일을 몰라도 바로 셈할 수 있다. 그림카드(woods.js)와 부딪히는 쪽(grove.js)이 같은 식을 쓴다 */
const { sqrt, hypot, sin, cos, atan2, PI, min } = Math;
/* 키에 견준 줄기의 밑동 반지름: 산의 가문비나무는 키가 가슴높이 지름의 70배쯤이다. 살아 있는 가문비나무의 뻣뻣함(Pa)과 무게(kg/m³), 줄기에 견준 수관의 무게 */ export const STEM = .0073; const STIFF = 5.5e9, WOOD = 850, LEAVES = .35;
/* 휜 모양은 높이의 제곱을 따른다. 그 모양으로 1m 휠 때 되미는 힘(N/m, 키 1m 마다)과, 함께 움직이는 무게(kg, 키의 세제곱마다) */
export const BACK = STIFF * PI * STEM ** 4 / 5, HEFT = WOOD * PI * STEM ** 2 * (1 / 105 + LEAVES / 3 / 7), /* 수관에 얹힌 무게가 꼭대기의 움직임에 보태는 몫 */ SHARE = 1 / 7;
/* 바람을 받는 넓이(키의 제곱마다)와 저항계수. 잎은 센 바람에 눕는다(초속 10m 에서 절반). PUSH: 그 힘이 꼭대기를 미는 몫, ZETA: 저절로 잦아드는 정도(나무의 속과, 이웃과 스치는 것) */
export const FACE = .15, DRAGGY = .55, FOLD = 10, PUSH = .35, ZETA = .06, /* 바람을 재는 높이(키의 몇 배). 숲에서는 수관의 위쪽이 바람을 거의 다 받는다 */ HUB = .8;
/* 수관이 덮은 넓이(키의 제곱마다). 종류마다 */ export const SPREAD = [.150, .175, .125, .30].map(r => PI * r * r); /* 잎이 진 나무에 견주어: 얹히는 눈의 몫과 바람이 미는 힘의 몫 */ export const HOLDS = .3, THINS = .35; SPREAD.push(SPREAD[3] * HOLDS);
/* 꼭대기가 밀려난 만큼 [동, 남](m). h: 키, kind: 종류, W: 그 높이의 고른 바람 [동, 위, 남, 거친 정도], waves: [{ a 방향과 세기, p 지금의 위상, w 그 자리에서 물결이 바뀌는 빠르기 }], load: 수관 1m² 에 얹힌 눈(kg), rho: 공기의 밀도 */
export function bend(h, kind, W, waves, load = 0, rho = 1.1) {
  const U = hypot(W[0], W[2]), K = BACK * h, M = HEFT * h ** 3 + load * SPREAD[kind] * h * h * SHARE, w0 = sqrt(K / M), c = (kind > 3 ? THINS : 1) * .5 * rho * DRAGGY * FACE * h * h * PUSH / (1 + U / FOLD), /* 바람 속에서 흔들리면 공기가 붙잡는다 */ z = ZETA + c * U / (M * w0), ux = U ? W[0] / U : 1, uz = U ? W[2] / U : 0; let x = 0, y = 0;
  for (const e of waves) { const r = e.w / w0, re = 1 - r * r, im = 2 * z * r, g = 1 / hypot(re, im), s = g * sin(e.p - atan2(im, re)), k = e.a[0] * ux + e.a[2] * uz; x += (e.a[0] + k * ux) * s; y += (e.a[2] + k * uz) * s; }
  /* 휘는 데에는 끝이 있다. 키의 5분의 1쯤에서 부러진다(부러지는 것은 그리지 않는다) */ const f = c * (U + W[3]) / K; let X = f * (W[0] + W[3] * x), Y = f * (W[2] + W[3] * y); const l = hypot(X, Y), top = h * .2, k = l > 0 ? top * Math.tanh(l / top) / l : 1; return [X * k, Y * k];
}
/* 흔들리는 한 번의 시간(초) */ export const beat = (h, kind = 0, load = 0) => 2 * PI * sqrt((HEFT * h ** 3 + load * SPREAD[kind] * h * h * SHARE) / (BACK * h));
const f = v => { const s = String(+v.toPrecision(8)); return /[.e]/.test(s) ? s : s + '.'; };
/* 같은 식의 셰이더. vec2 bendOf(키, 종류, 바람을 재는 자리, 얹힌 눈). breeze.js 의 BREATH 뒤에 붙인다 */
export const BEND = n => `vec2 bendOf(float h,float kind,vec3 at,float load){if(airOn<.5)return vec2(0.);vec4 W=airMean(at);float U=length(W.xz),K=${f(BACK)}*h,sp=kind>3.5?${f(SPREAD[4])}:kind>2.5?${f(SPREAD[3])}:kind>1.5?${f(SPREAD[2])}:kind>.5?${f(SPREAD[1])}:${f(SPREAD[0])},M=${f(HEFT)}*h*h*h+load*sp*h*h*${f(SHARE)},w0=sqrt(K/M),c=${f(.5 * 1.1 * DRAGGY * FACE * PUSH)}*h*h*(kind>3.5?${f(THINS)}:1.)/(1.+U/${f(FOLD)}),z=${f(ZETA)}+c*U/(M*w0);vec2 u=U>0.?W.xz/U:vec2(1.,0.),o=vec2(0.);
for(int i=0;i<${n};i++){float r=edW[i]/w0,re=1.-r*r,im=2.*z*r,p=dot(edK[i].xyz,at)+edK[i].w;vec2 a=edA[i].xz;o+=(a+dot(a,u)*u)*(sin(p)*re-cos(p)*im)/(re*re+im*im);}
vec2 d=c*(U+W.w)/K*(W.xz+W.w*o)*airBox.w;float l=length(d),t=h*.2;return l>1e-6?d*(t*tanh(l/t)/l):d;}`;
