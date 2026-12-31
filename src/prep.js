/* 뛰기 전에 하는 일: 돌을 떨어뜨려 높이를 재고, 거리계로 갈 곳을 재고, 몸에 채운 것을 손으로 만진다. 그리고 나는 동안 귀에 들리는 안내음 */
import { density, G, pose, frame } from './body.js'; const { hypot, min, max, abs, exp } = Math, clamp = (x, a, b) => min(b, max(a, x));
/* 주먹만 한 돌. 무게(kg), 공기를 가르는 넓이 × 저항 계수 */ const ROCK = .5, FACE = .0019;
/* 돌 하나. 몸과 같은 중력과 바람 속을 떨어진다 */
export class Rock {
  constructor(x, v) { this.x = [...x]; this.v = [...v]; this.y0 = x[1]; this.t = 0; this.hit = null; }
  step(dt, ground, wind, sky = (x, y) => density(y)) { if (this.hit) return; const { x, v } = this, W = wind ? wind(x[0], x[1], x[2]) : [0, 0, 0], u = v.map((c, i) => c - W[i]), k = .5 * sky(...x) * FACE * hypot(...u) / ROCK; for (let i = 0; i < 3; i++) v[i] -= (u[i] * k + (i === 1 ? G : 0)) * dt; const d = v.map(c => c * dt), h = ground.sweep(x, d), wet = x[1] + d[1] < 0 || h >= 0 && !!ground.wet?.(x[0] + d[0] * h, x[2] + d[2] * h); for (let i = 0; i < 3; i++) x[i] += d[i] * (h >= 0 ? h : 1); this.t += dt; if (h >= 0 || wet) this.hit = { t: this.t, wet, drop: this.y0 - x[1] }; }
}
/* 뛰는 사람들이 쓰는 셈: 떨어진 시간의 제곱 × 9.8 ÷ 2. 공기를 셈하지 않아 높을수록 조금 크게 나온다 */ export const guess = t => 9.8 * t * t / 2;
/* 거리계: 보는 쪽으로 가장 먼저 닿는 곳. ratio 는 거기 닿는 데 필요한 활공비 */
export function range(ground, eye, dir, most = 6000) { const step = 60, p = [...eye]; for (let s = 0; s < most; s += step) { const d = dir.map(c => c * step); let h = (ground.see || ground.sweep).call(ground, p, d); if (p[1] + d[1] < 0 && d[1] < 0) { const w = -p[1] / d[1]; if (h < 0 || w < h) h = w; } if (h >= 0) { const l = s + h * step, down = -dir[1] * l, on = hypot(dir[0], dir[2]) * l; return { far: l, down, on, ratio: down > 1 ? on / down : Infinity, at: eye.map((c, i) => c + dir[i] * l) }; } for (let i = 0; i < 3; i++) p[i] += d[i]; } return null; }

/* 몸에 채우는 것들. at: 옷 겉에서 물건이 푼 자리에서 채운 자리까지 지나는 길(몸 좌표, 오른쪽 기준). hand: 손바닥이 그 길에 놓이게 하는 손목(어깨에서 잰 바깥, 머리, 등). n: 어느 손, from: 산을 올라온 차림에서 채워진 정도 */
const both = (key, name, o) => ['왼', '오른'].map((s, i) => ({ key, i, n: i, name: `${s}${name}`, ...o }));
export const BELT = [
  ...both('zip', '팔 지퍼', { suit: 1, from: 0, at: [[.15, -.40, -.135], [.13, -.10, -.16]], hand: [[-.03, -.36, -.07], [.01, -.11, -.13]], off: '열림', on: '잠김', act: ['잠그기', '열기'] }),
  ...both('leg', '다리 끈', { from: .2, at: [[.10, -.60, -.15], [.11, -.49, -.15]], hand: [[-.08, -.52, -.14], [-.06, -.44, -.10]], off: '풀림', on: '잠김', act: ['잠그기', '풀기'] }),
  { key: 'chest', i: 0, n: 1, name: '가슴끈', from: .3, at: [[.05, -.12, -.17], [.15, -.12, -.15]], hand: [[-.05, -.15, -.13], [.04, -.12, -.10]], off: '풀림', on: '잠김', act: ['잠그기', '풀기'] },
  { key: 'seat', i: 0, n: 1, name: '낙하산 손잡이', from: .35, at: [[.17, -.32, .21], [.10, -.40, .20]], hand: [[0, -.24, .23], [-.05, -.33, .22]], off: '덜 꽂힘', on: '꽂힘', act: ['꽂기', '빼기'] }
];
export const worn = suit => BELT.filter(b => suit || !b.suit);
/* 다 채우거나(1), 산을 올라온 차림으로(0) */ export function buckle(belt, suit, all) { for (const b of BELT) belt[b.key][b.i] = b.suit && !suit ? 0 : all ? 1 : b.from; }
/* 아직 덜 채운 것 */ export const undone = (belt, suit) => worn(suit).filter(b => belt[b.key][b.i] < 1);
/* 그 물건이 지금 있는 자리 at 과, 푼 자리에서 채운 자리까지의 길 way(몸 좌표). 배꼽 위는 가슴을 따라 굽고 비틀리고, 아래는 골반에 붙어 있다 */
const F = frame(); export function tabs(q, belt, suit) {
  const { C } = pose(q, F), on = (b, t) => { const [x, y, z] = [0, 1, 2].map(l => (b.at[0][l] + (b.at[1][l] - b.at[0][l]) * t) * (l || b.n ? 1 : -1)), k = clamp((y + .42) / .2, 0, 1), Y = y + .22, p = [C[0] * x + C[1] * Y + C[2] * z, C[3] * x + C[4] * Y + C[5] * z - .22, C[6] * x + C[7] * Y + C[8] * z]; return [x, y, z].map((v, l) => v + (p[l] - v) * k); };
  return worn(suit).map(b => { const t = belt[b.key][b.i]; return { b, t, at: on(b, t), way: [0, .25, .5, .75, 1].map(t => on(b, t)) }; });
}

