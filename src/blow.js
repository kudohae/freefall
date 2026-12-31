/* 바람은 화면과 따로 푼다. 받은 씨앗과 땅(H: 칸마다 잰 높이)으로 5초 간격의 장면을 차례로 만들어 보낸다 */
import { Flow, day, STEP } from './flow.js'; import { Ground } from './ground.js';
/* 바람이 자리를 잡도록 미리 이만큼(걸음) 불게 한다 */ export const WARM = 60;
export function open({ near, far, info, sun, seed, box, H, D = day(seed) }, on = () => {}) { const g = H ? null : new Ground(near, far, info), f = new Flow((x, z) => g.height(x, z), sun, D, box, H); for (let i = 0; i < WARM; i++) { f.step(STEP); on(i + 1); } return f; }
/* 부탁을 받는 쪽. 처음 두 장면이 나올 때까지는 푼 만큼을 함께 알린다 */
export function serve(post) { let f, n = -1; const all = WARM + 2, tell = i => { if (i < all) post([null, i / all]); }; return data => { if (data.seed !== undefined) f = open(data, tell); while (n < data.want) { if (++n) f.step(STEP); const s = f.shot(); post([n, s], [s.buffer]); if (!n) tell(WARM + 1); } }; }
if (typeof self !== 'undefined' && self.postMessage && typeof document === 'undefined') { const f = serve((m, own) => self.postMessage(m, own)); self.onmessage = e => f(e.data); }
