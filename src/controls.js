/* 조작. 규칙은 셋이다: 보는 쪽으로 몸이 따라가고(공중에서는 위아래도 같다. 보는 각도가 몸의 각도다), 잡은 팔다리는 위로 밀면 벌어지고 아래로 당기면 오므라들고, 굽히고 펴는 것은 휠이다(올리면 허리를 숙이고, 팔다리를 잡았으면 내려서 굽히고 올려서 편다). 휠을 누른 채 좌우로 밀면 허리를 비튼다.
   좌우는 시선이다. 허리를 잡은 동안만 몸통이 그쪽으로 비틀린다. X 를 누르고 있으면 가려는 쪽은 그대로 두고 고개만 돈다.
   한 동작에는 한 방법만 둔다.
   공중에서 Space 와 Shift 는 누르는 순간 팔다리를 펴고 모은 자세를 잡는다. 그 뒤의 조작은 거기서 이어진다 */
import { LIMB, LO, HI, farOf } from './body.js'; import { DT, idle } from './flight.js';
const { min, max, PI, exp } = Math, clamp = (x, a, b) => min(b, max(a, x)), wrap = a => a - Math.round(a / (2 * PI)) * 2 * PI;
const POSE = { Space: 1, ShiftLeft: -1, ShiftRight: -1 }, KEY = { KeyQ: 'LF', KeyE: 'RF' }, BUTTON = { 0: 'LH', 1: 'waist', 2: 'RH' }, OPEN = .002, TURN = .0021, /* 휠 한 칸에 펴고 굽히는 몫, 허리를 굽히는 각도(라디안) */ FOLD = .05, BOW = .12, /* 마우스 한 칸에 비트는 각도, 이만큼은 가야 비틀려는 것으로 본다(톡 누르다 흔들린 손은 아니다) */ WRING = .0024, SURE = 16, /* 제 몸을 볼 때 다음 자리로 넘어가는 데 드는 칸, 밀던 것이 잊히는 시간(초) */ FLICK = 100, FORGET = .8;   // 마우스 500칸이면 끝에서 끝까지
/* 팔꿈치와 무릎을 가장 굽혔을 때 편 정도 */ export const BENT = .46;
export class Controls {
  constructor(el) {
    this.el = el; this.key = new Set(); this.look = { yaw: 0, pitch: 0 }; this.I = idle(); this.dx = this.dy = this.dw = 0; this.coast = 0; this.speed = 1; this.on = {}; this.active = false; this.held = new Set(); this.moved = {}; /* 제 몸을 내려다보는 눈. 몸은 그대로 두고 눈만 돈다 */ this.self = null; /* 잡은 자세. 1 편 것, -1 모은 것, 0 편안한 것 */ this.stance = 0; /* 가려는 쪽에서 고개만 더 돌린 만큼 */ this.glance = { yaw: 0, pitch: 0 }; /* 온몸을 푼 횟수 */ this.eased = 0; /* 물건을 쥐고 있는가 */ this.busy = false; /* 방금 휠을 굴렸는가(1에서 0으로). 1인칭에서 제 모습을 잠깐 보여 준다 */ this.rolled = 0;
    const say = (n, ...a) => this.on[n]?.(...a), locked = () => this.active;
    addEventListener('keydown', e => { if (!locked()) { say('menukey', e); return; } if (e.code !== 'F12' && e.code !== 'F5' && e.code !== 'F11') e.preventDefault(); if (e.repeat) return; if (e.code === 'KeyX') this.settle(); this.strike(e.code); this.key.add(e.code); if (KEY[e.code]) this.grab(KEY[e.code]); say('key', e.code); });
    addEventListener('keyup', e => { if (e.code === 'KeyX') this.settle(); this.key.delete(e.code); if (KEY[e.code]) this.drop(KEY[e.code]); });
    addEventListener('mousedown', e => { if (locked() && BUTTON[e.button]) { e.preventDefault(); /* 바라본 물건이 있으면 그것을, 없으면 팔을 잡는다 */ if (e.button !== 1 && this.on.pick?.()) this.busy = true; else this.grab(BUTTON[e.button]); } }); addEventListener('mouseup', e => { if (BUTTON[e.button]) { this.free(); this.drop(BUTTON[e.button]); } });
    addEventListener('mousemove', e => { if (locked()) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', e => { if (!locked()) return; e.preventDefault(); this.dw -= clamp(e.deltaMode ? e.deltaY / 3 : e.deltaY / 100, -3, 3); }, { passive: false });
    addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => this.clear());
  }
  /* 잡는다. 움직이면 그만큼 벌린 채 남고, 움직이지 않고 떼면 풀려 몸이 알아서 쓴다 */
  /* 잡거나 놓기 전에 그때까지의 움직임부터 셈한다. 화면이 느려도 움직임이 엉뚱한 곳으로 가지 않는다 */
  settle() { if (this.p && (this.dx || this.dy || this.dw)) this.frame(this.p); }
  grab(k) { this.settle(); this.held.add(k); this.moved[k] = 0; if (k === 'waist') this.sway = [0, 0]; }
  /* 자세를 잡는다. 발이 닿았으면 이 키들은 뛰기와 달리기고, 줄에 매달리면 하는 일이 없다 */
  strike(code) { const to = POSE[code]; if (!to || !this.p || this.borne(this.p)) return; this.settle(); this.stance = to; for (const k in LIMB) this.I.set[k] = null; }
  borne(p) { return !!p.on || p.f.hang > .5; }
  drop(k) { this.settle(); if (!this.held.delete(k)) return; /* 매달린 손은 줄의 무게를 쥐고 있다. 버튼을 놓으면 팔에 힘이 빠지고 줄이 손을 도로 끌어올린다 */ if (this.p?.f.hang > .5 && (k === 'LH' || k === 'RH')) { this.let(k); return; } if (this.moved[k] < 4) { this.let(k); if (k === 'waist') this.eased++; } }
  let(k) { /* 허리를 풀면 온몸이 풀린다 */ if (k === 'waist') { this.I.waist = this.I.twist = null; this.stance = 0; for (const l in LIMB) this.I.set[l] = null; } else this.I.set[k] = null; }
  /* 허리를 잡고 마우스를 움직인 만큼. 민 쪽으로 몸이 돌게 비튼다: 디디거나 매달린 몸은 가슴이 그쪽을 보고, 바람을 탄 몸은 그쪽 어깨를 내려야 그쪽으로 돈다 */
  wring(p, dx, dy) {
    const { f } = p, s = this.sway, was = Math.abs(s[0]) >= SURE, way = max(f.stand, f.hang) > .5 ? 1 : -1; s[0] += dx; s[1] += dy; if (Math.abs(s[1]) >= SURE) this.moved.waist = 4; if (Math.abs(s[0]) < SURE) return;
    this.moved.waist = 4; this.I.twist = clamp((this.I.twist ?? f.base[0]) - (was ? dx : s[0]) * way * WRING * this.speed, LO[0], HI[0]);
  }
  /* 허리를 지금 자리에서부터 정한다 */ bow(p, d) { this.I.waist = clamp((this.I.waist ?? p.f.base[1]) + d, LO[1], HI[1]); }
  /* 잡은 손발을 지금 자리에서부터 정한다 */ hold(p, k) { return this.I.set[k] ||= { open: p.f.open(k), far: farOf(p.f.base, LIMB[k]) }; }
  free() { if (this.busy) { this.settle(); this.busy = false; this.on.let?.(); } }
  /* 손이 다른 일을 해야 하면 정해 둔 것도, 만지던 물건도 놓는다 */
  loose(...ks) { this.I.task = null; for (const k of ks) { this.held.delete(k); this.let(k); } }
  clear() { this.dx = this.dy = this.dw = 0; this.free(); this.self = null; this.key.clear(); this.dx = this.dy = this.dw = this.coast = 0; this.loose('waist', ...Object.keys(LIMB)); }
  face(yaw, pitch = 0) { this.look.yaw = yaw; this.look.pitch = pitch; this.coast = this.glance.yaw = this.glance.pitch = 0; }
  /* 눈이 보는 쪽 */ get eye() { return { yaw: wrap(this.look.yaw + this.glance.yaw), pitch: clamp(this.look.pitch + this.glance.pitch, -1.54, 1.45) }; }
  /* 화면 한 장마다. 좌우는 늘 시선이고, 위아래는 손발을 잡았으면 벌리기, 아니면 시선이다 */
  frame(p) {
    this.p = p;
    /* 태블릿을 든 동안 마우스는 태블릿의 것이다 */ if (this.on.hold?.(this.dx, this.dy, this.dw)) this.dx = this.dy = this.dw = 0; const { I, look, held, glance } = this, { dx, dy } = this, peek = this.key.has('KeyX'); this.dx = this.dy = 0;
    /* 휠: 잡은 팔다리의 팔꿈치와 무릎, 아무것도 안 잡았으면 허리 */ if (this.dw) { const n = this.dw; this.dw = 0; this.rolled = 1; for (const k of held.size ? held : ['waist']) { this.moved[k] += 4; if (k === 'waist') { this.bow(p, -n * BOW); continue; } const s = this.hold(p, k); s.far = clamp(s.far + n * FOLD, BENT, 1); } }
    if (this.busy) { this.on.drag(dx * this.speed, dy * this.speed); this.dx = this.dy = 0; } else if (this.self) { const s = this.self, q = s.push ||= [0, 0]; /* 눈은 정해진 자리에만 멈춘다. 조금 흔들린 것으로는 넘어가지 않고, 넘어가는 중에는 듣지 않는다 */ if (!s.moving) { q[0] += dx * this.speed; q[1] += dy * this.speed; if (Math.hypot(...q) >= FLICK) { this.on.turn?.(...q); s.push = [0, 0]; } } }
    else { if (held.has('waist')) this.wring(p, dx, dy); else if (peek) /* 끝없이 돈다. 반 바퀴 안의 각으로 적어 두므로 놓으면 가까운 쪽으로 돌아온다 */ glance.yaw = wrap(glance.yaw - dx * TURN * this.speed); else look.yaw = wrap(look.yaw - dx * TURN * this.speed); if (!held.size && peek) glance.pitch = clamp(look.pitch + glance.pitch - dy * TURN * this.speed, -1.54, 1.45) - look.pitch; else if (!held.size) look.pitch = clamp(look.pitch - dy * TURN * this.speed, -1.54, 1.45);
    else if (dy) for (const k of held) { if (k === 'waist') continue; this.moved[k] += Math.abs(dy); if (this.moved[k] < 4 && !I.set[k]) continue; const s = this.hold(p, k), d = -dy * OPEN * this.speed; s.open = clamp(s.open + d, 0, 1); /* 벌리는 만큼 굽은 팔다리도 펴진다. 오므릴 때는 굽은 채로 온다 */ s.far = min(1, s.far + max(0, d) * 2); } }
    const on = c => this.key.has(c) ? 1 : 0; I.fwd = on('KeyW') - on('KeyS'); /* 매달린 손은 조종줄을 쥔다. W 를 누른 채 잡고 있는 손은 앞 어깨끈으로 옮겨 쥐고, W 만 놓으면 내린 그대로 조종줄로 돌아온다 */ for (const k in I.fore) I.fore[k] = this.key.has('KeyW') && held.has(k); I.side = on('KeyD') - on('KeyA'); this.rolled = max(0, this.rolled - .012); if (this.borne(p)) this.stance = 0; const firm = p.f.stand > .5; I.big = firm ? on('Space') : +(this.stance > 0); I.small = firm ? on('ShiftLeft') || on('ShiftRight') : +(this.stance < 0);
  }
  /* 물리 한 걸음마다. 좌우를 다르게 벌렸거나 매달린 만큼(own) 시선은 도는 것에 붙어 돌고, 놓으면 돌던 기세가 잦아든다. 매달린 만큼 몸 대신 천이 도는 것을 따른다 */
  tick(p) { if (this.self?.push) { const k = exp(-DT / FORGET); this.self.push[0] *= k; this.self.push[1] *= k; } if (!this.key.has('KeyX')) { /* 고개를 놓으면 보던 쪽으로 돌아온다 */ const k = exp(-DT * 14); this.glance.yaw *= k; this.glance.pitch *= k; } const { I, look } = this, { R, spin: w, hang, chute: c } = p.f, turn = (R, w) => R[3] * w[0] + R[4] * w[1] + R[5] * w[2], d = (w ? turn(R, w) * (1 - hang) : 0) * DT + turn(c.R, c.w) * hang * DT, own = p.f.own(I); look.yaw = wrap(look.yaw + d * own + this.coast * (1 - own)); this.coast = d * own + this.coast * exp(-DT / .35) * (1 - own); I.yaw = look.yaw; I.pitch = look.pitch; return I; }
}
