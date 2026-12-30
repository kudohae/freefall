/* 계기가 잰 값을 보여 주는 두 장비. 고글 화면은 숫자 셋, 기록계는 선 셋이다. 눈금의 끝은 늘 같아서 선의 높이가 곧 값이다 */
import { SPAN, LOG } from './gauge.js'; import { write } from './words.js';
const el = (t, c, ...kids) => { const e = document.createElement(t); e.className = c; e.append(...kids); return e; }, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NS = 'http://www.w3.org/2000/svg';
/* [이름, 열쇠, 맨 아래, 맨 위, 읽는 법] */ const ROWS = [['힘', 'g', 0, 5, v => v.toFixed(1) + 'G'], ['속도', 'speed', 0, 300, v => Math.round(v) + ''], ['각도', 'angle', -90, 30, v => Math.round(v) + '°']];
export class Dash {
  constructor(eye, rec) {
    this.eye = eye; this.rec = rec; this.nums = ['속도', '활공비', '고도'].map(n => { const b = el('b', ''); eye.append(el('small', '', n), b); return b; });
    this.rows = ROWS.map(([n, k, a, z, say]) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), b = el('b', ''); s.setAttribute('viewBox', `0 0 ${SPAN * LOG} 100`); s.setAttribute('preserveAspectRatio', 'none'); s.append(p); rec.append(el('small', '', n), s, b); return { k, a, z, say, p, b }; });
  }
  draw(kit, eye, rec) {
    this.eye.classList.toggle('off', !eye); this.rec.classList.toggle('off', !rec); if (eye && this.fix !== kit.fix) { this.fix = kit.fix; const { speed, alt } = kit.fix, r = kit.ratio; [Math.round(speed * 3.6), r === null ? '–' : Math.min(r, 9.9).toFixed(1), Math.round(alt)].forEach((s, i) => write(this.nums[i], s)); }
    if (rec && this.mark !== kit.mark) { this.mark = kit.mark; for (const { k, a, z, say, p, b } of this.rows) { const L = kit.log[k], n = L.length; if (!n) continue; let d = ''; for (let i = 0; i < n; i++) d += `${i ? 'L' : 'M'}${SPAN * LOG - n + i} ${(100 - clamp((L[i] - a) / (z - a), 0, 1) * 100).toFixed(1)}`; p.setAttribute('d', d); write(b, say(L[n - 1])); } }
  }
}
