/* 눈앞을 지나는 비와 눈. 하나하나가 제자리의 바람(breeze.js)에 실려 가고, 그 자리 공기에 든 물(drops.js)만큼만 보인다. 그래서 구름에서 벗어나면 저절로 그치고, 능선에서는 옆으로 흐른다.
   진짜 빗방울은 1m³ 에 수백 개라 다 그릴 수 없다. 보이는 하나가 여럿을 대신한다 */
import { Drift, STREAK } from './drift.js'; import { canopy } from './grove.js'; import { Vector4 } from 'three';
const HASH = 'vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}';
/* 빛: 구름에 가린 볕과 하늘. 앞쪽으로 흩는 볕이 더 밝다 */ const LIT = 'uniform vec3 sun,hot,cool;varying vec3 tone;vec3 glint(vec3 a,float fwd){float m=max(0.,dot(normalize(a),sun));return cool*.8+hot*dim*(.10+fwd*pow(m,6.));}';
const DOT = 'varying float v,s;varying vec2 q;varying vec3 tone;void main(){float d=length(vec2(max(0.,abs(q.x)-s),q.y));float a=v*smoothstep(1.,.25,d);if(a<.004)discard;gl_FragColor=vec4(tone,a);}';
const spray = (o) => ({ additive: false, frag: DOT, ...o });
export class Fall {
  /* light: { sun, hot, cool } 구름(cloud.js)과 함께 쓰는 빛 */
  constructor(gl, scene, light) {
    const uni = { sun: light.sun, hot: light.hot, cool: light.cool }, vert = (size, most, fwd, far, extra = '') => `uniform float dim;${LIT}void main(){float size=${size};${STREAK}float thin=min(1.,px/w);v=${most}*thin*smoothstep(box,box*.6,r)*smoothstep(.25,.9,r)*w*2./(w*2.+l*${far})*V0.w;tone=glint(a,${fwd});${extra}}`;
    /* 비. 굵은 방울은 1초에 6m 를 떨어진다 */ this.rain = new Drift(gl, scene, spray({ n: 12288, box: 13, sink: 6.2, uni, vert: vert('.0024', '2.6', '1.4', '.16'), move: 'vec4 m=wetAt(q);alive=q.y>landAt(q.xz)?smoothstep(0.,.05,m.g*2.2-p.w):0.;' }));
    /* 눈송이. 넓적해서 떨어지며 흔들린다. 0도 가까이에서는 뭉쳐 크다 */ this.flakes = new Drift(gl, scene, spray({ n: 20480, box: 12, sink: 1.15, uni, vert: vert('mix(.003,.008,fract(float(gl_InstanceID)*.618))', '1.3', '.7', '.4'), move: 'vec4 m=wetAt(q);float w1=fract(p.w*91.7)*6.28;v+=vec3(sin(time*3.1+w1*3.),sin(time*2.3+w1)*.35,cos(time*2.7+w1*2.))*.28;alive=q.y>landAt(q.xz)?smoothstep(0.,.05,m.b*2.6-p.w):0.;' }));
    /* 땅에서 떠올라 날리는 눈. 바람이 셀수록 높이 뜬다. 날리는 양은 땅의 장부(coat.js)가 안다 */ this.blown = new Drift(gl, scene, spray({ n: 12288, box: 15, sink: 0, uni, vert: vert('.0012', '.85', '1.', '.12'), move: `float y0=landAt(q.xz),D=texture(dustT,(q.xz+landA.z)/(2.*landA.z)).r;D=D*D*.3;vec3 g=windAt(vec3(q.x,y0+1.5,q.z));float hi=.06+.05*max(0.,length(g.xz)-4.),up=-log(1.-fract(p.w*13.7)*.98)*hi;r.y=y0+up-eye.y;vec3 n=normalize(vec3(landAt(q.xz-vec2(2.,0.))-landAt(q.xz+vec2(2.,0.)),4.,landAt(q.xz-vec2(0.,2.))-landAt(q.xz+vec2(0.,2.))));v=g*(.55+.45*min(1.,up));v-=n*dot(v,n);alive=abs(r.y)<${(15).toFixed(1)}?smoothstep(0.,.08,D*26.-p.w):0.;` }));
    /* 나무에서 털린 눈. 돌풍이 가지의 눈을 떼면 덩이가 부서지며 떨어진다. 자리는 숲의 수관 안에서만 난다. p.w 는 남은 수명이다 */ this.shed = new Drift(gl, scene, spray({ n: 8192, box: 45, sink: 0, uni: { ...uni, hit: this.hit = { value: new Vector4() } }, head: HASH + 'uniform vec4 hit;', vert: vert('mix(.012,.05,pow(fract(float(gl_InstanceID)*.618),6.))', '.9', '.8', '.6'), move: `float id=gl_FragCoord.x+gl_FragCoord.y*64.;if(p.w<=0.||p.w>9.){alive=0.;vec3 k=h3(vec3(id*1.7,time*61.,id*.31));/* 몸이 건드린 데 */ if(hit.w>0.&&fract(k.y*53.)<hit.w){r=hit.xyz-eye+(k*2.-1.)*vec3(1.6,1.1,1.6);p.w=1.5+2.*k.z;}else{r=(k*2.-1.)*45.;q=eye+r;float wd=texture(woodT,(q.xz+landA.z)/(2.*landA.z)).r,y=landAt(q.xz),hc=wd>.05?${canopy.glsl.replaceAll('p.xz', 'q.xz')}:0.;r.y=y+hc*(.3+.6*k.y)-eye.y;q=eye+r;float ld=loadAt(q.xz);p.w=0.;if(ld>.25&&fract(k.x*77.)<wd&&abs(r.y)<45.){vec3 g=windAt(q);/* 돌풍이 미는 힘과, 눈이 붙은 힘(coat.js 의 shake 와 같은 셈) */ float pull=.348*dot(g,g),bond=37.5*.6/(1.+ld/12.);if(pull>bond*(.35+.9*k.z))p.w=2.5+3.*k.z;}}v=vec3(0.);}else{float big=pow(fract(float(int(id)&8191)*.618),6.);p.w-=dt;alive=min(1.,p.w);v=windAt(q)*mix(1.,.4,big)-vec3(0.,mix(.9,6.,big),0.);if(q.y<landAt(q.xz))p.w=0.;}` }));
    this.all = [this.rain, this.flakes, this.blown, this.shed]; this.o = [0, 0, 0, 0];
  }
  /* 몸이 눈을 건드렸다. 자리와 흩어지는 양(0~1) */ puff(x, y, z, k) { this.hit.value.set(x, y, z, Math.min(1, k)); }
  /* 처음 쓸 때 화면이 멈추지 않게 미리 한 번 그린다 */ warm(cam, res) { for (const d of this.all) d.update(cam, [0, 0, 0], true, 0, res, 1); } rest() { for (const d of this.all) d.m.visible = false; }
  /* air: 읽을 공기, coat: 쌓인 것 { snowy 나무에 눈이 있는가, any 날리는 눈이 있는가 }. much: 그릴 몫 */
  update(cam, v, on, dt, res, much, air, coat, span) {
    const w = on && air ? air.water(cam.x, cam.y, cam.z, this.o) : null, near = w && air.water(cam.x + v[0] * 2, cam.y + v[1] * 2, cam.z + v[2] * 2); for (const d of this.all) d.open = span;
    /* 둘레에 없으면 통째로 쉰다 */ this.rain.update(cam, v, w && max(w[1], near[1]) > .004, dt, res, much); this.flakes.update(cam, v, w && max(w[2], near[2]) > .004, dt, res, much); this.blown.update(cam, v, w && coat?.any && air.g.height(cam.x, cam.z) > cam.y - 15, dt, res, much); this.shed.update(cam, v, w && (this.hit.value.w > 0 || coat?.snowy && air.g.height(cam.x, cam.z) > cam.y - 75 || this.last > 0), dt, res, much); this.last = this.hit.value.w > 0 ? 5 : max(0, (this.last || 0) - dt); if (dt > 0) this.hit.value.w = 0;
  }
}
const { max } = Math;
