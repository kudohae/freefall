/* 브리핑에서 고르는 것. 화면은 모른다(brief.js 가 그린다). 바란 것은 그대로 두고, 그날 그곳에서 되는 만큼만 쓴다. 그래서 날짜를 바꿨다 되돌리면 고른 것도 돌아온다.
   밤은 비행에 그려지기 전까지 고를 수 없다. 구름, 안개, 비, 눈은 고르는 것이 아니다. 기온과 수증기와 전선을 고르면 그 결과로 생긴다 */
import { SITES, SPAN, dateOf, daylight, usual, lapse, most, sky, DAMP } from './almanac.js'; import { falls, lip } from './survey.js'; import { fresh } from './coat.js';
const { min, max, sin, cos, abs, floor, ceil, round } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 시각을 초까지 적는다. 흐르는 것이 보인다 */ export const ticking = h => { const t = floor(h * 3600 + 1e-3) % 86400, two = v => String(v).padStart(2, '0'); return `${two(floor(t / 3600))}:${two(floor(t / 60) % 60)}:${two(t % 60)}`; };
export const num = v => round(v).toLocaleString('ko').replace('-', '−'), dec = (v, n = 1) => v.toFixed(n).replace(/^-(0\.?0*)$/, '$1').replace('-', '−'), clock = h => { const m = round(h * 60) % 1440; return `${String(floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/* 지금부터 h 시간 앞 */ export const ago = h => h < 24 ? `${h}시간 전` : h === 24 ? '하루 전' : h % 24 ? `${h / 24 | 0}일 ${h % 24}시간 전` : `${h / 24}일 전`;
/* 한 시간에 오는 양. 비는 물의 깊이(mm), 눈은 갓 내려 쌓인 깊이(cm) */ export const pour = v => !v.rate ? '' : v.kind === '눈' ? `${dec(v.rate / fresh(v.T) * 100, 2)}cm` : `${dec(v.rate, 2)}mm`;
/* 전에 전선을 고르면 적어 두던 습도 */ const OLDEN = .97;
const WAY = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'], TOP = 3000;
/* 휠 한 칸. 눈금(step)에 딱 떨어지는 다음 값으로 간다. loop 면 끝(b)이 곧 처음(a)이다 */
export function notch(v, step, dir, a, b, loop) { const k = dir > 0 ? floor(v / step + 1e-6) + 1 : ceil(v / step - 1e-6) - 1, n = +(k * step).toFixed(9); return loop ? a + ((n - a) % (b - a) + (b - a)) % (b - a) : clamp(n, a, b); }
/* 떠나는 높이와, 거기서 절벽 끝 100m 앞의 땅까지의 낙차. up: 땅에서 얼마나 위에서 떠나는가 */
export function start(land, s, up) { const a = lip(land, s.x, s.z, s.yaw) ?? 0, [d] = falls(land, s.x - sin(s.yaw) * a, s.z - cos(s.yaw) * a, s.yaw, [100]); return { y: land.height(s.x, s.z) + up, drop: d + up }; }
/* 바란 것. n: 올해 며칠째, part: 하루 가운데 어디쯤(시각을 직접 고르면 null), h: 시각, dT: 평년보다 더운 정도, wet: 그 기온에서 공기가 담을 수 있는 수증기 가운데 몇 할, speed dir: 3000m 의 바람, fall: 기온감률(도/km), lift: 전선이 공기를 밀어 올리는 빠르기(cm/s). 눈비의 양이 여기서 나온다, hours: 눈비가 온 시간, high: 땅에서 떠나는 높이 */
const WISH = { id: 'lauterbrunnen', spot: 4, n: 200, part: 1, h: 8.5, dT: 0, wet: .4, speed: 8, dir: 285, fall: 6.5, lift: 0, hours: 6, high: 0 }; export const FIT = { spot: [0, 7], n: [1, 365], h: [0, 24], dT: [-SPAN, SPAN], wet: [.005, 1], speed: [0, 30], dir: [0, 359], fall: [4, 9.8], lift: [0, 30], hours: [1, 72], high: [0, TOP] };
/* 시각은 여기 하나뿐이다. 고른 시각(h)에서, 그 날씨로 풀어 둔 바람이 분 시간만큼 지난 것이 지금(now)이다. 날씨, 수동 지정, 태블릿, 기록이 모두 now 를 읽는다 */
export class Plan {
  constructor(old) { this.w = { ...WISH }; this.turn = 0; this.air = null; if (old && SITES[old.id]) { this.w.id = old.id; for (const k in FIT) if (Number.isFinite(old[k])) this.w[k] = clamp(old[k], ...FIT[k]); this.w.spot = round(this.w.spot); if ('part' in old) this.w.part = [0, 1, 2, 3].includes(old.part) ? old.part : null; /* 전에는 전선을 고르면 습도까지 바꿔 적었다 */ if (this.w.lift && this.w.wet === OLDEN) this.w.wet = WISH.wet; } this.settle(); }
  /* 바란 것에서 그날 되는 것을 구한다 */
  settle() { const { w } = this, s = this.site = SITES[w.id]; this.usual = usual(s, w.n); this.T = this.usual + w.dT; this.full = most(s, this.T); const D = this.D = daylight(s, w.n); this.h = clamp(w.part === null ? w.h : this.hours[w.part][1], D.up, D.down); const c = { T: this.T, speed: w.speed, dir: w.dir, fall: w.fall }; /* 해가 진 뒤로는 가지 않는다 */ const at = min(this.now, D.down); /* 눈비가 오는 동안의 공기는 젖어 있다. 고른 습도는 그대로 두었다가 눈비를 거두면 돌아간다 */ /* 너무 약하게 밀면 구름에서 그치고 아무것도 내리지 않는다. 그러면 눈비가 없는 날이다 */ for (const lift of [w.lift, 0]) { this.lift = lift; this.wet = lift ? max(w.wet, DAMP) : w.wet; this.sky = sky(s, w.n, at, { ...c, lift: lift / 100, q: this.wet * this.full }, D); if (!lift || this.falling.rate) break; } return this; }
  /* 뛰는 자리의 높이를 안다. 거기에 내리는지가 달라질 수 있다 */ stand(y) { if (y === this.y) return this; this.y = y; return this.settle(); }
  /* 시각을 고르면 같은 시각이라도 거기서 새로 시작한다 */ set(o) { if ('h' in o) this.turn++; /* 날짜나 곳이 바뀌면 그 무렵의 기온감률로 간다. 고른 만큼의 차이는 그대로 둔다 */ const was = lapse(SITES[this.w.id], this.w.n); Object.assign(this.w, o); if (!('fall' in o) && ('n' in o || 'id' in o)) this.w.fall = clamp(this.w.fall + lapse(SITES[this.w.id], this.w.n) - was, ...FIT.fall); return this.settle(); }
  /* 이것이 같으면 같은 바람, 같은 구름, 같은 눈이다 */ get key() { const { id, n, dT, speed, dir, fall, hours } = this.w, { lift } = this; return [id, n, this.h, dT, this.wet, speed, dir, fall, lift, lift ? hours : 0, this.turn].join(); }
  /* 땅에 쌓인 것을 정하는 원인(past.js) */ get past() { const { n, dT, fall, hours, speed } = this.w, { lift } = this; return { n, speed, h: this.h, dT, fall, wet: this.wet, lift: lift / 100, hours: lift ? hours : 0, el: this.sky.sun.el }; }
  /* 이 날씨로 푼 바람 */ ride(air) { this.air = air; air.same = this.key; }
  /* 고른 시각에서 지난 시간(초) */ get gone() { const { air } = this; return air && air.same === this.key ? air.t : 0; }
  get now() { return round(this.h * 60) / 60 + this.gone / 3600; }
  get hours() { const { up, top, down } = this.D; return [['새벽', up + .25], ['아침', up + 2.6], ['한낮', top], ['저녁', down - .8]]; }
  /* 뛰는 자리(y)에 오는 것. 거기가 구름 위라 아무것도 오지 않아도 골짜기에 오고 있으면 그것을 말한다. y 는 화면이 적어 둔다 */ get falling() { const { sky: S, y = 0 } = this, v = S.at(max(y, S.z0 + 50)); return v.rate ? v : S.at(S.z0 + 50); }
  get date() { const d = dateOf(this.w.n); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }
  /* 기본: [이름, [글, 골랐는가, 바꿀 것, 지금은 안 되는가]] */
  get rows() {
    const { w } = this, usual = lapse(this.site, w.n), of = (k, all) => all.map(([n, v]) => [n, w[k] === v, { [k]: v }]);
    return [['계절', of('n', [['봄', 110], ['여름', 200], ['가을', 288], ['겨울', 20]])], ['시각', this.hours.map(([n, h], i) => [n, w.part === i, { part: i, h }])], ['눈비', of('lift', [['없음', 0], ['약함', 5], ['보통', 10], ['강함', 18]])], /* 눈비가 오면 공기는 고를 것이 없다 */ ['공기', this.lift ? [['눈비로 젖음', true, {}]] : of('wet', [['건조', .2], ['보통', .4], ['습함', .7]])], ['바람', of('speed', [['잔잔', 2], ['보통', 8], ['강함', 18]])], ['시작 높이', of('high', [['땅에서', 0], ['300m', 300], ['1,000m', 1000], ['3,000m', 3000]])],
      ['풍향', of('dir', [['북풍', 0], ['동풍', 90], ['남풍', 180], ['서풍', 270]])], ['기온', of('dT', [['추움', -6], ['평년', 0], ['더움', 6]])], /* 위로 갈수록 얼마나 빨리 추워지는가 */ ['기온감률', [['작음', FIT.fall[0] + .5], ['평년', usual], ['큼', FIT.fall[1] - .8]].map(([n, v]) => [n, abs(w.fall - v) < .05, { fall: v }])]];
  }
  /* 세부: line 줄의 처음과 끝, can 고를 수 있는 처음과 끝, v 값, set 그 값으로 바꿀 것, say 글, step 휠 한 칸, big Shift 를 누른 한 칸, loop 끝과 처음이 이어지면 그 끝, off 지금은 고를 것이 없다 */
  get dials() {
    const { w, usual: u, full, D } = this, v = this.falling;
    return [
      { name: '날짜', line: [1, 365], can: [1, 365], v: w.n, set: v => ({ n: round(v) }), say: this.date, step: 1, big: 7, loop: 366 },
      { name: '시각', line: [0, 24], can: [D.up, D.down], v: this.now, set: v => ({ h: v, part: null }), say: clock(floor(this.now * 60 + 1e-6) / 60), step: 1 / 60, big: 1 / 6 },
      { name: '골짜기 기온', line: [u - 18, u + 18], can: [u - SPAN, u + SPAN], v: this.T, set: v => ({ dT: v - u }), say: `${dec(this.T, 0)}도`, step: 1, big: 5 },
      { name: '수증기', line: [0, 22], can: [.05 * full, full], v: this.wet * full, set: v => ({ wet: v / full }), say: `${dec(this.wet * full)}g/kg`, step: .1, big: 1, off: !!this.lift },
      /* 고르는 것은 공기를 밀어 올리는 세기이고, 적는 것은 그래서 오는 양이다. 내리지 않을 만큼 약하면 없음이다 */ { name: '시간당 눈비', line: [0, 30], can: [0, 30], v: w.lift, set: v => ({ lift: round(v) }), say: this.lift ? `${v.kind} ${pour(v)}` : '없음', step: 1, big: 5 },
      { name: '눈비 시작', line: [0, 72], can: [1, 72], v: w.hours, set: v => ({ hours: round(v) }), say: this.lift ? ago(w.hours) : '–', step: 1, big: 6, off: !this.lift },
      { name: '기온감률', line: [3, 11], can: FIT.fall, v: w.fall, set: v => ({ fall: v }), say: `${dec(w.fall)}도/km`, step: .1, big: .5 },
      { name: '바람', line: [0, 30], can: [0, 30], v: w.speed, set: v => ({ speed: round(v) }), say: `${w.speed}m/s`, step: 1, big: 5 },
      { name: '풍향', line: [0, 359], can: [0, 359], v: w.dir, set: v => ({ dir: round(v) % 360 }), say: `${WAY[round(w.dir / 45) % 8]} ${w.dir}°`, step: 1, big: 10, loop: 360 },
      { name: '시작 높이', line: [0, TOP], can: [0, TOP], v: w.high, set: v => ({ high: round(v) }), say: w.high ? `${num(w.high)}m` : '땅에서', step: 1, big: 100 }];
  }
  /* 휠을 dir 쪽으로 한 칸. 화면에 적힌 값에서부터 센다 */ roll(i, dir, wide) { const d = this.dials[i]; if (d.off) return this; const [a, b] = d.loop ? [d.can[0], d.loop] : d.can; return this.set(d.set(notch(round(d.v / d.step) * d.step, wide ? d.big : d.step, dir, a, b, !!d.loop))); }
  /* 줄 위의 자리(0~1)로 끈다 */ drag(i, t) { const { line: [a, b], can, set, off } = this.dials[i]; return off ? this : this.set(set(clamp(a + clamp(t, 0, 1) * (b - a), ...can))); }
}
