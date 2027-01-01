/* 고글 속의 작은 화면. 무엇을 어디에 비출지는 장비 창(locker.js)에서 고른다. 게임이 화면에 적는 글자와 달리 세상에 있는 물건이다. 그래서 모양을 꾸미지 않고 세 가지만 셈한다
   빛: 렌즈에 비친 빛은 바깥의 빛에 더해질 뿐 가리지 못한다. 어두운 숲 앞에서는 떠오르고, 눈밭 앞에서는 옅어진다. 밝기는 고글의 빛 감지기가 둘레를 재서 조금 늦게 따라간다
   무게: 고글은 머리에 끈으로 꽉 조여 둔 물건이다. 머리와 함께 움직이고, 눌린 스펀지의 두께만큼만 몸이 받는 힘에 밀리고 맞바람에 떤다
   눈: 화면은 눈이 제자리에 있을 때만 다 보인다. 고글이 밀리면 밀린 쪽부터 어두워진다 */
import * as T from 'three'; import { SPAN, LOG } from './gauge.js'; import { VALUES, LINES, INKS, AREA, read } from './instruments.js';
const { min, max, exp, sqrt, hypot, sin, PI, atan2, log, cos } = Math, clamp = (x, a, b) => min(b, max(a, x)), G = 9.81;
/* 화면의 점 수와, 눈에 보이는 절반 크기(--u) */ export const DOTS = [480, 360], FINE = 1.5, HALF = [22, 16.5];
/* 끈과 스펀지: 떨리는 빠르기(초당 번), 잦아드는 정도, 1G 에 밀리는 폭(--u), 50m/s 맞바람에 떨리는 폭(--u)과 기우는 폭(라디안), 가장 멀리 밀리는 폭. 바깥을 겹쳐 보는 화면은 멀리 있는 것으로 맞춰져 있어 고글이 기운 각도만큼만 움직인다 */ const BEAT = 25, CALM = .5, SAG = .17, BUFFET = .02, TWIST = .0004, FAR = 2;
/* 돌아가는 머리를 재서 진로 표식을 옮기기까지(초). 머리는 무거워서 이만큼(초)에 걸쳐 빨라진다 */ const LATE = .025, NECK = .06;
/* 마지막 색을 정하는 셰이더(post.js)에 더하는 글. c: 눈에 닿은 바깥의 빛(0~1), p: 화면의 자리 */
export const GLASS = `uniform sampler2D gT,gS;uniform vec4 gAt;uniform vec3 gInk,gRed;uniform vec2 gV,gE;uniform float gOn,gR,gLum,gDim;
vec3 worn(vec3 c,vec2 p){vec2 q=(p-gAt.xy)/gAt.zw,k=vec2(gAt.z*res.x,gAt.w*res.y);q=vec2(q.x*k.x*cos(gR)-q.y*k.y*sin(gR),q.x*k.x*sin(gR)+q.y*k.y*cos(gR))/k;float d=length(q);if(d>3.)return c;/* 비추는 막을 바른 유리라 바깥이 조금 어둡다. 눈 바로 앞에 있어 끝은 또렷하지 않다 */ c*=1.-.18*exp(-pow(d*.62,2.6))*gDim;vec2 f=abs(q);if(max(f.x,f.y)>1.08)return c;
/* 눈이 제자리에서 벗어난 만큼 끝이 어두워진다 */ vec2 e=abs(q+gE);float w=smoothstep(1.02,.84,e.x)*smoothstep(1.04,.84,e.y);
vec2 s=q*.5+.5;vec2 a=vec2(0.);/* r 글자, g 빨간 등 */ /* 떨리는 동안 지나간 자리에 번진다 */ for(int i=0;i<4;i++)a+=texture2D(gT,s+gV*(float(i)/3.-.5)).rg*.25;
/* 렌즈의 바깥 면에서 한 번 더 비친 것과, 유리 속에서 흩어진 것 */ a+=texture2D(gT,s+vec2(.007,-.012)).rg*.08+textureLod(gT,s,3.).rg*.13+textureLod(gT,s,5.).rg*.2;
/* 비추는 세기는 자리마다 조금씩 다르다 */ a*=.9+.1*sin(q.x*2.1+1.)*cos(q.y*1.7-.4);float amb=texelFetch(gS,ivec2(0),0).r;
return c+(gInk*(a.x+.008)+gRed*a.y)*w*gLum*(.3+1.9*amb);}`;
/* 기록계는 맨 위의 띠에, 값과 진로 표식은 그 아래에 선다. 띠의 아래 끝과, 값이 놓이는 가장 높은 줄과 낮은 줄(화면의 점) */ export const STRIP = 88, ROWS = [112, 316], EDGE = 66;
/* 고른 자리(AREA, 게임 화면의 몫)와 고글 화면의 점을 오간다 */ const [AX, AY] = AREA, [W0, H0] = DOTS;
export const place = ([x, y]) => [EDGE + (x - AX[0]) / (AX[1] - AX[0]) * (W0 - EDGE * 2), ROWS[0] + (y - AY[0]) / (AY[1] - AY[0]) * (ROWS[1] - ROWS[0])], unplace = ([X, Y]) => [AX[0] + (X - EDGE) / (W0 - EDGE * 2) * (AX[1] - AX[0]), AY[0] + (Y - ROWS[0]) / (ROWS[1] - ROWS[0]) * (AY[1] - AY[0])];
/* 켜진 점은 둘레로 조금 번져 글자가 살찐다 */ const word = (c, t, x, y, fat) => { c.fillText(t, x, y); c.lineWidth = fat; c.strokeText(t, x, y); }, NUM = 'B612,SUIT', NAME = 'SUIT,Plex';
/* 수신 불량. 속력이 이보다 크게 틀릴 수 있으면(m/s) 화면에 적는 마지막 자리(1km/h)를 믿을 수 없다. 빨간 등이 깜빡이는 빠르기(초당 번)와, 나아진 뒤에도 켜 두는 시간(초) */ export const DOUBT = 1 / 3.6, BLINK = 1.25, LINGER = 1.2, RED = '#ff3222';
/* 고글 화면 한 장. 나는 동안과 장비 창의 미리 보기가 같은 그림을 쓴다. set: 고른 것, said: 적을 글, way: 착륙 지점 쪽(라디안), rec: 기록계의 선, log: 그 값, sign: 진로 표식 { at, o, rungs: [[x, y, 도, 밝기]] }, poor: 수신 불량을 알리는 등이 켜져 있는가. 값마다 차지한 네모를 돌려준다 */
export function paint(c, { set: e, said, way = 0, rec, log, sign, poor }, ink = '#f00', red = '#0f0') {
  const box = {}; c.globalAlpha = 1; c.fillStyle = c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.textBaseline = 'alphabetic';
  for (const k in e.show) { const right = e.show[k][0] > .5, [X, at] = place(e.show[k]), [title, unit] = VALUES[k], z = e.size, /* 글자가 커도 위의 띠를 침범하지 않는다 */ Y = max(at, (rec.length ? STRIP : 0) + 27 * z), t = said[k] ?? ''; c.textAlign = 'left'; c.font = `400 ${30 * z}px ${NUM}`; const wide = c.measureText(t).width; c.font = `500 ${11.5 * z}px ${NAME}`; const named = e.name ? c.measureText(title).width : 0, tail = e.name && unit ? c.measureText(unit).width + 4 * z : 0, head = k === 'goal' ? 24 * z : 0, all = head + wide + tail, x = right ? X - all : X; c.globalAlpha = .85; if (e.name) { word(c, title, right ? X - named : X, Y - 16 * z, .35); if (unit) word(c, unit, x + head + wide + 4 * z, Y + 11 * z, .35); }
    c.globalAlpha = 1; c.font = `400 ${30 * z}px ${NUM}`; word(c, t, x + head, Y + 11 * z, .7 * z); if (head) { /* 가는 쪽이 위다 */ c.save(); c.translate(x + 9 * z, Y + z); c.rotate(way); c.scale(z, z); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.stroke(); c.restore(); } const w = max(named, all); box[k] = [right ? X - w : X, Y - 27 * z, w, 41 * z]; }
  if (rec.length) { const n = rec.length, gap = 22, w = (W0 - EDGE * 2 - gap * (n - 1)) / n; rec.forEach(([k, name, , a, z, say], i) => { const L = log[k], X = EDGE + i * (w + gap), m = L.length; c.globalAlpha = .85; c.font = `500 11.5px ${NAME}`; c.textAlign = 'left'; word(c, name, X, 44, .35); if (!m) return; c.globalAlpha = 1; c.font = `400 13px ${NUM}`; c.textAlign = 'right'; word(c, say(L[m - 1]), X + w, 44, .35); /* 오래된 것일수록 옅다 */ c.lineWidth = 1.5; const LONG = SPAN * LOG, at = j => [X + w * (1 - (m - 1 - j) / LONG), 80 - clamp((L[j] - a) / (z - a), 0, 1) * 27]; for (let s = 0; s < 6; s++) { const q = Math.floor(m - (5 - s) * LONG / 6), p = max(0, q - LONG / 6); if (q <= 0) continue; c.globalAlpha = .2 + .16 * s; c.beginPath(); for (let j = p; j <= min(m - 1, q); j++) j === p ? c.moveTo(...at(j)) : c.lineTo(...at(j)); c.stroke(); } }); }
  if (sign) { const [x, y] = sign.at; c.save(); /* 기록계가 있으면 그 띠에는 들어가지 않는다 */ if (rec.length) { c.beginPath(); c.rect(0, STRIP, W0, H0 - STRIP); c.clip(); } c.lineWidth = 1.6; c.globalAlpha = sign.o; c.beginPath(); c.arc(x, y, 7, 0, 7); c.moveTo(x - 7, y); c.lineTo(x - 17, y); c.moveTo(x + 7, y); c.lineTo(x + 17, y); c.moveTo(x, y - 7); c.lineTo(x, y - 12); c.stroke(); c.font = `400 11px ${NUM}`; c.textAlign = 'right'; c.textBaseline = 'middle'; for (const [X, Y, d, o] of sign.rungs) { const l = d ? 9 : 22; c.globalAlpha = o * .9; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X - 44, Y); c.lineTo(X - 44 - l, Y); c.stroke(); word(c, String(Math.abs(d)), X - 50 - l, Y + .5, .3); } c.restore(); }
  /* 전파 두 겹에 빗금. 오른쪽 아래 구석이라 값도 기록계도 닿지 않는다 */ if (poor) { const x = W0 - EDGE + 14, y = 320, cut = (w, how) => { c.globalCompositeOperation = how; c.lineWidth = w; c.beginPath(); c.moveTo(x - 10, y - 16); c.lineTo(x + 8, y + 2); c.stroke(); }; c.save(); c.globalAlpha = 1; c.fillStyle = c.strokeStyle = red; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); for (const r of [8.5, 15.5]) { c.beginPath(); c.arc(x, y, r, -PI * .76, -PI * .24); c.stroke(); } cut(6, 'destination-out'); cut(2.2, 'source-over'); c.restore(); }
  return box;
}
export class Dash {
  /* rnd: 떨림을 고르는 난수 */ constructor(rnd = Math.random) {
    this.rnd = rnd;
    const c = this.c = document.createElement('canvas'); [c.width, c.height] = DOTS.map(n => n * FINE); this.x = c.getContext('2d'); this.x.scale(FINE, FINE); const t = this.tex = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.colorSpace = T.NoColorSpace;
    /* 빛 감지기: 점 하나짜리 그림 둘을 번갈아 쓰며 둘레의 밝기를 천천히 따라간다 */ this.cells = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }));
    this.meter = new T.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t,was;uniform float ex,k;void main(){float s=0.;for(int i=0;i<32;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/32.)*.3;vec3 c=texture2D(t,vec2(.5)+vec2(cos(a)*.6,sin(a))*r).rgb*ex;s+=min(1.,dot(c,vec3(.2126,.7152,.0722)));}gl_FragColor=vec4(mix(texelFetch(was,ivec2(0),0).r,s/32.,k));}', uniforms: { t: { value: null }, was: { value: null }, ex: { value: 1 }, k: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false });
    this.uni = { gT: { value: t }, gS: { value: null }, gAt: { value: new T.Vector4(.5, .5, 1, 1) }, gInk: { value: new T.Vector3() }, gRed: { value: new T.Vector3(...new T.Color(RED).toArray()) }, gV: { value: new T.Vector2() }, gE: { value: new T.Vector2() }, gOn: { value: 0 }, gR: { value: 0 }, gLum: { value: 1 }, gDim: { value: 1 } }; this.fresh = true; this.said = {}; this.reset();
  }
  /* 벗거나 가려진 동안. 다시 비출 때 처음부터 켜진다 */ rest() { this.on = this.uni.gOn.value = 0; this.look = null; }
  /* 뛰기 전에 한 번 그려, 처음 비출 때 화면이 멈추지 않게 한다 */ warm() { this.uni.gOn.value = 1; this.uni.gLum.value = this.uni.gDim.value = 0; this.tex.needsUpdate = true; }
  reset() { this.at = [0, 0, 0]; this.v = [0, 0, 0]; this.look = null; this.rate = [0, 0]; this.on = 0; this.wait = 0; this.poor = this.beat = 0; }
  dress({ eye: e, rec: r }, { ink, lum } = e) { this.set = e; this.rec = e.on && r.on ? LINES.filter(l => r.show[l[0]]) : []; this.lum = lum; this.any = e.on && (Object.keys(e.show).length > 0 || this.rec.length > 0 || e.mark); this.uni.gInk.value.set(...new T.Color(INKS[ink][1]).toArray()); this.wait = 0; }
  bell() { return sqrt(-2 * log(1 - this.rnd())) * cos(2 * PI * this.rnd()); }
  /* 고글이 머리 위에서 밀리고 떠는 것. felt: 몸이 느끼는 힘(m/s²)의 [오른쪽, 위], wind: 맞바람의 세기(50m/s 의 몇 배인가, 누르는 힘으로) */
  shake(felt, wind, { yaw, pitch }, dt) {
    if (!(dt > 0)) return; const was = this.look || [yaw, pitch], turn = a => a - Math.round(a / 2 / PI) * 2 * PI, rate = [turn(yaw - was[0]) / dt, (pitch - was[1]) / dt], { at, v } = this; this.look = [yaw, pitch];
    /* 머리가 돌아가는 빠르기(오른쪽과 아래가 +) */ for (const i of [0, 1]) this.rate[i] += (rate[i] - this.rate[i]) * (1 - exp(-dt / NECK));
    const w = BEAT * 2 * PI, n = Math.ceil(dt * 1000), h = dt / n, push = [-felt[0] / G * SAG, (felt[1] / G - 1) * SAG, felt[0] / G * .0025], loud = [BUFFET, BUFFET, TWIST].map(a => a * wind * sqrt(4 * CALM * w ** 3)); for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) { v[i] += ((push[i] - at[i]) * w * w - 2 * CALM * w * v[i]) * h + loud[i] * sqrt(h) * this.bell(); at[i] += v[i] * h; }
    const r = hypot(at[0], at[1]); if (r > FAR) for (const i of [0, 1]) { at[i] *= FAR / r; v[i] *= .5; }
  }
  /* sign: 진로 표식(reticle.js) */
  draw(kit, on, { from, goal, at, look, wide, felt, wind, sign }, dt) {
    const u = min(innerWidth / 100, innerHeight * .0178); on = on && this.any; this.on = on ? this.on + (1 - this.on) * (1 - exp(-dt / .12)) : 0; const U = this.uni; U.gOn.value = this.on > .01 ? 1 : 0; if (!on) { this.look = null; return; } this.shake(felt, wind, look, dt);
    const [x, y, r] = this.at, W = innerWidth, H = innerHeight; U.gAt.value.set(.5 + x * u / W, .5 - y * u / H, HALF[0] * u / W, HALF[1] * u / H); U.gR.value = r; U.gV.value.set(this.v[0] / HALF[0] / 2, -this.v[1] / HALF[1] / 2).multiplyScalar(min(dt, 1 / 60)); U.gE.value.set(x / HALF[0], -y / HALF[1]).multiplyScalar(1.5);
    /* 수신이 나빠도 화면의 밝기는 그대로다. 등만 깜빡인다 */ this.poor = kit.err > DOUBT ? LINGER : max(0, this.poor - dt); this.beat = this.poor ? this.beat + dt * BLINK : 0; U.gLum.value = this.lum * this.on; U.gDim.value = this.on;
    if ((this.wait -= dt) <= 0) { this.wait = 1 / this.set.hz; const X = goal.x - at[0], Z = goal.z - at[2], [vx, , vz] = kit.fix.v; for (const k in this.set.show) this.said[k] = read(k, kit.fix, kit.ratio, from, hypot(X, Z)); /* 가는 쪽에서 잰 착륙 지점 쪽 */ this.way = atan2(X, -Z) - atan2(vx, -vz); }
    const c = this.x; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W0, H0); paint(c, { set: this.set, said: this.said, way: this.way, rec: this.rec, log: kit.log, sign: sign?.c ? this.onto(sign, u, wide) : null, poor: this.poor > 0 && this.beat % 1 < .6 }); this.tex.needsUpdate = true;
  }
  /* 화면의 점(px)에 놓인 진로 표식을 고글 화면의 점으로. 머리의 돌아감을 재는 것이 늦은 만큼 뒤처진다 */ onto({ c, o, rungs }, u, wide) { const s = W0 / 2 / (HALF[0] * u), X = v => W0 / 2 + (v - innerWidth / 2 - this.rate[0] * LATE * wide) * s, Y = v => H0 / 2 + (v - innerHeight / 2 - this.rate[1] * LATE * wide) * s; return { at: [X(c[0]), Y(c[1])], o, rungs: rungs.map(({ p, deg, o }) => [X(p[0]), Y(p[1]), deg, o]) }; }
  /* 둘레의 밝기를 잰다. t: 구름까지 얹은 그림, ex: 노출 */ sense(pass, t, ex) { const [a, b] = this.cells, U = this.meter.uniforms, now = performance.now(), dt = clamp((now - (this.sensed || 0)) / 1000, 0, .1); this.sensed = now; U.t.value = t; U.was.value = b.texture; U.ex.value = ex; U.k.value = this.fresh ? 1 : 1 - exp(-dt / .8); this.fresh = false; pass(this.meter, a); this.uni.gS.value = a.texture; this.cells = [b, a]; }
}
