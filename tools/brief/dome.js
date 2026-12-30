/* 하늘의 빛. 게임의 atmos.js 와 같은 산란을 그래픽 카드에서 푼다. 해를 끌어 옮기는 동안에도 한 장면 안에 끝난다 */
import * as T from 'three';
const F = `precision highp float;varying vec2 u;uniform vec3 sun;uniform float veil;const float PI=3.14159265,Re=6360e3,Ra=6420e3,g=.78,bM=9e-6;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),oz=vec3(.65e-6,1.88e-6,.085e-6);
/* 공기가 끝나는 데까지. 큰 수끼리 빼면 자리가 모자라 곱으로 바꾸어 뺀다 */ float reach(vec3 p,vec3 d){float b=dot(p,d),r=length(p),c=(r-Ra)*(r+Ra);return -b+sqrt(max(0.,b*b-c));}
void main(){float el=max(.004,(u.y-.5)*PI),a=(u.x-.5)*2.*PI;vec3 o=vec3(0.,Re+600.,0.),d=vec3(cos(a)*cos(el),sin(el),sin(a)*cos(el)),R=vec3(0.),M=vec3(0.);float L=reach(o,d),mu=dot(d,sun),pr=3./(16.*PI)*(1.+mu*mu),pm=3./(8.*PI)*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)),nr=0.,nm=0.,was=0.;
 for(int k=0;k<20;k++){float e=float(k+1)/20.,t1=L*e*e,t=(was+t1)*.5,ds=t1-was;was=t1;vec3 p=o+d*t;float h=length(p)-Re,hr=exp(-h/8000.)*ds,hm=exp(-h/1200.)*ds;nr+=hr;nm+=hm;float l=reach(p,sun)/8.,lr=0.,lm=0.;for(int q=0;q<8;q++){float s=max(0.,length(p+sun*l*(float(q)+.5))-Re);lr+=exp(-s/8000.)*l;lm+=exp(-s/1200.)*l;}vec3 see=exp(-(bR*(nr+lr)+bM*1.1*(nm+lm)+oz*(nr+lr)));R+=see*hr;M+=see*hm;}
 vec3 c=min(vec3(9.),20.*(R*bR*pr*1.25+M*bM*pm));/* 두꺼운 구름을 지난 빛은 여러 번 튀며 고루 섞여 빛깔을 잃는다 */ gl_FragColor=vec4(mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),veil),1.);}`;
export class Dome {
  constructor(gl, sun) {
    this.gl = gl; this.to = new T.WebGLRenderTarget(512, 256, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.to.texture.mapping = T.EquirectangularReflectionMapping; this.pm = new T.PMREMGenerator(gl); this.env = null; this.eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene(); this.was = new T.Vector3();
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: F, uniforms: { sun: { value: this.sun = sun }, veil: this.veil = { value: 0 } }, depthTest: false, depthWrite: false, toneMapped: false })); q.frustumCulled = false; this.scene.add(q);
  }
  get texture() { return this.to.texture; }
  /* 하늘은 해의 자리와 구름이 덮은 정도(veil)에만 달려 있다. 그대로면 할 일이 없다 */
  draw(veil) { if (this.env && this.was.equals(this.sun) && this.veil.value === veil) return false; this.was.copy(this.sun); this.veil.value = veil; this.gl.setRenderTarget(this.to); this.gl.render(this.scene, this.eye); this.gl.setRenderTarget(null); this.env = this.pm.fromEquirectangular(this.to.texture, this.env); return true; }
}
