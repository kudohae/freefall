/* 강습 화면. 배움(lesson.js)이 정한 것을 그리기만 한다. 누를 것은 글이 아니라 그림이고, 그림은 몸 곁에 붙는다 */
import * as T from 'three'; import { write as text } from './words.js';
const { min, max, abs, sin, cos } = Math, NS = 'http://www.w3.org/2000/svg', P = new T.Vector3(), clamp = (x, a, b) => min(b, max(a, x));
const svg = (t, a = {}, ...c) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); e.append(...c); return e; }, put = (e, o) => { for (const k in o) if (e['_' + k] !== o[k]) e.setAttribute(k, e['_' + k] = o[k]); };
const div = (id, ...c) => { const e = document.createElement('div'); e.id = id; e.append(...c); return e; }, replay = e => { e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); };
/* 그림은 가운데가 원점이고 높이가 42쯤이다 */
const chev = d => svg('path', { class: d < 0 ? 'nudge up' : 'nudge', d: `M-7 ${29 * d} l7 ${7 * d} l7 ${-7 * d}` });
function mouse(t) {
  const g = svg('g', { class: 'mouse' }, svg('rect', { class: 'shell', x: -14, y: -21, width: 28, height: 42, rx: 14 })), W = t.includes('W');
  for (const [k, s] of [['L', -1], ['R', 1]]) if (t.includes(k)) g.append(svg('path', { class: 'on', d: `M${1.5 * s} -21 v18 h${12.5 * s} v-4 a14 14 0 0 ${s < 0 ? 1 : 0} ${-12.5 * s} -14z` }));
  g.append(svg('rect', { class: W ? 'on' : 'off2', x: W ? -3.6 : -1.6, y: -15, width: W ? 7.2 : 3.2, height: W ? 13 : 9, rx: W ? 3.6 : 1.6 })); if (/[~↑]/.test(t)) g.append(chev(-1)); if (/[~↓]/.test(t)) g.append(chev(1)); g.wide = 32; return g;
}
function cap(t) { const wide = max(34, 15 * t.length + (t.length > 1 ? 4 : 19)), label = svg('text', { y: 7 }); label.textContent = t; const g = svg('g', { class: 'cap' }, svg('rect', { x: -wide / 2, y: -17, width: wide, height: 34, rx: 8 }), label); g.wide = wide + 4; return g; }
const icon = t => t[0] === '@' ? mouse(t) : cap(t);
/* 글줄 안에 넣는 그림 */ export const inline = t => { const g = icon(t), up = /[~↑↓]/.test(t) ? 38 : 23; return svg('svg', { class: 'icon', viewBox: `${-g.wide / 2} ${-up} ${g.wide} ${up * 2}`, style: `width:${g.wide / 29}em;height:${up * 2 / 29}em` }, g); };
/* 여러 그림을 옆으로 늘어놓은 한 덩이 */
const row = (list, ends) => { const g = svg('g'), all = list.map(icon), sum = all.reduce((s, e) => s + e.wide + 6, -6); let x = ends ? -all.at(-1).wide / 2 - (sum - all.at(-1).wide) : -sum / 2; all.forEach(e => { e.setAttribute('transform', `translate(${x + e.wide / 2} 0)`); x += e.wide + 6; g.append(e); }); return g; };
/* 바닥에 놓이는 키의 자리 [앞, 오른쪽](m) */ const FLOOR = { W: [1.3, 0], S: [-.42, 0], A: [.1, -.95], D: [.1, .95], Shift: [.1, -1.15] };
const CODE = { Shift: ['ShiftLeft', 'ShiftRight'], Space: ['Space'] };
export class Coach {
  constructor(root) {
    this.root = root; this.art = svg('svg', { id: 'art' }); this.edge = div('edge'); this.icons = div('icons'); this.say = document.createElement('b'); this.why = document.createElement('p'); this.line = div('line', this.icons, this.say, this.why); this.open = div('open', document.createElement('b'), document.createElement('span')); this.gain = div('gain', document.createElement('b'), document.createElement('span')); this.skip = div('skip', inline('Enter'), '넘기기');
    root.append(this.art, this.edge, this.line, this.open, this.gain, this.skip); this.step = this.part = null;
  }
  hide() { this.step = this.part = null; this.root.classList.add('off'); }
  begin(L, canopy) {
    const s = this.step = L.step; this.root.classList.remove('off'); /* 글은 비어 있는 쪽에 놓는다. 머리 위에 천이 있으면 아래다 */ this.root.classList.toggle('under', canopy); this.drawn = ''; replay(this.line); this.art.replaceChildren(); this.skip.classList.toggle('off', !!s.end);
    this.bars = (s.bars || []).map(b => { const o = { side: b.side === 'left' ? -1 : 1, keys: b.icon, back: svg('path', { class: 'back' }), way: svg('path', { class: 'way' }), fill: svg('path', { class: 'fill' }), ends: b.to === undefined ? [svg('circle', { class: 'end' }), svg('circle', { class: 'end' })] : [svg('circle', { class: 'end' })], hand: row(b.icon, true) }; o.g = svg('g', { class: 'track' }, o.back, o.way, o.fill, ...o.ends, o.hand); this.art.append(o.g); return o; });
    this.spots = s.on ? s.on === 'floor' ? s.keys.map((k, i) => ({ g: svg('g', { class: 'spot' }, icon(k)), key: k, at: [i] })) : [{ g: svg('g', { class: 'spot' }, row(s.icons)), key: null, at: s.keys.map((_, i) => i) }] : []; this.art.append(...this.spots.map(o => o.g));
    const all = L.parts; this.edge.replaceChildren(...all.map(([, n, k]) => { const i = document.createElement('i'); i.style.flex = n; i.style.setProperty('--p', k / n); return i; }));
    if (s.part !== this.part) { this.part = s.part; text(this.open.firstChild, s.part); text(this.open.lastChild, s.about || ''); replay(this.open); }
  }
  /* 몸의 자리를 화면으로 */
  out(x, y, z, m) { P.set(x, y, z); if (m) P.applyMatrix4(m); P.project(this.cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; }
  /* x: 무게중심, foot: 발바닥의 높이, body: 몸 좌표를 세계로, f: 토막들의 자리 */
  draw(L, { cam, x, foot, body, f, key, held, yaw, canopy }) {
    if (!L) { if (this.step) this.hide(); return; } if (L.step !== this.step) this.begin(L, canopy); this.cam = cam; const s = this.step, H = innerHeight, size = H / 720, down = k => (CODE[k] || ['Key' + k]).some(c => key.has(c));
    if (this.drawn !== L.icons.join()) { this.drawn = L.icons.join(); this.icons.replaceChildren(...L.icons.map(inline)); }
    text(this.say, L.say); text(this.why, L.why); this.gain.classList.toggle('off', !L.note); if (L.note) { text(this.gain.firstChild, L.note.v); text(this.gain.lastChild, `하강 속도 ${L.note.d}`); }
    const c = this.out(...x), tall = abs(c[1] - this.out(x[0], x[1] + 1, x[2])[1]), high = clamp(tall * 1.8, H * .3, H * .42), low = clamp(c[1] + high / 2, 0, H * .92);
    this.bars.forEach((o, i) => { const b = L.bars[i], wait = !b || b.at === null || s.soon && L.high > 30; put(o.g, { style: wait ? 'display:none' : '' }); if (wait) return; const X = (c[0] + o.side * max(tall * 1.2, H * .17)).toFixed(1), y = t => (low - high * t).toFixed(1), line = `M${X} ${y(0)}V${y(1)}`;
      put(o.back, { d: line }); put(o.way, { d: line }); put(o.fill, { d: `M${X} ${y(b.lo)}V${y(max(b.lo + .001, b.hi))}` }); o.ends.forEach((e, n) => { const at = o.ends.length > 1 ? n : b.to, met = o.ends.length > 1 ? n ? b.hi > .97 : b.lo < .03 : b.done; put(e, { cx: X, cy: y(at), r: met ? 8 : 6, class: met ? 'end met' : 'end' }); });
      const hot = o.keys.every(k => k === '@W~' ? true : k[0] === '@' ? held.has(k[1] === 'L' ? 'LH' : 'RH') : down(k)) && (o.keys[0] !== '@W~' || b.hi - b.lo > .02); put(o.hand, { transform: `translate(${X} ${y(b.at)}) scale(${(size * (hot ? 1.12 : 1)).toFixed(3)})` }); put(o.g, { class: 'track' + (hot ? ' hot' : '') + (b.done ? ' done' : '') }); });
    for (const o of this.spots) { put(o.g, { class: 'spot' + (o.key && down(o.key) || !o.key && s.keys.some(down) ? ' hot' : '') + (o.at.every(i => L.lit[i]) ? ' done' : '') });
      if (s.on === 'floor') { /* 바닥에 눕힌다. 1m 를 76칸으로 본다 */ const F = [-sin(yaw), -cos(yaw)], R = [cos(yaw), -sin(yaw)], q = (a, r) => this.out(x[0] + F[0] * a + R[0] * r, foot + .02, x[2] + F[1] * a + R[1] * r), [a, r] = FLOOR[o.key], m = q(a, r), u = q(a, r + .05), v = q(a - .05, r), k = 1 / .05 / 76; put(o.g, { transform: `matrix(${[(u[0] - m[0]) * k, (u[1] - m[1]) * k, (v[0] - m[0]) * k, (v[1] - m[1]) * k, m[0], m[1]].map(n => n.toFixed(3))})` }); }
      else { const [X, Y] = s.on === 'feet' ? this.out(x[0], foot, x[2]) : s.on === 'head' ? this.out(f.b[0], f.b[1] + .1, f.b[2], body) : this.out(0, .05, .1, body); put(o.g, { transform: `translate(${X.toFixed(1)} ${(Y + { feet: 14, head: -46, chest: 78 }[s.on] * size).toFixed(1)}) scale(${size.toFixed(3)})` }); } }
  }
}