/* ── 제 몸 살피기 ── 눈은 머리 둘레를 AROUND 만큼 떨어져 돌며 몸을 본다. HEAD: 머리(몸 좌표), SIDE: 옆으로 도는 끝, LOW HIGH: 위아래로 도는 끝(라디안) */
export const AROUND = .46, SIDE = 2.6, LOW = -2.45, HIGH = -.2; const HEAD = [0, .19, -.12], seat = yaw => [HEAD[0] - Math.sin(yaw) * AROUND, HEAD[1], HEAD[2] - Math.cos(yaw) * AROUND];
/* 그 물건이 화면 가운데에 오는 눈 [옆, 위아래] */ export function look(o) { const [x, y, z] = o.way[2], yaw = clamp(Math.atan2(-(x - HEAD[0]), -(z - HEAD[2])), -SIDE, SIDE), e = seat(yaw), on = -(x - e[0]) * Math.sin(yaw) - (z - e[2]) * Math.cos(yaw), a = Math.atan2(y - e[1], on); return [yaw, clamp(a, LOW, HIGH)]; }
/* 눈은 물건이 있는 자리에만 멈춘다. o 에서 마우스를 민 쪽(dx 오른쪽, dy 아래)의 다음 자리. 옆으로 밀면 몸 둘레를 돌고, 위아래로 밀면 같은 쪽에서 발이나 머리 쪽으로 간다. 없으면 null */
const AWAY = .6; export function beside(list, o, dx, dy) {
  const [Y, P] = look(o), flat = abs(dx) > abs(dy); let best = null, least = Infinity;
  for (const q of list) { if (q === o) continue; const [y, p] = look(q), right = Y - y, down = P - p, far = flat ? right * Math.sign(dx) : down * Math.sign(dy); if (far <= (flat ? AWAY : 0) || !flat && abs(right) > AWAY) continue; const cost = flat ? far + 2 * abs(down) : far; if (cost < least) { least = cost; best = q; } } return best;
}
/* 지금 눈에서 가장 덜 돌려도 되는 물건 */ export const closest = (list, [yaw, pitch]) => list.reduce((m, o) => { const [y, p] = look(o), d = hypot(y - yaw, p - pitch); return d < m[1] ? [o, d] : m; }, [null, Infinity])[0];
/* 무엇이든 아래로 당기면 채워지고 위로 밀면 풀린다. dy: 마우스가 내려간 만큼. 푸는 것은 산을 올라온 차림까지다. 손잡이를 뽑아 낙하산을 던지는 일은 F 하나뿐이다 */
export const pulled = (b, want, dy) => clamp(want + dy / 200, min(want, b.from), 1);
/* 버튼을 놓으면 당기던 쪽으로 손이 마저 한다. was: 쥘 때의 자리 */ export const finish = (b, was, want) => abs(want - was) < .03 ? was : want > was ? 1 : b.from;

/* 비행 안내음. 재는 값의 처음과 끝이 220Hz 와 1760Hz(세 옥타브)에 놓이고, 값이 빠르게 바뀔수록 자주 울린다(1초에 한 번에서 다섯 번). 무엇을 어느 범위에서 들을지, 얼마나 느리면 조용할지는 장비에서 고른다 */
export const TONES = [{ name: '끔' }, { name: '활공비', of: v => hypot(v[0], v[2]) / max(.1, -v[1]), from: 0, to: 3, swing: .5 }, { name: '전진 속력', of: v => hypot(v[0], v[2]) * 3.6, from: 0, to: 300, swing: 40 }, { name: '하강 속력', of: v => -v[1] * 3.6, from: 30, to: 200, swing: 30 }, { name: '전체 속력', of: v => hypot(...v) * 3.6, from: 50, to: 300, swing: 40 }];
export class Tone {
  /* mode: 무엇을 듣는가, range: 가장 낮은 음과 높은 음이 날 값(없으면 처음 값), quiet: 이보다 느리게(km/h) 떨어지면 조용하다 */ constructor() { this.mode = 0; this.range = null; this.quiet = 36; this.reset(); } reset() { this.phase = 0; this.was = null; this.turn = 0; }
  /* 울릴 때가 되면 음높이(Hz)를, 아니면 0을 준다 */
  step(dt, v) { const m = TONES[this.mode]; if (!m.of || -v[1] * 3.6 < this.quiet) { this.reset(); return 0; } const x = m.of(v), [lo, hi] = this.range || [m.from, m.to], swing = m.swing * (hi - lo) / (m.to - m.from), d = this.was === null ? 0 : (x - this.was) / dt; this.was = x; this.turn += (abs(d) - this.turn) * (1 - exp(-dt / .3)); this.phase += dt * (1 + 4 * clamp(this.turn / swing, 0, 1)); if (this.phase < 1) return 0; this.phase %= 1; return 220 * 2 ** (3 * clamp((x - lo) / (hi - lo), 0, 1)); }
}
