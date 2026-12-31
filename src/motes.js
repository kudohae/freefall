/* 공기에 떠다니는 꽃가루와 먼지. 낮은 해에 반짝인다. 저마다 제자리의 바람에 실려 가므로, 이것을 보면 바람이 보인다 */
import { Drift, STREAK } from './drift.js';
export class Motes extends Drift {
  constructor(gl, scene, sun) { super(gl, scene, { n: 2432, box: 10, sink: .02, uni: { sun: { value: sun.clone() } },
    /* 멀수록 흐리고, 해 쪽을 볼수록 밝다. 길게 찍히면 그만큼 옅다 */ vert: `uniform vec3 sun;void main(){const float size=.0036;${STREAK}v=on*smoothstep(box,box*.55,r)*smoothstep(.5,1.6,r)*min(1.,px/w*px/w*3.)*w*2./(w*2.+l*.35)*(.35+2.4*pow(max(0.,dot(normalize(a),sun)),4.));}`,
    frag: 'varying float v,s;varying vec2 q;void main(){float d=length(vec2(max(0.,abs(q.x)-s),q.y));gl_FragColor=vec4(vec3(1.,.86,.66)*v*2.*smoothstep(1.,.2,d),1.);}' }); }
}
