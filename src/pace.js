/* 자동 화질. 그림카드가 한 장에 쓴 시간을 재서, 넘치면 곧바로 덜어 내고 여유가 이어지면 천천히 되돌린다. CPU 탓에 느린 것은 그림을 줄여도 빨라지지 않으므로 건드리지 않는다.
   덜어 내는 것은 그림뿐이다. 물리와 날씨는 어느 컴퓨터에서나 같다 */
const { min, max, ceil } = Math;
/* 한 장에 이보다(ms) 오래 걸리면 넘친 것이고, 이보다 짧게 걸리면 여유다 */ export const TOP = 12, ROOM = 8;
/* 넘친 장이 이만큼 이어지면 덜어 내고, 여유가 이만큼(장) 이어지면 한 칸 되돌린다. 되돌린 뒤 다시 넘치면 그다음에는 두 배 오래 지켜본다 */ const HOT = 3, CALM = 360, NOTCH = .125, /* 덜어 낸 것이 잰 값에 나타날 때까지 */ LATE = 12;
export class Pace {
  constructor() { this.off = 0; this.hot = this.cool = this.wait = this.sum = 0; this.need = CALM; this.up = false; }
  /* ms: 그림카드가 이번 장에 쓴 시간. 덜어 낸 정도(0~1)가 바뀌면 true */
  step(ms) {
    if (this.wait > 0) { this.wait--; return false; } if (ms > TOP) { this.cool = this.sum = 0; if (++this.hot < HOT || this.off >= 1) return false; /* 많이 넘칠수록 크게 덜어 낸다 */ this.off = min(1, this.off + NOTCH * min(4, ceil((ms / TOP - 1) * 4))); this.hot = 0; this.wait = LATE; if (this.up) this.need = min(CALM * 16, this.need * 2); this.up = false; return true; }
    this.hot = 0; if (!this.off) return false; this.sum += ms; if (++this.cool < this.need) return false; const mean = this.sum / this.cool; this.cool = this.sum = 0; if (mean > ROOM) return false; this.off = max(0, this.off - NOTCH); this.wait = LATE; this.up = true; return true;
  }
}
/* 눈에 덜 띄는 것부터: 구름의 섬세함, 눈송이와 빗방울의 수, 해상도, 입체 나무의 거리. off 를 넷으로 나누어 차례로 줄인다 */
export const trim = off => { const part = (i, low) => 1 - (1 - low) * min(1, max(0, off * 4 - i)); return { fine: part(0, .4), flakes: part(1, .3), scale: Math.round(part(2, .6) * 10) / 10, wood: part(3, .4) }; };
/* 그림카드의 시간을 잰다. 값은 몇 장 뒤에 온다. 잴 수 없는 브라우저에서는, CPU 가 놀았는데도 늦은 장을 그림카드가 늦은 것으로 본다 */
export class Timer {
  constructor(gl) { this.g = gl.getContext(); this.x = this.g.getExtension('EXT_disjoint_timer_query_webgl2'); this.free = []; this.sent = []; this.on = null; }
  start() { const { g, x } = this; if (!x || this.on || this.sent.length > 8) return; this.on = this.free.pop() || g.createQuery(); g.beginQuery(x.TIME_ELAPSED_EXT, this.on); }
  stop() { if (!this.on) return; this.g.endQuery(this.x.TIME_ELAPSED_EXT); this.sent.push(this.on); this.on = null; }
  /* 나온 값(ms)들. dt: 앞 장부터 걸린 시간(초), busy: CPU 가 일한 시간(ms) */
  read(dt, busy) { const { g, x } = this; if (!x) return [dt * 1e3 > TOP && busy < dt * 600 ? dt * 1e3 : 0]; const out = []; while (this.sent.length && g.getQueryParameter(this.sent[0], g.QUERY_RESULT_AVAILABLE)) { const q = this.sent.shift(); if (!g.getParameter(x.GPU_DISJOINT_EXT)) out.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6); this.free.push(q); } return out; }
}
