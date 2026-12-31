/* 조작법. press: 누를 것(글자는 키, @ 는 마우스이고 L R W 는 누르거나 굴릴 데), how: 그것을 어떻게, all: 어디서나 하는 일, each: 걷는 중, 윙슈트, 낙하산에서 하는 일 */
import { inline } from './coach.js';
export const WHERE = ['공통', '걷는 중', '윙슈트', '낙하산']; const NONE = '기능 없음';
export const KEYS = [
  { press: ['@'], how: '이동', each: ['방향 전환', '방향 전환, 고개 숙이고 들기', '시점 이동'] },
  { press: ['W', 'A', 'S', 'D'], each: ['기본 이동', NONE, NONE] },
  { press: ['Space'], each: ['점프', '팔다리 최대한 펴기', NONE] },
  { press: ['Shift'], each: ['달리기', '팔다리 최대한 모으기', NONE] },
  { press: ['F'], each: ['낙하산 끊기, 새로 개기', '낙하산 펴기', '낙하산 끊기'] },
  { press: ['@L', '@R'], how: '누른 채 위아래로', each: ['팔 올리고 내리기', '팔 올리고 내리기', '조종줄(노랑) 당기기'] },
  { press: ['W', '@L', '@R'], how: '누른 채 위아래로', each: [NONE, NONE, '앞 어깨끈(빨강) 당기기'] },
  { press: ['@L', '@R'], how: '누른 채 휠 굴리기', each: ['팔꿈치 굽히고 펴기', '팔꿈치 굽히고 펴기', NONE] },
  { press: ['Q', 'E'], how: '누른 채 마우스 위아래로', each: [NONE, '다리 벌리고 모으기', '다리 벌리고 모으기'] },
  { press: ['Q', 'E'], how: '누른 채 휠 굴리기', each: ['앉고 일어서기(Q, E 함께)', '무릎 굽히고 펴기', '무릎 굽히고 펴기'] },
  { press: ['@W'], how: '굴리기', all: '허리 굽히고 젖히기' },
  { press: ['@W'], how: '누른 채 좌우로', all: '허리 비틀기' },
  { press: ['@W'], how: '클릭', all: '원래 자세로' },
  { press: ['@L', '@R', 'Q', 'E'], how: '짧게 누르기', all: '그 팔다리만 원래대로' },
  { press: ['X'], how: '누른 채 마우스 이동', all: '고개만 돌리기' },
  { press: ['Z', '@'], how: '밀기', all: '내 몸의 지퍼와 끈 살펴보기' },
  { press: ['Z', '@L'], how: '누른 채 아래로', all: '지퍼와 끈 채우기' },
  { press: ['C'], how: '누르고 있기', all: '거리 재기' },
  { press: ['G'], all: '돌 떨어뜨리기' },
  { press: ['T'], each: ['태블릿 보기', NONE, NONE] },
  { press: ['V'], all: '1인칭, 3인칭 전환' },
  { press: ['R'], all: '다시 시작' },
  { press: ['1', '8'], how: '1부터 8까지', all: '맵 안에서 출발점 옮기기' },
  { press: ['`'], how: '숫자 1의 왼쪽 키', all: '화면의 글 고치기' },
  { press: ['Esc'], all: '멈추기, 다시 누르면 계속' }
];
/* 표를 그린다 */
export function sheet(table) {
  const el = (tag, name, ...c) => { const e = document.createElement(tag); if (name) e.className = name; e.append(...c); return e; };
  table.replaceChildren(el('thead', '', el('tr', '', el('th', '', '조작'), ...WHERE.map(w => el('th', '', w)))), el('tbody', '', ...KEYS.map(({ press, how, all, each }) => el('tr', '', el('th', '', ...press.map(inline), ...how ? [el('span', '', how)] : []), ...[all, ...each || ['', '', '']].map(t => el('td', t === NONE ? 'none' : '', t || ''))))));
}
