/* 땅의 겉면 칠. 나무나 바위 덩이는 없고 색과 결뿐이다. 무엇이 덮일지는 비탈과 높이와 그날의 눈높이에서 나온다: 가파르면 바위, 누우면 풀, 그 사이 비탈은 숲 바닥, 나무가 못 자라는 데부터는 마른 풀과 자갈, 더 높으면 눈.
   사진은 결(밝고 어두운 정도)로만 쓰고 색은 그 땅의 것을 준다. 브리핑에서 도는 산(carve.js)과 같은 규칙이다 */
import * as T from 'three';
/* 칠이 된 맵과 그 바위: 밝은 데, 어두운 데, 누런 층(빛을 되비치는 정도), 나무가 자라는 끝(m) */
export const SKIN = { lauterbrunnen: { pale: [.47, .45, .41], dark: [.125, .124, .122], band: [.40, .335, .25], tree: 2150 } };
export async function photos(files) { return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k, b]) => { const t = new T.Texture(await createImageBitmap(new Blob([b], { type: 'image/jpeg' }))); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; /* 결을 1 에 맞출 평균 밝기 */ { const c = new OffscreenCanvas(64, 64), x = c.getContext('2d'); x.drawImage(t.image, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += .3 * (d[i] / 255) ** 2.2 + .59 * (d[i + 1] / 255) ** 2.2 + .11 * (d[i + 2] / 255) ** 2.2; t.mean = m / 4096; } return [k, t]; }))); }
const v3 = a => `vec3(${a.map(v => v.toFixed(3)).join()})`;
/* mat 에 칠을 더한다. g: 맵(id, half, skin 비탈 그림), P: photos 의 것. 돌려주는 것의 snow 가 눈높이(m)다 */
export function paint(s, g, P, U) {
  const K = SKIN[g.id], H = g.half.toFixed(3); Object.assign(s.uniforms, { cliffT: { value: P.cliff }, rockT: { value: P.rock }, groundT: { value: P.ground }, aerialT: { value: P.aerial }, slopeT: { value: U.slope }, frostY: U.snow });
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vUp;uniform sampler2D cliffT,rockT,groundT,aerialT,slopeT;uniform float frostY;vec3 gN,gX,gY;float gH,gLake,gSnow;
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}/* 사진의 결. 평균이 1 이다 */ float grain(sampler2D t,vec2 u,vec2 dx,vec2 dy){return lu(textureGrad(t,u,dx,dy).rgb);}float flatly(sampler2D t,float k,float o){return grain(t,vW.xz*k+o,gX.xz*k,gY.xz*k);}
/* 벼랑에는 옆에서 붙인다 */ float wall(sampler2D t,vec2 w,float k,float o){float a=0.,s=0.;if(w.x>.08){a+=grain(t,vW.zy*k+o,gX.zy*k,gY.zy*k)*w.x;s+=w.x;}if(w.y>.08){a+=grain(t,vW.xy*k+o,gX.xy*k,gY.xy*k)*w.y;s+=w.y;}return a/s;}
/* 물이 흘러내린 줄 */ float drip(float u){return ns(vec2(u/17.,vW.y/210.))*.6+ns(vec2(u/5.3+9.,vW.y/75.))*.4;}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{gX=dFdx(vW);gY=dFdy(vW);float dist=length(vW-cameraPosition),near=exp(-dist*.014),mid=exp(-dist*.0022);vec4 q=texture2D(slopeT,(vW.xz+${H})/${(g.half * 2).toFixed(3)});vec3 n=normalize(mix(normalize(vUp),normalize(q.xyz*2.-1.),smoothstep(120.,500.,dist)));gN=n;gLake=smoothstep(.6,.4,q.a);
 vec2 w=pow(abs(n.xz)+1e-4,vec2(3.));w/=w.x+w.y;float steep=length(n.xz)/max(.05,n.y),wide=ns(vW.xz/90.+7.),wild=wide*.6+ns(vW.xz/23.)*.4,big=ns(vW.xz/410.+3.),lean=steep+(wild-.5)*.5,px=length(abs(gX)+abs(gY)),a=1.,b=1.,c=1.,r=1.,g1=1.,g2=grain(aerialT,vW.xz*.0121,gX.xz*.0121,gY.xz*.0121)*${(1 / P.aerial.mean).toFixed(4)},g3=1.,gl=1.;vec3 rock=vec3(0.),cover=vec3(0.);
 /* 바위: 큰 덩이, 갈라진 틈, 손바닥만 한 결 */ if(lean>.40){a=wall(cliffT,w,.0238,0.)*${(1 / P.cliff.mean).toFixed(4)};b=wall(cliffT,w,.0067,.37)*${(1 / P.cliff.mean).toFixed(4)};if(near>.02)c=mix(1.,wall(rockT,w,.19,0.)*${(1 / P.rock.mean).toFixed(4)},near);r=a*.42*mix(.6,1.,mid)+b*.45+.13*c+.42*.4*(1.-mid);
 /* 지층은 조금 기울어 누워 있고, 같은 층은 골짜기 양쪽에서 같은 색이다 */ float yb=vW.y+dot(vW.xz,vec2(.045,-.07))+(wild-.5)*16.,l1=ns(vec2(yb/54.,3.)),l2=ns(vec2(yb/13.,9.)),l3=ns(vec2(yb/3.1,5.)),lay=l1*.55+l2*.45*mix(.6,1.,mid)+.45*.2*(1.-mid)+(l3-.5)*.16*near;
 rock=mix(${v3(K.dark)},${v3(K.pale)},clamp(smoothstep(.45,1.5,r)+(lay-.5)*.55,0.,1.));rock=mix(rock,${v3(K.band)}*(.55+.45*r),smoothstep(.55,.78,lay)*.55);
 /* 물이 흘러내린 검은 줄 */ if(steep>1.2)rock*=1.-.5*smoothstep(.52,.76,drip(vW.z)*w.x+drip(vW.x)*w.y)*smoothstep(1.2,2.6,steep);}
 /* 누운 데를 덮는 것 */ if(lean<1.45){if(mid>.03)g1=flatly(groundT,.087,0.)*${(1 / P.ground.mean).toFixed(4)};if(near>.02)g3=mix(1.,flatly(groundT,.46,.3)*${(1 / P.ground.mean).toFixed(4)},near);gl=mix(1.,g1,mid)*.5+g2*.5;
 float alp=clamp((vW.y-${K.tree.toFixed(1)}+(wild-.5)*500.)/500.,0.,1.),wood=clamp((steep-.22+(wild-.5)*.9)/.2,0.,1.)*(1.-alp);
 vec3 grass=mix(vec3(.078,.112,.036),vec3(.140,.152,.062),clamp(big*.7+(g2-.7)*.5,0.,1.));cover=mix(mix(grass,vec3(.040,.066,.022),wood*.9),mix(vec3(.170,.150,.078),vec3(.235,.222,.195),smoothstep(.35,.75,wild*.5+steep*.5)),alp);cover*=mix(1.,clamp(gl,.35,1.9),.75)*mix(1.,clamp(g3,.4,1.8),.6);
 /* 벼랑 밑과 비탈의 자갈 */ vec3 scree=mix(${v3(K.dark)},${v3(K.pale)},.55)*(.45+.55*clamp(g1*.5+g3*.5,.3,1.8));float loose=smoothstep(.52,.78,steep+(wild-.5)*.5+(g2-1.)*.12)*mix(.25,1.,alp);cover=mix(cover,scree,loose);}
 float bare=smoothstep(.74,1.06,steep+(wild-.5)*.5+(r-1.)*.35);vec3 col=mix(cover,rock,bare);
 gSnow=smoothstep(-110.,170.,vW.y-frostY+(wild-.5)*300.+(big-.5)*200.+(r-1.)*90.)*smoothstep(.50,.70,n.y+(r-1.)*.10+(gl-1.)*.03);col=mix(col,vec3(.80,.835,.88)*(.93+.07*gl),gSnow);col=mix(col,vec3(.020,.062,.080),gLake);
 /* 결의 높이(m). 무늬 한 점이 화면의 점보다 작아지는 거리부터는 요철을 만들지 않는다 */ {gH=mix(mix(g1*.05*smoothstep(.12,.02,px)+g3*.010*smoothstep(.03,.006,px),b*1.15*smoothstep(1.2,.2,px)+a*.24*smoothstep(.30,.05,px)+c*.022*smoothstep(.06,.01,px),bare),0.,max(gSnow*.9,gLake));}diffuseColor.rgb=col;}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.7,gSnow),.12,gLake);')
    .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(gN,0.)).xyz);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
    .replace('#include <normal_fragment_maps>', '{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1),lim=.5*length(sx+sy);vec3 gr=sign(d)*(clamp(dFdx(gH),-lim,lim)*r1+clamp(dFdy(gH),-lim,lim)*r2);normal=normalize(abs(d)*normal-gr*smoothstep(.04,.35,abs(dot(normal,normalize(vViewPosition)))));}');
}
