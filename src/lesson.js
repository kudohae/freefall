/* 강습. 시험장 출발 자리에서 걷기, 팔다리, 윙슈트, 낙하산을 차례로 가르친다. 화면은 모른다.
   시키는 것을 실제로 누르고, 그 결과가 몸에 나타나야 넘어간다. 배우다 높이가 모자라면 같은 배움을 높은 곳에서 이어 간다 */
import { LIMB, LO, HI, openOf } from './body.js'; import { DT } from './flight.js'; import { HURT } from './player.js'; import { BENT } from './controls.js'; import { Place, tower, box } from './solid.js'; import { RANGE } from './range.js'; import { undone } from './prep.js';
const { abs, min, max, hypot, sin, cos, PI } = Math, turn = (a, b) => Math.atan2(sin(a - b), cos(a - b));
const X = 0, Z = 150, TOP = 902, WIDE = 10, HIGH = 5;
/* 속이 빈 상자. 위는 트여 있고, 벽에는 매트를 대었다. 보이는 것은 매트의 겉이고 단단한 것은 그 속에 있다 */
const hollow = (w, o) => tower({ x: X, z: Z, y: TOP, high: HIGH, shape: box(WIDE + 1.4, WIDE + 1.4), holes: [box(w, w)], ...o });
export const ROOM = new Place(RANGE, [hollow(WIDE + .4, { pad: { deep: .3, firm: 1000 } })]), SKIN = { solids: [hollow(WIDE)] };
/* 상자에서 절벽 끝까지 가는 쪽 [자리, 끝] */ export const LANE = [[X, TOP, Z], [X, TOP, 159]];
/* 다시 설 자리. 뛰기 전에는 상자가 있던 곳, 날 때는 하늘, 낙하산은 이미 펴서 매달린 채(hung) */
/* ready: 지퍼와 끈을 다 잠근 채. 상자 안에서는 풀린 채 시작한다 */ const FLOOR = { x: X, z: Z, yaw: PI, y: TOP + 2, up: 0, ready: false }, EDGE = { ...FLOOR, ready: true }, SKY = { x: X, z: 240, yaw: PI, up: 1100, v: [0, -20, 42], ready: true }, LOW = { x: X, z: 1100, yaw: PI, up: 420, v: [0, -17, 47], ready: true }, HUNG = { x: X, z: 1100, yaw: PI, up: 320, hung: true, ready: true }, NEAR = { ...HUNG, up: 90 }, /* 곧 발이 닿는다 */ DOWN = { ...HUNG, up: 3 };
/* 두 손을 당길 높이(m) */ const NOW = 3.5;

/* 누를 것의 그림. 글자는 그 키, @ 는 마우스이고 L R W 는 누르거나 굴릴 데, ~ 는 위아래로 움직이라는 뜻이다 */ const PRESS = { LH: '@L', RH: '@R' };
/* 슬라이더. at: 지금 자리(0 맨 아래, 1 맨 위). 손이나 휠이 가는 쪽으로 움직인다. to 가 없으면 끝에서 끝까지 다 지나야 하고, 있으면 그 자리까지 내리거나(up 이면 올리면) 된다 */
const SIDE = { LH: 'left', RH: 'right' }, ENDS = .03;
const arm = (k, to, up) => ({ side: SIDE[k], icon: [PRESS[k] + '~'], to, up, /* 내리는 것은 손으로 잡아 내려야 한다. 올리는 것은 풀어도 된다 */ set: w => up || !!w.I.set[k], at: w => w.I.set[k]?.open ?? w.f.open(k) });
/* 맨 위에 한 번 닿으면 된다 */ const wide = k => ({ ...arm(k, 1), touch: true });
const elbow = k => ({ side: SIDE[k], icon: [PRESS[k] + 'W~'], at: w => ((w.I.set[k]?.far ?? 1) - BENT) / (1 - BENT) });
const waist = { side: 'right', icon: ['@W~'], at: w => { const x = w.I.waist ?? 0; return x < 0 ? .5 + .5 * x / LO[1] : .5 - .5 * x / HI[1]; } };
const knees = { side: 'right', icon: ['Q', 'E', '@W~'], at: w => (max(w.I.set.LF?.far ?? 1, w.I.set.RF?.far ?? 1) - BENT) / (1 - BENT) };

