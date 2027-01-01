/* 몸에 다는 계기에서 고를 수 있는 것과, 고른 대로 울리는 셈. 값은 gauge.js 가 재고, 보여 주는 것은 dash.js 와 gadgets.js, 고르는 화면은 locker.js 다.
   높이는 모두 착륙 지점(landing.js)에서 잰다 */
import { TONES } from './prep.js';
const { hypot, round, max, min } = Math;
/* 고글에 비출 수 있는 값: [이름, 단위, 무엇인가] */ export const VALUES = { fwd: ['전진 속력', 'km/h', '수평 속력'], down: ['하강 속력', 'km/h', '수직 속력'], all: ['전체 속력', 'km/h', '진행 방향의 실제 속력'], ratio: ['활공비', '', '하강 1m당 전진 거리(m)'], alt: ['고도 감소', 'm', '출발 지점부터 내려온 높이'], goal: ['착륙 가이드', 'm', '착륙 지점 방향 및 남은 거리'] };
/* 기록계의 선: [열쇠, 이름, 무엇인가, 맨 아래, 맨 위, 읽는 법]. 눈금의 끝은 늘 같아서 선의 높이가 곧 값이다 */
export const LINES = [['g', '힘', '몸이 받는 힘(몸무게의 배수, G)', 0, 5, v => v.toFixed(1) + 'G'], ['speed', '전체 속력', '진행 방향의 실제 속력(km/h)', 0, 300, v => String(round(v))], ['angle', '비행 각도', '진행 방향의 기울기', -90, 30, v => round(v) + '°']];
/* 안내음을 고르는 자의 [단위, 왼쪽 끝, 오른쪽 끝, 한 칸]. TONES 와 차례가 같다 */ const SCALE = [null, ['', 0, 5, .1], ['km/h', 0, 350, 5], ['km/h', 0, 300, 5], ['km/h', 0, 400, 5]];
export const HEAR = TONES.map((t, i) => i ? { name: t.name, lo: t.from, hi: t.to, unit: SCALE[i][0], a: SCALE[i][1], z: SCALE[i][2], step: SCALE[i][3] } : null);
/* 경보 셋의 소리: [번갈아 나는 음(Hz), 사이(초), 몇 번] */ export const BELLS = [[[1300], .26, 6], [[1700], .13, 10], [[1900, 2500], .105, 14]]; export const TOP = 1000, APART = 50;
/* 고글이 비추는 빛의 색. 흰색은 게임이 보여 주는 글자와 섞이므로 없다 */ export const INKS = [['초록', '#3dff93'], ['노랑', '#ffe81f'], ['주황', '#ff9d2e'], ['빨강', '#ff5f4d'], ['하늘', '#52dcff']];
/* 가장 어두운 밝기 */ export const DIM = .2;
/* 값을 놓을 수 있는 자리. 고글의 화면에서 어디가 되는지는 dash.js 의 place 가 정한다 */ export const AREA = [[.3, .7], [.2, .74]];
/* 처음 값. show 의 두 수는 화면에서의 자리(왼쪽과 위에서 잰 몫)다 */
export const FIRST = { eye: { on: 1, show: { fwd: [.3, .4], down: [.3, .54], ratio: [.7, .4] }, ink: 0, lum: 1, size: 1, name: 1, mark: 1, hz: 4 }, tone: { of: 1, range: {}, quiet: 36, talk: 0 }, wrist: { on: 1, show: 'alt', unit: 'm' }, alarm: { on: 1, at: [600, 400, 250], use: [1, 1, 1] }, rec: { on: 1, show: { g: 1, speed: 1, angle: 1 } } };
/* 커리어와 강습에서는 진로 표식만 있다. 배우는 동안 다른 소리와 숫자가 끼어들지 않는다 */ export const BARE = { eye: { ...FIRST.eye, show: {} }, tone: { ...FIRST.tone, of: 0 }, wrist: { ...FIRST.wrist, on: 0 }, alarm: { ...FIRST.alarm, on: 0 }, rec: { on: 0, show: {} } };
/* 표시 영역이 생기기 전의 처음 자리. 옮기지 않고 두었으면 새 자리로 간다 */ const OLD = { fwd: '0.62,0.6', down: '0.76,0.6', ratio: '0.76,0.74' };
/* 저장된 것을 읽는다. 뜻이 없는 값은 처음 값으로 */
export function rig(o) {
  const k = structuredClone(FIRST), flag = (to, from, ...keys) => { for (const n of keys) if (from?.[n] === 0 || from?.[n] === 1) to[n] = from[n]; }, one = (to, from, n, all) => { if (all.includes(from?.[n])) to[n] = from[n]; }, num = (to, from, n, a, z) => { const v = from?.[n]; if (Number.isFinite(v)) to[n] = min(z, max(a, v)); }, { eye, tone, wrist, alarm, rec } = o ?? {};
  flag(k.eye, eye, 'on', 'name', 'mark'); one(k.eye, eye, 'hz', [2, 4, 10]); one(k.eye, eye, 'ink', INKS.map((_, i) => i)); num(k.eye, eye, 'size', .6, 1.8); num(k.eye, eye, 'lum', DIM, 1); if (eye?.show && typeof eye.show === 'object') { const old = Object.entries(eye.show).every(([n, p]) => OLD[n] === String(p)); k.eye.show = {}; for (const n in VALUES) { const p = eye.show[n]; if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) k.eye.show[n] = old ? [...FIRST.eye.show[n]] : p.map((v, i) => min(AREA[i][1], max(AREA[i][0], v))); } }
  one(k.tone, tone, 'of', HEAR.map((_, i) => i)); one(k.tone, tone, 'talk', [0, 5, 10]); num(k.tone, tone, 'quiet', 0, 120); HEAR.forEach((h, i) => { const r = tone?.range?.[i]; if (h && Array.isArray(r) && r.every(Number.isFinite) && r[0] >= h.a && r[1] <= h.z && r[1] - r[0] >= h.step * 3.9) k.tone.range[i] = [r[0], r[1]]; });
  flag(k.wrist, wrist, 'on'); one(k.wrist, wrist, 'show', ['alt', 'down']); one(k.wrist, wrist, 'unit', ['m', 'ft']); flag(k.alarm, alarm, 'on'); if (Array.isArray(alarm?.use) && alarm.use.length === 3) k.alarm.use = alarm.use.map(v => v ? 1 : 0); const A = alarm?.at; if (Array.isArray(A) && A.length === 3 && A.every(Number.isFinite) && A[0] <= TOP && A[0] - A[1] >= APART && A[1] - A[2] >= APART && A[2] >= APART) k.alarm.at = [...A]; flag(k.rec, rec, 'on'); flag(k.rec.show, rec?.show, 'g', 'speed', 'angle'); return k;
}
/* 고글에 적을 글. fix: 수신기가 잰 것, ratio: 활공비, from: 뛴 높이, away: 착륙 지점까지 남은 거리 */
export function read(k, { v, alt }, ratio, from, away) { switch (k) { case 'fwd': return String(round(hypot(v[0], v[2]) * 3.6)); case 'down': return String(round(-v[1] * 3.6)); case 'all': return String(round(hypot(...v) * 3.6)); case 'ratio': return ratio === null ? '–' : min(ratio, 9.9).toFixed(1); case 'alt': return num(max(0, round(from - alt))); case 'goal': return num(round(away)); } }
export const num = x => x.toLocaleString('en-US');
/* 손등의 액정: [이름, 값, 단위]. 높이는 10 단위로 적는다 */
export function dial({ show, unit }, { v, alt }, ground) { const ft = unit === 'ft'; if (show === 'down') return ['하강 속력', String(max(0, round(-v[1] * (ft ? 2.23694 : 3.6)))), ft ? 'mph' : 'km/h']; return ['고도', num(max(0, round((alt - ground) * (ft ? 3.28084 : 1) / 10) * 10)), ft ? 'ft' : 'm']; }
/* 고도 경보. 정한 높이를 위에서 아래로 지날 때 한 번 울린다. 처음부터 그 아래였으면 울리지 않는다. 낙하산이 펴지면 할 일을 다 했으므로 그친다 */
export class Alarm {
  constructor() { this.reset(); } reset() { this.armed = [false, false, false]; this.bell = null; this.n = 0; this.wait = 0; }
  /* i 번째 소리를 울린다 */ ring(i) { this.bell = BELLS[i]; this.n = this.wait = 0; } get busy() { return !!this.bell; }
  /* h: 착륙 지점에서 잰 높이. falling: 맨몸이나 옷으로 떨어지는 중인가. 울릴 때가 되면 음높이(Hz)를, 아니면 0을 준다 */
  step(dt, { on, at, use }, h, falling) {
    if (!on || !falling) { this.bell = null; if (on) at.forEach((m, i) => { this.armed[i] = h > m; }); return 0; } at.forEach((m, i) => { if (h > m) { this.armed[i] = true; return; } if (this.armed[i] && use[i]) this.ring(i); this.armed[i] = false; }); return this.play(dt);
  }
  play(dt) { if (!this.bell || (this.wait -= dt) > 0) return 0; const [hz, gap, many] = this.bell, f = hz[this.n % hz.length]; this.wait += gap; if (++this.n >= many) this.bell = null; return f; }
}
/* 숫자를 말로 읽을 때가 되었는가. 되면 읽을 글을 준다 */
export class Voice { constructor() { this.reset(); } reset() { this.t = 0; } step(dt, { of, talk, quiet }, v) { if (!of || !talk || -v[1] * 3.6 < quiet) { this.t = 0; return ''; } if ((this.t += dt) < talk) return ''; this.t = 0; return spoken(of, TONES[of].of(v)); } }
export const spoken = (of, x) => of === 1 ? min(x, 9.9).toFixed(1) : String(round(x));
