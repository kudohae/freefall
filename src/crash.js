/* 무엇에 얼마나 빠르게 부딪혔는가. 몸이 느낀 충격을 준 것마다 나누어 적어 두었으므로(flight.js 의 BLOWS) 가장 크게 준 것이 까닭이다. 부딪힌 자리에서 가장 가까운 것의 이름은 땅에게 묻는다(what) */
import { BLOWS } from './flight.js'; import { G } from './body.js';
/* 설 수 없을 만큼 가파른 면(45도)부터 벽이다 */ const STEEP = Math.SQRT1_2;
/* f: 막 다친 몸, g: 땅, limit: 다치는 충격(m/s²) → { by, what, steep, speed m/s, limit } */
export function blame(f, g, limit) { let k = 0; for (let i = 1; i < BLOWS.length; i++) if (f.size[i] > f.size[k]) k = i; const by = BLOWS[k], [at, n] = by === 'hit' && f.hit ? [f.hit.at, f.hit.n] : by === 'legs' ? [f.legs.p, f.legs.n] : []; return { by, what: at ? g.what?.(at) ?? 'land' : '', steep: !!n && n[1] < STEEP, /* 그 힘이 커지기 바로 앞의 빠르기 */ speed: f.from[k], limit }; }
const THING = { tree: '나무에', rock: '바위에', house: '건물에', bridge: '다리에', pole: '기둥에', wire: '케이블에' };
export function told({ by, what, steep, speed, limit }) {
  const fast = `시속 ${Math.round(speed * 3.6)}km`, hard = `${Math.round(limit / G)}G가 넘는`; if (by === 'chute') return `${fast}에서 낙하산이 펴지며 ${hard} 충격을 받았다`; if (by === 'air') return `${fast}에서 ${hard} 바람의 힘을 받았다`;
  return `${fast}로 ` + (by === 'water' ? '수면에 충돌했다' : by === 'pour' ? '폭포에 충돌했다' : by === 'leaf' ? '나뭇가지에 충돌했다' : THING[what] ? `${THING[what]} 충돌했다` : steep ? '벽에 충돌했다' : '땅에 추락했다');
}