/* 누른 채로 재기 시작한 때와 견준 변화 */
const since = (w, s, on) => { const v = hypot(...w.f.v) * 3.6, d = -w.f.v[1] * 3.6; if (!on || !s.on) { if (on) { s.v = v; s.d = d; s.t = 0; } s.on = on; } if (on) s.t += DT; return on ? { t: s.t, v: v - s.v, d: d - s.d } : null; };
const signed = x => (x < -.5 ? '−' : '+') + abs(Math.round(x)), tell = c => c ? { v: signed(c.v), d: signed(c.d) } : null;
/* 방금 눌렀는가 */ const just = (w, s, code) => (s[code] = w.key.has(code) ? .6 : max(0, (s[code] || 0) - DT)) > 0, shift = w => w.key.has('ShiftLeft') || w.key.has('ShiftRight');
/* 한 팔을 접어 돌고, 도로 펴서 바로 나는 네 배움. dir: 왼쪽 1, 오른쪽 -1 */
/* 두 팔을 벌린 정도 */ const wings = w => (openOf(w.f.q, LIMB.LH) + openOf(w.f.q, LIMB.RH)) / 2;
const other = { LH: 'RH', RH: 'LH' }, side = { LH: '왼', RH: '오른' };
const fold = k => ({ part: '윙슈트', say: `${side[k]}팔 내리기`, why: { LH: '왼쪽 날개가 적당히 작아져 몸이 그쪽으로 기운다.', RH: '오른쪽 날개가 작아진다.' }[k], bars: [arm(k, .5)], at: SKY, floor: 220, see: (w, s) => { /* 팔을 접고부터 돈 만큼 */ if (!w.I.set[k] || s.was === undefined) s.was = w.f.course; const t = turn(w.f.course, s.was) * (k === 'LH' ? 1 : -1); return { ok: t > .3 }; } });
const unfold = k => ({ part: '윙슈트', say: `${side[k]}팔 다시 올리기`, why: { LH: '원래대로. 클릭을 해도 된다.', RH: '원래대로. 또는 클릭.' }[k], bars: [arm(k, w => w.I.set[other[k]]?.open ?? w.f.natural[other[k]], true)], at: SKY, floor: 220, see: w => ({ ok: abs((w.I.set.LH?.open ?? w.f.natural.LH) - (w.I.set.RH?.open ?? w.f.natural.RH)) < .12 }) });
const pull = k => ({ part: '낙하산', say: `${side[k]}손 끝까지 내리기`, why: { LH: '조종줄(노랑)이 왼쪽 뒷자락을 당긴다.', RH: '조종줄(노랑)이 오른쪽 뒷자락을 당긴다. 감이 오나?' }[k], bars: [arm(k, 0)], at: HUNG, floor: 45, see: (w, s) => { const h = w.f.chute.heading; s.sum = (s.sum || 0) + (s.h === undefined ? 0 : turn(h, s.h)); s.h = h; return { ok: s.sum * (k === 'LH' ? 1 : -1) > .6 }; } });
const ease = k => ({ part: '낙하산', say: `${side[k]}손 힘 빼기`, why: '버튼을 놓으면 줄이 손을 도로 끌어올린다. 낙하산은 양손을 다 올렸을 때 가장 잘 난다.', bars: [{ ...arm(k, 1, true), icon: [PRESS[k]], loose: true }], at: HUNG, floor: 45, see: w => { const { R, w: r, v } = w.f.chute; return { ok: abs(R[3] * r[0] + R[4] * r[1] + R[5] * r[2]) < .3 && -v[1] < 5.5 }; } });

/* part: 어디쯤, say: 할 일, why: 그 까닭, keys: 눌러야 할 것, on: 그 그림이 붙을 몸의 자리, icons: 그림(따로 없으면 keys 나 슬라이더의 것), about: 그 대목을 여는 말, bars: 슬라이더, landed: 내려선 뒤에만 배우는 것, at: 다시 설 자리, floor: 이보다 낮아지면 높은 곳에서 이어 간다.
   see 는 { lit: 키마다 해냈는가, ok: 결과가 몸에 나타났는가, note: 지금 일어나는 일 }. s 는 이 배움 동안 적어 두는 곳, w 는 지금의 몸 */
