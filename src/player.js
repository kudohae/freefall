/* 땅과 공중을 오가는 한 몸. 움직이는 법칙은 flight.js 하나뿐이고, 여기서는 그 몸에 일어난 일을 읽는다 */
import { Flight, DT, POSE, upright, idle } from './flight.js';
import { pose, inertia, G } from './body.js'; import { STAND } from './legs.js';
const { hypot, min } = Math;
/* 이보다 센 충격(m/s²)을 받으면 다친다. 땅이든 물이든 같다 */
export const HURT = 10 * G; const JOLT = .05, PACE = 3;
export class Player {
  constructor(ground) { this.g = ground; this.f = new Flight(); this.stand(0, 0, 0); }
  /* 옷을 고른다. n: 천의 양(0 맨몸, 1 윙슈트) */
  wear(n) { this.f.wear(n); return this; }
  /* y: 이 높이에서 내려다본 바닥에 선다 */ stand(x, z, yaw, y) { const f = this.f, { legs } = f; /* 앞에서 무슨 일이 있었든 새 몸으로 시작한다 */ copy(BLANK, f, KEEP); f.set({ v: [0, 0, 0], w: [0, 0, 0], q: POSE.stand, R: upright(yaw) }); pose(f.q, f.f0); inertia(f.f0, f.I0); f.x[0] = x; f.x[2] = z; f.x[1] = this.g.bed(x, z, y) + STAND + .52 + f.f0.com[1]; f.stand = 1; legs.stride = legs.step = 0; legs.beat.dq.fill(0); legs.leap = false; legs.was = 0; legs.touch = true; for (const k in f.mixv) f.mixv[k] = 0; f.path = 0; f.course = yaw; this.over = null; this.left = 0; this.fear = false; this.air = 0; /* 이보다 센 충격이면 다친다 */ this.limit = HURT; return this; }
  /* 낙하산을 펴고 활공하는 채로, 바닥에서 up 만큼 위에 둔다. 높은 곳에서 미리 펴서 데려온다 */
  hung(x, z, yaw, up) { const { f } = this, I = { ...idle(), yaw }; this.drop(x, 3000, z, yaw, [-20 * Math.sin(yaw), -20, -20 * Math.cos(yaw)]).handle(); for (let i = 0; i < 16 / DT; i++) f.step(I); return this.move(x - f.x[0], this.g.height(x, z) + up - f.x[1], z - f.x[2]); }
  /* 몸을 옮긴다. 줄로 이어진 천도 함께 간다 */ move(...d) { for (let i = 0; i < 3; i++) { this.f.x[i] += d[i]; this.f.chute.x[i] += d[i]; } return this; }
  drop(x, y, z, yaw, v = [0, 0, 0]) { this.stand(x, z, yaw); const { f } = this; f.x[1] = y; f.v.set(v); f.stand = 0; f.legs.touch = false; return this; }
  /* 손잡이. 접혀 있으면 던지고, 매여 있으면 놓고, 놓은 뒤에는 땅에 서서 새로 갠다 */
  handle() { const { f } = this, c = f.chute; if (this.over) return ''; if (!c.out) { pose(f.q, f.f0); c.toss(f); return 'toss'; } if (c.tied) { c.cut(); return 'cut'; } if (this.on && hypot(...f.v) < 1) { c.pack(); return 'pack'; } return ''; }
  /* 발이 땅에 닿아 있는가. 물리는 이것을 묻지 않는다 */
  get on() { return this.f.legs.touch; }
  step(I, wind) { if (this.over) return; const { f } = this; f.step(I, wind, this.g); this.air = f.legs.touch ? 0 : this.air + DT; const jolt = hypot(...f.felt); if (jolt > this.limit) this.over = { jolt, speed: hypot(...f.v0), wet: this.g.wet(f.x[0], f.x[2]), at: [...f.x] }; }
  /* t초 안에 다칠 만큼 세게 부딪히러 가는가. 닿을 면 쪽으로 다가가는 빠르기만 센다: 땅을 따라 미끄러지거나 사뿐히 내려앉는 것은 아니다 */
  closing(t) {
    const { g, f: { x, v, hang } } = this, s = t + .05, fall = G * (1 - hang); if (hypot(...v) + fall * s < HURT * JOLT) return false;
    return [[-1, fall], [.3, 0]].some(([up, a]) => { const p = [x[0], x[1] + up, x[2]], d = [v[0] * s, v[1] * s - a * s * s / 2, v[2] * s], k = g.sweep(p, d); if (k < 0) return false; const n = [0, 1, 0]; g.gap(p.map((c, i) => c + d[i] * k), n, undefined, true); return -(v[0] * n[0] + (v[1] - a * s * k) * n[1] + v[2] * n[2]) > HURT * JOLT; });
  }
  /* 이대로 t초를 가면 다치는가. 같은 몸을 앞서 움직여 본다. 물리 한 걸음마다 물으면 한 번에 PACE 걸음씩만 앞서가고, 다 가 보면 지금 몸에서 다시 시작한다 */
  doomed(t, I, wind) {
    if (this.over) return true; if (!this.closing(t)) { this.left = 0; return this.fear = false; } const p = this.twin ||= new Player(this.g);
    if (!this.left) { p.g = this.g; copy(this.f, p.f); p.over = null; p.air = this.air; p.limit = this.limit; this.left = Math.round(t / DT); }
    for (let i = 0; i < PACE && this.left; i++) { p.step(I, wind); this.left--; if (p.over) { this.left = 0; return this.fear = true; } } if (!this.left) this.fear = false; return this.fear;
  }
}
function copy(a, b, keep) { for (const k of Object.keys(a)) { const v = a[k]; if (keep?.has(k)) continue; if (v === null || typeof v !== 'object') b[k] = v; else if (ArrayBuffer.isView(v)) { if (b[k]) b[k].set(v); else b[k] = v.slice(); } else if (Array.isArray(v)) b[k] = v.map(x => Array.isArray(x) ? [...x] : x); else { b[k] ||= {}; copy(v, b[k], keep); } } }
/* 갓 만든 몸과, 새로 시작해도 그대로 두는 것: 입은 옷과 채운 장비 */ const BLANK = new Flight(), KEEP = new Set(['belt', 'suit', 'cut', 'g']);
/* 화면 속도와 상관없이 같은 간격으로 나눠 돌린다. 남은 시간은 다음에 쓴다 */
export class Clock { constructor() { this.rest = 0; } run(dt, step) { this.rest += min(dt, .1); let n = 0; while (this.rest >= DT - 1e-9) { step(); this.rest -= DT; n++; } return n; } get part() { return this.rest / DT; } }
export { DT, idle };
