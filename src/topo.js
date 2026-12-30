/* 지도에 깔 땅: 북서쪽에서 비춘 음영과 등고선. 맵 전체를 한 장 그려 두고, 확대한 자리는 화면이 끊기지 않게 조금씩 그려 다 되면 바꾼다 */
import { bands } from './survey.js';
const { floor, max, hypot, round } = Math; const GREY = 13;
export class Topo {
  constructor(height, half) { this.height = height; this.half = half; this.job = this.done = null; this.all = this.begin({ x: -half, z: -half, w: 2 * half, h: 2 * half }, 640, 640, 1, .1); while (!this.row(this.all)); this.finish(this.all, false); }
  begin(rect, w, h, k, s) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return { rect, w, h, k, s, c, g, im: g.createImageData(w, h), j: 0, up: null, marks: {} }; }
  line(o, j) { const { rect: r, w } = o, m = r.w / w, z = r.z + (j + .5) * r.h / o.h, E = new Float32Array(w + 1); for (let i = 0; i <= w; i++) E[i] = this.height(r.x + (i + .5) * m, z); return E; }
  /* 한 줄. 마지막 줄이면 참 */
  row(o) {
    const { w, h, im: { data: D }, k, rect: R } = o, m = R.w / w, z = R.z + o.j * R.h / h, /* 맵이 끝난 바깥은 비워 둔다 */ inside = i => Math.abs(z) < this.half && Math.abs(R.x + i * m) < this.half, [thin, bold] = bands(o.s), j = o.j++, E = o.up || this.line(o, j), F = this.line(o, j + 1); o.up = F;
    for (let i = 0; i < w; i++) { if (!inside(i)) continue; const e = E[i], a = (E[i + 1] - e) / m, b = (F[i] - e) / m, lit = max(0, (a * .5 + b * .5 + .7) / hypot(a, b, 1)), cross = v => { const f = floor(e / v); return f !== floor(E[i + 1] / v) || f !== floor(F[i] / v); }, big = cross(bold); let v = GREY + 5 + 80 * lit; if (big) v += (215 - v) * .6; else if (cross(thin)) v += (190 - v) * .22; const p = (j * w + i) * 4; D[p] = v * .92; D[p + 1] = v; D[p + 2] = v * 1.05; D[p + 3] = 255;
      if (big && !((i + j) % 5) && i > 50 * k && j > 24 * k && i < w - 50 * k && j < h - 24 * k) (o.marks[max(floor(e / bold), floor(E[i + 1] / bold), floor(F[i] / bold)) * bold] ||= []).push(i, j); }
    return o.j >= h;
  }
  finish(o, label = true) {
    const { g, k, marks } = o; g.putImageData(o.im, 0, 0); o.im = o.up = null; if (!label) return o; g.font = `600 ${17 * k}px "Pretendard Sub"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5 * k; g.lineJoin = 'round'; g.strokeStyle = '#1b2226'; g.fillStyle = '#cdd6da';
    const put = []; for (const l in marks) { const P = marks[l], n = P.length / 2; for (let t = 0, c = 0; t < 60 && c < 4; t++) { const q = (t * 7919) % n * 2, a = P[q], b = P[q + 1]; if (put.some(p => hypot(p[0] - a, p[1] - b) < 150 * k)) continue; put.push([a, b]); c++; g.strokeText(l, a, b); g.fillText(l, a, b); } } return o;
  }
  /* 지금 보이는 자리를 ms 동안만 그린다 */
  work(chart, k, ms) {
    const r = chart.rect, key = [r.x, r.z, r.w, k].map(v => v.toFixed(3)).join(); if (this.done?.key === key) return; if (this.job?.key !== key) { this.job = this.begin(r, round(chart.box.w * k), round(chart.box.h * k), k, chart.s); this.job.key = key; }
    const t = performance.now(); do if (this.row(this.job)) { this.done = this.finish(this.job); this.job = null; return; } while (performance.now() - t < ms);
  }
  draw(g, chart) { for (const o of [this.all, this.done]) { if (!o) continue; const { x, z, w, h } = o.rect, [a, b] = chart.spot(x, z); g.drawImage(o.c, a, b, w * chart.s, h * chart.s); } }
}