const BODY = '팔다리', GEAR = '지퍼와 끈', drawn = s => ({ icons: s.keys || (s.bars || []).flatMap(b => b.icon), ...s });
export const STEPS = [
  { part: '걷기', say: '걷기', why: '마우스로 바라보는 쪽이 앞이다.', on: 'floor', keys: ['W', 'A', 'S', 'D'], see: w => { const { v } = w.f, y = w.look, f = -v[0] * sin(y) - v[2] * cos(y), r = v[0] * cos(y) - v[2] * sin(y); return { lit: [['KeyW', f], ['KeyA', -r], ['KeyS', -f], ['KeyD', r]].map(([k, x]) => w.key.has(k) && x > .6) }; } },
  { part: '걷기', say: '달리기', on: 'floor', keys: ['W', 'Shift'], see: w => { const x = w.key.has('KeyW') && shift(w) && hypot(w.f.v[0], w.f.v[2]) > 4; return { lit: [x, x] }; } },
  { part: '걷기', say: '점프', on: 'feet', keys: ['Space'], see: (w, s) => ({ lit: [just(w, s, 'Space') && !w.on && w.f.v[1] > .5] }) },
  { part: BODY, about: '공통 규칙', say: '팔 움직이기', why: '마우스의 좌/우 버튼을 누르고 해당하는 팔을 올려보자.', bars: [wide('LH'), wide('RH')] },
  { part: BODY, say: '팔꿈치 굽히기', why: '마우스를 누른 채 휠을 굴려 각 팔꿈치를 굽혀 보자.', bars: [elbow('LH'), elbow('RH')] },
  { part: BODY, say: '허리 굽히고 젖히기', why: '휠만 굴려서 허리를 조작하자.', bars: [waist] },
  { part: BODY, say: '앉고 일어서기', why: 'Q와 E를 함께 누른 채 휠을 굴려 앉아 보자.', bars: [knees] },
  { part: BODY, say: '원래 자세로', why: '휠을 클릭해 원래 자세로 돌아가자.', on: 'chest', icons: ['@W'], keys: ['휠'], see: (w, s) => { s.n ??= w.eased; return { lit: [w.eased > s.n && w.I.waist === null && w.I.twist === null && Object.values(w.I.set).every(x => !x)] }; } },
  { part: GEAR, about: '뛰기 전에', say: '내 몸 내려다보기', why: '지퍼와 끈이 아직 풀려 있다.', on: 'chest', keys: ['Z'], self: true, see: w => ({ lit: [!!w.self] }) },
  { part: GEAR, say: '모두 잠그기', why: '버튼을 누른 채 아래로 끌면 잠긴다. 그냥 밀면 그쪽에 있는 것을 본다.', icons: ['@L↓'], self: true, look: true, see: w => ({ ok: !undone(w.f.belt, w.f.suit).length }) },
  { part: GEAR, say: '다시 앞 보기', why: '이제 뛰어도 된다.', icons: ['Z'], self: true, see: w => ({ ok: !w.self }) },
  { part: '윙슈트', say: '화살표를 향해 달리기', why: '할 수 있다!', on: 'floor', keys: ['W', 'Shift'], at: EDGE, open: true, see: w => ({ lit: [w.key.has('KeyW'), shift(w)], ok: w.air > .8 }) },
  { part: '윙슈트', say: '바라보는 방향으로 날기', why: '바라보는 방향으로 몸이 자연스레 기운다.', on: 'head', icons: ['@'], keys: ['마우스'], at: SKY, floor: 220, see: (w, s) => { if (w.f.fly < .4) return { lit: [false] }; s.was ??= w.f.course; return { lit: [abs(turn(w.f.course, s.was)) > .4] }; } },
  { part: '윙슈트', say: '고개 숙이기', on: 'head', icons: ['@↓'], why: '바람을 덜 안아서 가파르게 떨어진다.', keys: ['마우스'], at: SKY, floor: 220, see: (w, s) => { const c = since(w, s, w.tilt < -.5); return { lit: [!!c && c.t > 1.5 && c.v > 6], note: tell(c) }; } },
  { part: '윙슈트', say: '고개 들기', on: 'head', icons: ['@↑'], why: '바람을 더 받는다. 윙슈트 활강은 바람이 전부다.', keys: ['마우스'], at: SKY, floor: 220, see: (w, s) => { const c = since(w, s, w.tilt > -.15); return { lit: [!!c && c.t > 1.5 && (c.d < -5 || c.v < -4)], note: tell(c) }; } },
  fold('LH'), unfold('LH'), fold('RH'), unfold('RH'),
  { part: '윙슈트', say: '팔다리 모으기', on: 'chest', why: '짧게 누르면 팔다리를 모은다. 떨어지는 나무토막이나 마찬가지.', keys: ['Shift'], at: SKY, floor: 220, see: w => ({ lit: [w.I.small > 0 && wings(w) < .35] }) },
  { part: '윙슈트', say: '팔다리 펴기', on: 'chest', why: '반대로 팔다리를 최대한 편다.', keys: ['Space'], at: SKY, floor: 220, see: w => ({ lit: [w.I.big > 0 && wings(w) > .6] }) },
  { part: '윙슈트', say: '고개만 돌리기', why: 'X를 누른 채로 고개만 돌릴 수도 있다.', on: 'head', icons: ['X', '@'], keys: ['X'], at: SKY, floor: 220, see: w => ({ lit: [w.key.has('KeyX') && hypot(w.glance.yaw, w.glance.pitch) > .5] }) },
  { part: '낙하산', say: '낙하산 펴기', on: 'chest', keys: ['F'], at: LOW, floor: 90, chute: true, see: w => ({ lit: [w.f.chute.out], ok: w.f.chute.fill > .9 && w.f.hang > .5 && !w.f.chute.stow }) },
  pull('LH'), ease('LH'), pull('RH'), ease('RH'),
  { part: '낙하산', say: '앞 어깨끈 당기기', why: 'W를 누르고 잡은 손은 앞 어깨끈(빨강)을 쥔다. 이걸 당기면?', icons: ['W', '@L~', '@R~'], bars: ['LH', 'RH'].map(k => ({ ...arm(k, 0), icon: ['W', PRESS[k] + '~'] })), at: HUNG, floor: 45, see: (w, s) => { const c = since(w, s, min(...w.f.chute.short) > .1); return { ok: !!c && c.t > 1.5, note: tell(c) }; } },
  { part: '낙하산', say: '앞 어깨끈을 당기다 W만 놓기', why: '버튼은 누른 채로. 손이 그대로 조종줄(노랑)을 당긴다. 이때 붙은 속도가 몸을 잠깐 띄운다.', icons: ['W'], bars: [arm('LH', 0), arm('RH', 0)], at: HUNG, floor: 45, see: (w, s) => { s.dove ||= min(...w.f.chute.short) > .1; const c = since(w, s, s.dove && !w.key.has('KeyW')); return { ok: !!c && c.t > 1 && min(...w.f.chute.brake) > .7, note: tell(c) }; } },
  { part: '낙하산', say: '두 손 힘 빼기', why: '조종줄(노랑)을 계속 당기고만 있으면 실속으로 추락할지도 모른다. 버튼을 놓자.', bars: ['LH', 'RH'].map(k => ({ ...arm(k, 1, true), icon: [PRESS[k]], loose: true })), at: HUNG, floor: 45, see: w => ({ ok: -w.f.v[1] < 6 && w.f.chute.brake[0] + w.f.chute.brake[1] < .2 }) },
  { part: '낙하산', say: '고속 하강', icons: ['W', '@L~', '@R~'], why: '낙하산 앞쪽을 내리면 그나마 빨리 내려간다. 닿기 직전에는 낙하산 뒤쪽을 내려 감속.', soon: '곧 감속! W를 놓을 준비', now: '지금! (노란 줄을 당겨!)', bars: [arm('LH', 0), arm('RH', 0)], free: true, at: NEAR, low: true, see: (w, s) => { s.t = w.on && hypot(...w.f.v) < 1.2 ? (s.t || 0) + DT : 0; return { ok: s.t > .8 }; } },
  { part: '낙하산', say: '낙하산 끊기', why: '분리. 질질 끌고 다녀도 상관은 없지만 지금은 끊자.', on: 'chest', keys: ['F'], at: DOWN, landed: true, see: w => ({ lit: [w.on && w.f.chute.out && !w.f.chute.tied] }) },
  { part: '낙하산', say: '살았다!', at: NEAR, end: true }
].map(drawn);
const JUMP = STEPS.findIndex(s => s.open), CHUTE = STEPS.findIndex(s => s.chute), END = STEPS.length - 1;
export class Lesson {
  constructor() { this.go(0); }
  go(i) { this.i = min(i, END); this.s = {}; const { keys = [], bars = [] } = this.step; this.lit = keys.map(() => false); /* 슬라이더마다 지금 자리, 지나온 데, 가야 할 데 */ this.bars = bars.map(() => ({ at: null, lo: 1, hi: 0, to: null, done: false })); this.ok = this.away = false; this.note = ''; this.rest = null; this.t = 0; this.high = 1e9; }
  get step() { return STEPS[this.i]; }
  /* 대목마다 [이름, 배움의 수, 마친 수] */ get parts() { const out = []; STEPS.forEach((s, i) => { if (s.end) return; if (out.at(-1)?.[0] !== s.part) out.push([s.part, 0, 0]); const o = out.at(-1); o[1]++; if (i < this.i) o[2]++; }); return out; }
  /* 상자 안인가 */ get boxed() { return this.i < JUMP; }
  get spot() { return { ...(this.step.at || FLOOR) }; }
  get say() { const { now, soon, say } = this.step; return this.away ? '내 몸 내려다보기' : now && this.high < NOW ? now : soon && this.high < 30 ? soon : say; }
  /* 줄을 당길 때가 되면 당기는 그림만 남긴다 */ get icons() { const { soon, icons, bars } = this.step; return this.away ? ['Z'] : soon && this.high < 30 ? bars.flatMap(b => b.icon) : icons; }
  get why() { return this.step.soon && this.high < 30 ? '' : this.step.why || ''; }
  /* 하던 배움을 처음부터 */ again() { this.go(this.i); return this.spot; }
  next() { this.go(this.i + 1); }
  /* 건너뛰어 왔을 때, 지금 몸 그대로 이어서 배울 수 있는가 */ fits(p) { const c = p.f.chute, { at, end, landed } = this.step; if (end) return true; if (landed) return p.on && c.tied; return !at || (at === EDGE ? p.on && !undone(p.f.belt, p.f.suit).length : false) || !p.on && (!at.hung || c.tied && c.fill > .9); }
  /* 배우기에 높이가 모자라는가 */ get sunk() { return this.high < (this.step.floor || -1e9); }
  /* 물리 한 걸음마다. 넘어갔으면 참 */
  tick(p, con, ground) {
    const { f } = p, w = { f, on: p.on, air: p.air, I: con.I, key: con.key, eased: con.eased, look: con.look.yaw, /* 보는 각도. 위가 + */ tilt: con.look.pitch, glance: con.glance, self: con.self }, was = this.i; this.t += DT; /* 몸을 봐야 하는데 앞을 보고 있는가 */ this.away = !!this.step.look && !con.self; /* 상자 안에서는 다치지 않는다 */ p.limit = this.boxed ? Infinity : HURT;
    /* 낙하산이 먼저 나왔으면 따라간다 */ if (this.i > JUMP && this.i < CHUTE && f.chute.out) this.go(CHUTE);
    this.high = f.x[1] - 1 - ground.height(f.x[0], f.x[2], f.x[1]); const { see, end, bars = [], free } = this.step, got = see?.(w, this.s) || {}; this.note = got.note || null;
    got.lit?.forEach((x, k) => { if (x) this.lit[k] = true; }); this.ok = got.ok ?? true;
    bars.forEach((b, k) => { const o = this.bars[k], to = typeof b.to === 'function' ? b.to(w) : b.to ?? null; o.at = min(1, max(0, b.at(w))); o.to = to; o.lo = min(o.lo, o.at); o.hi = max(o.hi, o.at); if (to === null) { o.done = o.lo < ENDS && o.hi > 1 - ENDS; } else if (b.touch) o.done ||= b.set(w) && o.at > 1 - ENDS; else o.done = b.set(w) && (b.up ? o.at > to - .08 : o.at < to + .08); });
    if (!end && this.rest === null && this.ok && this.lit.every(x => x) && (free || this.bars.every(b => b.done))) this.rest = .6;
    if (this.rest !== null && (this.rest -= DT) <= 0) this.next();
    return this.i !== was;
  }
  /* 다 마치고 숨 돌릴 만큼 지났는가 */ get over() { return this.i === END && this.t > 4; }
}
