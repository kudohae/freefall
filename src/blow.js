/* 바람은 화면과 따로 푼다. 받은 씨앗과 땅(H: 칸마다 잰 높이)으로 5초 간격의 장면을 차례로 만들어 보낸다 */
import { Flow, Mould, day, STEP } from './flow.js'; import { Ground } from './ground.js';
/* 바람이 자리를 잡도록 미리 이만큼(걸음) 불게 한다 */ export const WARM = 60;
export function open({ near, far, info, sun, seed, box, H, D = day(seed), mould }, on = () => {}) { const g = H || mould ? null : new Ground(near, far, info), f = new Flow((x, z) => g.height(x, z), sun, D, box, H, mould); for (let i = 0; i < WARM; i++) { f.step(STEP); on(i + 1); } return f; }
/* 어림한 바람: 두 배 성긴 칸을 큰 걸음(초)으로 같은 시간만큼 불게 한다. 0.13초쯤 걸린다. 앞의 바람에서 이어 불게 하면 더 빠를 것 같지만 진짜 바람과 달라진다(상관 0.8 이 0.5 로) */ const LONG = 15;
/* 부탁을 받는 쪽. 보내는 것: [장면 번호, 장면, id], 처음 두 장면이 나올 때까지는 푼 만큼 [null, 0~1, id], 어림한 장면 ['draft', 장면, id].
   한 산에 일꾼 하나다. 날씨가 바뀌면(seed 가 든 부탁) 풀던 것을 버리고 새로 푼다. 산의 모양은 다시 만들지 않는다.
   draft 를 바라면 어림한 바람부터 보낸다. 어림하는 동안 온 새 부탁은 그것을 마친 뒤에 듣는다. 그래야 슬라이더를 끄는 동안에도 바람이 계속 나온다
   soon(f): 그 사이에 온 부탁을 들은 뒤 이어서 한다 */
export function serve(post, soon = f => f()) {
  let land = null, fine = null, rough = null, job = null, id, want = 0, busy = false; const all = WARM + 2;
  function* work({ id, seed, D = day(seed), sun, draft }) {
    const say = (n, s) => post([n, s, id], s.buffer ? [s.buffer] : []);
    if (draft) { rough ||= new Mould(land.H, land.box, 2); const f = new Flow(null, sun, D, land.box, null, rough); for (let i = 0; i < WARM * STEP / LONG; i++) f.step(LONG); say('draft', f.shot()); yield; }
    fine ||= new Mould(land.H, land.box); yield; const f = new Flow(null, sun, D, land.box, null, fine); yield; for (let i = 0; i < WARM; i++) { f.step(STEP); say(null, (i + 1) / all); yield; }
    for (let n = -1; ;) { while (n < want) { if (++n) f.step(STEP); say(n, f.shot()); if (!n) say(null, (WARM + 1) / all); yield; } busy = false; yield; }
  }
  const take = o => { id = o.id; job = work(o); }, run = () => { while (busy) { job.next(); if (busy && soon.later) { soon(run); return; } } };
  return o => { if (o.H) { land = o; fine = rough = null; } if (o.seed !== undefined) take(o); else if (o.id !== id) return; want = o.want; if (busy) return; busy = true; run(); };
}
if (typeof self !== 'undefined' && self.postMessage && typeof document === 'undefined') { const c = new MessageChannel(), soon = f => { c.port1.onmessage = f; c.port2.postMessage(0); }; soon.later = true; const f = serve((m, own) => self.postMessage(m, own), soon); self.onmessage = e => f(e.data); }
