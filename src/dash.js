/* 나는 동안 고글에 비치는 것. 장비 창(locker.js)에서 놓은 자리의 숫자와, 고글을 빌려 비추는 기록계의 선이다.
   모두 고글의 색(--ink) 한 가지로, 표시 영역 안에만 뜬다. 게임이 보여 주는 것(흰 글자)과 이것으로 갈린다 */
import { SPAN, LOG } from './gauge.js'; import { write } from './words.js'; import { VALUES, LINES, INKS, read } from './instruments.js';
const el = (t, c, ...kids) => { const e = document.createElement(t); e.className = c; e.append(...kids); return e; }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NS = 'http://www.w3.org/2000/svg', svg = t => document.createElementNS(NS, t), { sin, exp } = Math;
/* 고개를 돌릴 때 늦는 시간(초), 가장 멀리 밀리는 폭(--u), 하늘이 이보다 가리면 흐려진다 */ const LATE = .05, FAR = 1.2, THIN = .62;
/* 착륙 지점을 가리키는 화살 */ export const arrow = () => { const s = svg('svg'), p = svg('path'); s.setAttribute('viewBox', '-10 -10 20 20'); p.setAttribute('d', 'M0-9L7 8L0 4L-7 8Z'); s.append(p); return s; };
/* 고글의 값 하나. 왼쪽 절반에 놓은 것은 왼쪽, 나머지는 오른쪽으로 줄을 맞춘다 */
export function hud(k, [x, y], { name, size }, unit = 'var(--u)') { const [title, u] = VALUES[k], n = el('span', ''), a = k === 'goal' ? arrow() : null, e = el('div', 'hud', ...[name && el('small', '', title), a, n, name && u && el('em', '', u)].filter(Boolean)); e.style.fontSize = `calc(${unit}*${3.6 * size})`; seat(e, x, y); return { k, n, a, e }; }
export function seat(e, x, y) { e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; e.classList.toggle('right', x > .5); }
/* 기록계. 이름표를 단 가는 줄 아래에 선 셋이 나란하다 */
export function traces() { const rows = LINES.map(([k, n, , a, z, say]) => { const s = svg('svg'), p = svg('path'), b = el('b', ''), cell = el('div', '', el('small', '', n), b, s); s.setAttribute('viewBox', `0 0 ${SPAN * LOG} 100`); s.setAttribute('preserveAspectRatio', 'none'); s.append(p); return { k, a, z, say, p, b, cell }; }); return { rows, tag: el('header', '', '기록계', el('i', '')), cells: el('div', 'cells', ...rows.map(r => r.cell)) }; }
/* L: 0.05초마다의 값 */ export function trace({ a, z, say, p, b }, L) { const n = L.length; if (!n) return; let d = ''; for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${SPAN * LOG - n + i} ${(100 - clamp((L[i] - a) / (z - a), 0, 1) * 100).toFixed(1)}`; p.setAttribute('d', d); write(b, say(L[n - 1])); }
export class Dash {
  constructor(eye, rec) { this.eye = eye; this.rec = rec; this.box = eye.parentElement; this.huds = []; const t = traces(); this.rows = t.rows; rec.append(t.tag, t.cells); this.off = [0, 0]; this.was = null; this.t = 0; /* 신호가 약할 때 흐려진 만큼, 고른 밝기 */ this.glow = this.lum = 1; }
  /* 표시의 밝기. 진로 표식도 이 값을 따른다 */ get light() { return this.glow * this.lum; }
  /* 고른 대로 차린다. ink, lum: 고글의 색과 밝기 */ dress({ eye: e, rec: r }, { ink, lum } = e) {
    this.set = e; this.lum = lum; this.wait = 0; this.any = e.on && Object.keys(e.show).length > 0; /* 기록계는 제 화면이 없다. 고글을 끄면 함께 사라진다 */ this.lines = e.on && r.on && this.rows.some(o => r.show[o.k]); for (const o of this.rows) o.cell.classList.toggle('off', !r.show[o.k]);
    document.documentElement.style.setProperty('--ink', INKS[ink][1]); this.huds = Object.entries(e.show).map(([k, p]) => hud(k, p, e)); this.eye.replaceChildren(...this.huds.map(h => h.e));
  }
  /* 고개를 돌리면 표시가 조금 늦게 따라오고, 하늘이 가려 신호가 약하면 흐려진다. wide: 1라디안이 차지하는 화면 폭(px) */
  sway({ yaw, pitch }, open, wide, dt) { const w = this.was; this.was = [yaw, pitch]; if (dt > 0) { const u = Math.min(innerWidth / 100, innerHeight * .0178) * FAR, k = 1 - exp(-dt / .07), v = w ? [yaw - w[0], pitch - w[1]] : [0, 0]; this.t += dt; for (let i = 0; i < 2; i++) this.off[i] += (clamp(v[i] / dt * LATE * wide, -u, u) - this.off[i]) * k; const weak = clamp((THIN - open) / .25, 0, 1); this.glow += (1 - weak * (.4 + .22 * sin(this.t * 9) * sin(this.t * 23)) - this.glow) * k; } this.box.style.transform = `translate(${this.off[0].toFixed(1)}px,${this.off[1].toFixed(1)}px)`; this.box.style.opacity = this.light.toFixed(2); }
  /* from: 뛴 높이, goal: 착륙 지점, at: 지금 자리, look: 보는 쪽, open: 보이는 하늘의 몫, wide: 위와 같다 */
  draw(kit, on, { from, goal, at, look, open, wide }, dt) {
    const eye = on && this.any, rec = on && this.lines; this.eye.classList.toggle('off', !eye); this.rec.classList.toggle('off', !rec); this.sway(look, open, wide, dt);
    /* 고른 만큼만 자주 바꾼다 */ if (eye && (this.wait -= dt) <= 0) { this.wait = 1 / this.set.hz; const X = goal.x - at[0], Z = goal.z - at[2], [vx, , vz] = kit.fix.v; for (const { k, n, a } of this.huds) { write(n, read(k, kit.fix, kit.ratio, from, Math.hypot(X, Z))); /* 가는 쪽이 위다 */ if (a) a.firstChild.setAttribute('transform', `rotate(${((Math.atan2(X, -Z) - Math.atan2(vx, -vz)) * 180 / Math.PI).toFixed(0)})`); } }
    if (rec && this.mark !== kit.mark) { this.mark = kit.mark; for (const r of this.rows) if (!r.cell.classList.contains('off')) trace(r, kit.log[r.k]); }
  }
}
