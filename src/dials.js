/* 날씨의 "세부" 줄들. 날씨 탭과 수동 지정이 함께 쓴다. 무엇을 어디까지 고를 수 있는지는 plan.js 가 정한다 */
import { write } from './words.js';
const { min, max, abs, sign } = Math, clamp = (x, a, b) => min(b, max(a, x)), el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
export class Dials {
  /* plan(): 지금의 계획, change(): 바꾼 뒤에 부를 것 */ constructor(plan, change) { this.plan = plan; this.change = change; this.rows = plan().dials.map((d, i) => this.dial(d.name, i)); }
  draw() { this.plan().dials.forEach((d, i) => { const [a, b] = d.line, p = x => clamp((x - a) / (b - a), 0, 1) * 100, k = this.rows[i], l = k.querySelector('i'); l.style.left = p(d.can[0]) + '%'; l.style.right = 100 - p(d.can[1]) + '%'; k.querySelector('b').style.left = p(d.v) + '%'; write(k.querySelector('output'), d.say); k.classList.toggle('mute', !!d.off); }); }
  /* 세부의 한 항목. 줄을 끌거나, 항목 어디에서든 휠을 굴린다. Shift 를 누르면 크게 간다 */
  dial(name, i) {
    const bar = el('div', { className: 'bar' }, el('u'), el('i'), el('b')), go = e => { const r = bar.getBoundingClientRect(); this.plan().drag(i, (e.clientX - r.left) / r.width); this.change(); }, k = el('div', { className: 'dial' }, el('span', { textContent: name }), bar, el('output')); bar.onpointerdown = e => { bar.setPointerCapture(e.pointerId); bar.onpointermove = go; go(e); }; bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; };
    /* 매끄러운 터치패드는 모아서 한 칸으로 친다. Shift 를 누르면 브라우저가 휠을 옆으로 구른 것으로 바꿔 준다 */ let sum = 0; k.addEventListener('wheel', e => { e.preventDefault(); const d = -(e.deltaY || e.deltaX) * (e.deltaMode ? 33 : 1); sum = abs(d) >= 60 ? 60 * sign(d) : sum * d < 0 ? d : sum + d; if (abs(sum) < 60) return; this.plan().roll(i, sign(sum), e.shiftKey); sum = 0; this.change(); }, { passive: false }); return k;
  }
}
