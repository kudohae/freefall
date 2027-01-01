/* 시간띠: 뛰기 전 며칠이 한 줄로 놓인다. 밤낮, 눈비가 온 동안, 그동안 쌓인 눈, 뛰는 때가 모두 같은 시간 위에 있다.
   띠를 끌면 뛰는 때가, 흰 손잡이를 끌면 눈비가 시작된 때가 바뀐다. 무엇이 되는지는 plan.js 가 정한다 */
import { clock, ago } from './plan.js'; import { write } from './words.js';
const { min, max, abs, sin, round, ceil, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
/* 띠에 담는 시간: 뛰기 전과 뒤(시간) */ const BACK = 78, FWD = 12, at = h => (h + BACK) / (BACK + FWD) * 100, GRAB = 4, DAYS = ['오늘', '어제', '그저께', '사흘 전', '나흘 전'], /* 눈이 이만큼(cm) 쌓이면 띠의 바닥부터 꼭대기까지 찬다 */ DEEP = 260, /* 띠의 높이는 4m, 그 안에서 눈에 드는 수, 눈을 뜨고 있는 동안(초) */ TALL = 4, MANY = 1500, OPEN = .022;
/* 조사까지 붙인 말 */ export const began = k => k === '비' ? '비가 시작된 때' : '눈이 시작된 때';
export class Band {
  /* root: 띠가 놓일 곳, plan(): 지금의 계획, set(고른 것), pile(): 뛰는 자리의 눈 { was 눈비가 오기 전, now 뛸 때 }(cm). 아직 모르면 null */
  constructor(root, { plan, set, pile }) {
    Object.assign(this, { root, plan, set, pile }); this.kind = ''; this.see = {}; this.dots = Array.from({ length: 3000 }, () => [Math.random(), Math.random(), Math.random()]); const two = c => { const e = el('div', { className: c }, el('div', {}, el('small'), el('b'), el('small'))); return [e, ...e.firstChild.children]; };
    root.append(this.sheet = el('canvas'), this.light = el('div', { className: 'light' }), this.days = el('div', { className: 'days' }), (this.beg = two('beg'))[0], (this.jump = two('at'))[0], this.dry = el('p', { className: 'dry', textContent: '눈비가 오지 않는 날씨' })); this.pen = this.sheet.getContext('2d'); this.hands();
  }
  hands() {
    const r = this.root, hour = e => { const b = r.getBoundingClientRect(); return (e.clientX - b.left) / b.width * (BACK + FWD) - BACK; }, near = h => this.kind && h < -.3 && abs(h + this.plan().w.hours) < GRAB; let hold = null;
    r.onpointerdown = e => { const h = hour(e); hold = near(h) ? 'beg' : { h, was: this.plan().now }; r.setPointerCapture(e.pointerId); r.classList.add('held'); }; r.onpointerup = r.onpointercancel = () => { hold = null; r.classList.remove('held'); };
    r.onpointermove = e => { const h = hour(e); if (!hold) { r.classList.toggle('near', near(h)); return; } if (hold === 'beg') { const hours = clamp(round(-h), 1, 72); if (hours !== this.plan().w.hours) this.set({ hours }); return; } const { D, now } = this.plan(), to = clamp(round((hold.was - h + hold.h) * 12) / 12, D.up, D.down); if (abs(to - now) > 1e-3) this.set({ part: null, h: to }); };
  }
  /* kind: 뛰는 자리에 오는 것(눈, 비, 진눈깨비, 없으면 빈 글) */
  draw(kind) {
    this.kind = kind; const { w, D, now, date } = this.plan(), stops = []; /* 낮은 밝고 밤은 어둡다. 해 질 무렵은 두 시간쯤에 걸쳐 바뀐다 */ for (let h = -BACK; h <= FWD; h += .5) { const t = ((now + h) % 24 + 24) % 24, l = clamp(min(t - D.up, D.down - t) / 1.5 + .5, 0, 1); stops.push(`rgba(255,255,255,${(.13 + .62 * l).toFixed(2)}) ${at(h).toFixed(2)}%`); } this.light.style.background = `linear-gradient(90deg,${stops})`;
    const marks = []; for (let d = 0; d < 4; d++) { const h = 12 - now - d * 24; if (at(h) > 2 && at(h) < 97) marks.push(el('span', { textContent: DAYS[d], style: `left:${at(h)}%` })); } this.days.replaceChildren(...marks);
    { const [e, a, b, c] = this.beg, t = now - w.hours, d = max(0, ceil(-t / 24 - 1e-9)); e.style.left = at(-w.hours) + '%'; e.hidden = !kind; e.classList.toggle('flip', w.hours > 54); write(a, began(kind)); write(b, `${DAYS[d]} ${clock(t + 24 * d)}`); write(c, ago(w.hours)); }
    { const [e, a, b, c] = this.jump; e.style.left = at(0) + '%'; write(a, '뛰는 때'); write(b, clock(Math.floor(now * 60 + 1e-6) / 60)); write(c, date); } this.dry.hidden = !!kind;
  }
  /* 한 장: 내리는 것과 쌓인 것. 북쪽을 보고 선 눈으로 그린다. 오른쪽이 동쪽이라 서풍이면 오른쪽으로 흩날리고, 북풍과 남풍은 곧게 떨어져 보인다.
     보이는 수는 내리는 양을 떨어지는 빠르기로 나눈 것이다. 그래서 눈은 빽빽하고 느리며 비는 성기고 빠르다. 기울기와 꼬리의 길이는 바람과 떨어지는 빠르기에서 나온다 */
  frame(dt) {
    const { sheet: s, pen: c, dots, kind, see } = this, q = min(devicePixelRatio, 2), W = round(s.clientWidth * q), H = round(s.clientHeight * q), P = this.plan(), { w } = P, X = h => at(h) / 100 * W, J = X(0), A = X(-w.hours); if (!W || !H) return; if (s.width !== W || s.height !== H) { s.width = W; s.height = H; } else c.clearRect(0, 0, W, H);
    /* 고른 것이 바뀌면 그리로 서서히 간다 */ const v = P.falling, to = { rain: v.rate * (1 - v.snow) / v.sink[0], snow: v.rate * v.snow / v.sink[1], rate: v.rate, vr: v.sink[0], vs: v.sink[1], side: -sin(w.dir * PI / 180) * w.speed }, k = see.rate === undefined ? 1 : 1 - Math.exp(-dt * 5); for (const i in to) see[i] = (see[i] ?? 0) + (to[i] - (see[i] ?? 0)) * k;
    if (kind) { const g = c.createLinearGradient(0, 0, 0, H), a = .34 * (1 - Math.exp(-1.6 * see.rate)); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, `rgba(255,255,255,${a * .2})`); c.fillStyle = g; c.fillRect(A, 0, J - A, H); c.globalAlpha = .4; c.fillRect(J, 0, W - J, H); c.globalAlpha = 1;
      c.save(); c.beginPath(); c.rect(A, 0, J - A, H); c.clip(); c.strokeStyle = '#fff'; c.lineCap = 'round'; const m = H / TALL, flakes = see.snow * MANY, all = min(dots.length, flakes + see.rain * MANY), part = all ? flakes / (flakes + see.rain * MANY) : 0;
      for (let t = 0; t < 2; t++) for (let z = 0; z < 3; z++) { const sink = t ? see.vs : see.vr, dx = see.side * m, dy = sink * m; c.beginPath(); for (let i = z; i < all; i += 3) { const f = dots[i]; if ((f[2] < part ? 1 : 0) !== t) continue; f[0] = (f[0] + dt * dx / W + 1) % 1; f[1] = (f[1] + dt * dy / H) % 1; const x = f[0] * W, y = f[1] * H; if (x < A - 20 || x > J + 20) continue; c.moveTo(x, y); c.lineTo(x - dx * OPEN, y - dy * OPEN - .01); } c.lineWidth = (t ? [1.5, 2.3, 3.2] : [.8, 1.1, 1.5])[z] * H / 175; c.globalAlpha = [.45, .65, .9][z]; c.stroke(); } c.restore(); }
    /* 쌓인 눈: 눈비가 오는 동안 처음 두께에서 뛸 때의 두께로 간다. 그 사이는 고르게 늘었다고 본다. 다 풀리기 전에는 그리지 않는다 */ const p = this.pile(); see.lit = p ? min(1, (see.lit || 0) + dt * 3) : 0; if (p && max(p.was, p.now) >= 1) { const y = d => H * (1 - min(.62, d / DEEP)), was = kind ? p.was : p.now, rise = kind ? (p.now - was) / w.hours : 0; c.fillStyle = '#dfe8f2'; for (const [a, b, pts] of [[0, J, [[0, was], [A, was], [J, p.now]]], [J, W, [[J, p.now], [W, p.now + rise * FWD]]]]) { c.globalAlpha = (a ? .3 : .9) * see.lit; c.beginPath(); c.moveTo(a, H); for (const [x, d] of pts) c.lineTo(x, y(d)); c.lineTo(b, H); c.fill(); } } c.globalAlpha = 1;
  }
}
