/* 땅에 비치는 붉은 빛점. 땅을 칠하는 셰이더가 그 자리의 색을 바꾸므로 울퉁불퉁한 바위에도 그대로 감긴다. 어디에 얼마나 비출지는 reticle.js 가 정한다 */
import * as T from 'three';
/* [동, 위, 남, 반지름(m)], 세기(0~1) */ export const lase = { at: { value: new T.Vector4(0, 0, 0, 1) }, on: { value: 0 } };
/* 땅의 재질에 더한다 */ export function lit(s) {
  s.uniforms.lAt = lase.at; s.uniforms.lOn = lase.on; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <project_vertex>', '#include <project_vertex>\nvL=(modelMatrix*vec4(transformed,1.)).xyz;');
  /* 가운데는 땅의 색을 덮을 만큼 밝고, 둘레는 번진다 */ s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;uniform vec4 lAt;uniform float lOn;').replace('#include <opaque_fragment>', 'if(lOn>0.){float q=distance(vL,lAt.xyz)/lAt.w,c=1.-smoothstep(.72,1.,q),h=exp(-q*q*.55);outgoingLight=mix(outgoingLight,vec3(5.2,.10,.05),c*.86*lOn)+vec3(1.5,.03,.015)*h*lOn;}\n#include <opaque_fragment>');
}
