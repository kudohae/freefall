/* 커리어: 관문을 순서대로 모두 지나 착지 원 안에 살아 내리는 데 걸린 시간. 발이 떨어질 때부터 다시 닿을 때까지 잰다. 물리는 건드리지 않는다 */
import { LEVELS } from './levels.js'; import { DT } from './flight.js';
export { LEVELS };
export class Run {
  constructor(n) { this.n = n; this.level = LEVELS[n]; this.reset(); }
  reset() { this.i = 0; this.t = 0; this.state = 'ready'; this.splits = []; this.track = []; this.k = 0; this.down = 0; }
  /* 한 걸음 뒤에 부른다. a: 옮기기 전 자리, p: 플레이어. 일어난 일을 준다 */
  step(a, p) {
    const f = p.f; if (this.state === 'ready') { if (!p.on && p.air > .25) { this.state = 'go'; this.t = p.air; return 'go'; } return null; } if (this.state !== 'go') return null;
    this.t += DT; if (p.over) { this.state = 'fail'; return 'fail'; } if (p.on && this.i === 0) { this.reset(); return null; }
    if (this.k++ % 6 === 0) this.track.push([f.x, f.R, f.q, ...(f.chute.out ? [f.chute.x, f.chute.R, [f.chute.fill, ...f.chute.brake]] : [])].map(m => Array.from(m, x => +x.toFixed(3))));
    /* 관문을 다 지났으면 내려앉는 일이 남았다. 닿고 반 초를 버티면 내린 것이다 */ if (this.i === this.level.gates.length) { if (!p.on) { this.down = 0; return null; } if (!this.down) { this.at = this.t; const { p: q } = this.level.land; this.miss = Math.hypot(f.x[0] - q[0], f.x[2] - q[2]) - this.level.land.r; } if ((this.down += DT) < .5) return null; this.t = this.at; if (this.miss > 0) { this.state = 'fail'; return 'wide'; } this.state = 'done'; return 'done'; }
    const g = this.level.gates[this.i], d = m => (m[0] - g.p[0]) * g.d[0] + (m[1] - g.p[1]) * g.d[1] + (m[2] - g.p[2]) * g.d[2], u = d(a), w = d(f.x); if (u > 0 || w <= 0) return null;
    const s = u / (u - w), r = Math.hypot(...[0, 1, 2].map(k => a[k] + (f.x[k] - a[k]) * s - g.p[k])), at = this.t - DT * (1 - s); if (r > 60 + g.r) return null; if (r > g.r) { this.state = 'fail'; this.miss = r - g.r; return 'miss'; }
    this.splits.push(at); return ++this.i < this.level.gates.length ? 'gate' : 'last';
  }
}
export const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
