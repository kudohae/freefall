/* 길을 따라가는 자동 비행. 사람과 똑같은 조작(시선, W, S)만 쓴다. [옆, 앞, 아래 또는 0(높이는 상관없음)] 을 차례로 지난다 */
import { Player, DT, idle } from '../src/player.js'; import { Thrill } from '../src/thrill.js'; import { RANGE } from '../src/range.js';
const { hypot, atan2 } = Math, TOP = 902;
export function pilot(n, spot, route, { open = 170, sec = 120 } = {}) {
  const s = RANGE.spots[spot], p = new Player(RANGE).wear(n).stand(s.x, s.z + 6, 0, s.y + 1), I = { ...idle(), pitch: -.3, fwd: 1, small: 1 }, T = new Thrill(), log = []; p.f.belt.zip.fill(1); let t = 0, off = 0, k = 0, calm = 0;
  for (let i = 0; i < sec / DT && !p.over; i++) { const { x, v } = p.f; if (!off && !p.on && p.air > .25) { off = 1; I.fwd = I.small = 0; }
    if (off) { t += DT; while (k < route.length - 1 && -x[2] > route[k][1] - 4) k++; const [X, F, d] = route[k], far = F + x[2], hv = hypot(v[0], v[2]); if (hv > 6 && far > 1) { const to = atan2(-(X - x[0]), far); I.yaw += Math.max(-.5 * DT, Math.min(.5 * DT, to - I.yaw)); }
      /* 닿을 때의 높이를 어림해 모자라면 S, 남으면 W */ I.fwd = 0; if (d && t > 8 && !p.f.chute.out) { const miss = TOP - x[1] - v[1] * far / Math.max(hv, 5) - d; I.fwd = miss > 8 ? -Math.min(1, miss / 25) : miss < -8 ? Math.min(1, -miss / 40) : 0; }
      if (!p.f.chute.out && x[1] < open) { p.handle(); } if (p.f.chute.out) { I.fwd = 0; if (x[1] < 12 && !p.on) I.fwd = -1; } if (p.on && hypot(...v) < 1.5 && (calm += DT) > 1) break; }
    p.step(I); if (off) { T.step(p.f, RANGE); if (i % 12 === 0) log.push([t, -x[2], TOP - x[1], x[0], T.d, T.now]); } }
  return { p, T, log, t, landed: calm > 1 };
}
/* 아찔한 순간(스릴이 1을 넘는 때, 곧 비켜날 시간이 모자란 때)들과 그 사이의 가장 긴 빈틈. 낙하산을 펴기 전까지 */
export function gaps(log, until) { const L = log.filter(l => l[2] < 902 - until), H = L.filter(l => l[5] > 1).map(l => l[0]); let gap = 0, at = 0; for (let i = 1; i < H.length; i++) if (H[i] - H[i - 1] > gap) { gap = H[i] - H[i - 1]; at = H[i - 1]; } return { first: H[0], gap, at, tail: L.at(-1)[0] - H.at(-1), hits: H.length }; }
