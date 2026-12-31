/* 설정. 항목은 모두 여기에만 적고, 화면과 저장은 이 표를 그대로 따른다.
   min max step 이 있으면 끄는 막대이고, all 이 있으면 하나를 고른다. first 는 처음 값 */
const part = (key, name, first, max = 1, min = 0) => ({ key, name, first, min, max, step: .05, say: v => Math.round(v * 100) + '%' }), pick = (key, name, first, ...all) => ({ key, name, first, all }), tone = (key, name) => ({ key, name, first: 0, min: -12, max: 12, step: 1, say: v => (v > 0 ? '+' : '') + v + 'dB' }), onoff = (key, name, first) => pick(key, name, first, ['끄기', 0], ['켜기', 1]);
/* 그래픽 프리셋. 자동은 아래 단계 가운데 하나를 재서 고르고, 직접은 세 값을 손으로 정한 것이다 */
export const AUTO = 0, OWN = 9, LEVELS = { 1: { name: '최저', scale: .5, shadow: 0, edge: 0 }, 2: { name: '낮음', scale: .7, shadow: 1024, edge: 0 }, 3: { name: '보통', scale: .85, shadow: 1024, edge: 2 }, 4: { name: '높음', scale: 1, shadow: 2048, edge: 4 } };
/* 한 장을 그리는 데 쓸 시간(ms). 초당 60장이 16.7ms 이고, 나머지는 물리와 무거운 순간의 몫이다 */ export const BUDGET = 10;
const STEPS = Object.keys(LEVELS).map(Number); export const HEAVY = ['scale', 'shadow', 'edge'];
/* cost(단계) 가 예산 안에 드는 가장 좋은 단계 */ export const fit = cost => STEPS.toReversed().find(n => cost(n) <= BUDGET) ?? STEPS[0];
/* 단계의 값을 끼운다 */ export const wear = (o, n) => { const L = LEVELS[n]; if (L) for (const k of HEAVY) o[k] = L[k]; return o; };
/* 나는 동안 지켜본다. 4초를 모아 가운데 값이 초당 50장에 못 미치면 -1(낮춘다). 낮춰도 열에 하나만큼도 빨라지지 않으면 그림 탓이 아니므로 1(되돌린다)을 내고 그만둔다 */
export class Watch {
  constructor() { this.d = []; this.sum = 0; this.was = 0; this.off = false; }
  /* room: 더 낮출 단계가 있는가 */ step(dt, room = true) { if (this.off) return 0; this.d.push(dt); this.sum += dt; if (this.sum < 4) return 0; const mid = this.d.sort((a, b) => a - b)[this.d.length >> 1], was = this.was; this.d = []; this.sum = this.was = 0; if (was && mid > was * .9) { this.off = true; return 1; } if (mid <= 1 / 50 || !room) return 0; this.was = mid; return -1; }
}
export const SETTINGS = [
  { name: '소리', all: [part('volume', '전체 볼륨', .8), part('wind', '바람 소리', 1), part('effect', '효과음', 1), tone('bass', '저음'), tone('treble', '고음')] },
  { name: '그래픽', all: [
    pick('quality', '프리셋', AUTO, ['자동', AUTO], ...STEPS.map(n => [LEVELS[n].name, n]), ['직접', OWN]),
    part('blur', '모션블러', 1, 2),
    part('bloom', '빛 번짐', 1, 2),
    { key: 'fov', name: '시야각', first: 68, min: 55, max: 95, step: 1, say: v => v + '°' },
    part('scale', '해상도', 1, 1, .5),
    pick('shadow', '그림자', 2048, ['끄기', 0], ['보통', 1024], ['높음', 2048]),
    pick('edge', '계단 현상 제거', 4, ['끄기', 0], ['2배', 2], ['4배', 4])] },
  { name: '게임 표시', note: '실제 장비에는 없는, 게임이 보여 주는 정보다. 고글에 뜨는 것은 장비에서 정한다.', all: [
    pick('aim', '조준점', 2, ['끄기', 0], ['움직일 때', 2], ['켜기', 1]),
    onoff('num', '큰 숫자', 1),
    onoff('score', '스릴 점수', 1),
    onoff('joint', '관절 게이지', 0),
    onoff('force', '힘의 선', 0),
    onoff('ahead', '도착 예측', 0),
    onoff('line', '길 표시', 1)] },
  { name: '기타', all: [
    onoff('tunnel', '시야 좁아짐', 1),
    onoff('tape', '늘 녹화', 0),
    onoff('stat', '프레임 표시', 0)] },
  { name: '조작', all: [part('mouse', '마우스 감도', 1, 2.5, .3)] }
];
export const KNOBS = SETTINGS.flatMap(g => g.all);
/* 저장해 둔 것에서 쓸 수 있는 값만 고른다 */
export const settle = s => { const o = Object.fromEntries(KNOBS.map(({ key, first, min, max, all }) => { const v = s?.[key]; return [key, typeof v !== 'number' || !Number.isFinite(v) ? first : all ? all.some(a => a[1] === v) ? v : first : Math.min(max, Math.max(min, v))]; })); return wear(o, o.quality); };
export const tell = (k, v) => k.say(v);
/* 화면을 짜고, 지금 값을 채우는 함수를 돌려준다. get() 은 지금 값, put(열쇠, 값) 은 바꾸기, done(열쇠) 는 손을 뗐을 때, more(열쇠, 값) 은 고를 말 뒤에 덧붙일 말 */
export function board(root, get, put, done, more = () => '') {
  const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; }, fresh = [], tabs = el('nav', { className: 'pick' });
  /* 한 번에 한 갈래만 편다 */ const pages = SETTINGS.map(g => el('section', {}, ...(g.note ? [el('p', { textContent: g.note })] : []), ...g.all.map(k => {
    if (k.all) { const bs = k.all.map(([t, v]) => el('button', { textContent: t, onclick: () => { put(k.key, v); show(); done(k.key); } })), show = () => bs.forEach((b, i) => { const [t, v] = k.all[i], say = t + more(k.key, v); if (b.said !== say) b.textContent = b.said = say; b.setAttribute('aria-pressed', v === get()[k.key]); }), row = el('div', { className: 'knob' }, el('span', { textContent: k.name }), el('div', { className: 'opt pick' }, ...bs)); row.setAttribute('role', 'group'); row.setAttribute('aria-label', k.name); fresh.push(show); return row; }
    const bar = el('input', { type: 'range', min: k.min, max: k.max, step: k.step }), out = el('output'), show = () => { const v = get()[k.key]; bar.value = v; bar.style.setProperty('--p', (v - k.min) / (k.max - k.min)); bar.setAttribute('aria-valuetext', out.textContent = tell(k, v)); };
    bar.oninput = () => { put(k.key, +bar.value); show(); }; bar.onchange = () => done(k.key); fresh.push(show); return el('label', { className: 'knob' }, el('span', { textContent: k.name }), bar, out); })));
  const open = n => { pages.forEach((p, i) => p.classList.toggle('off', i !== n)); [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); }; tabs.append(...SETTINGS.map((g, i) => el('button', { textContent: g.name, onclick: () => open(i) }))); root.replaceChildren(tabs, ...pages); open(0);
  return () => fresh.forEach(f => f());
}
