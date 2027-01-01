/* 잎이 나고 지는 때. 날짜를 정해 두지 않고 그 높이의 평년 기온에서 얻는다. 높은 데일수록 늦게 나고 일찍 지므로, 어느 날이든 "이 높이보다 위의 나무는 잎이 없다"는 높이 하나면 된다
   새잎: 5도가 넘는 만큼을 1월부터 날마다 더해 BUD 를 넘으면 난다. 낙엽: 여름이 지나 하루 평균이 FALL 도 아래로 내려가면 진다. 두 값은 800m 에서 5월 초와 11월 초가 되게 맞췄다
   고른 날의 기온(dT)은 넣지 않는다. 잎은 하루의 더위가 아니라 지나온 철을 따른다. 단풍과 새잎의 빛깔은 없다 */
import { usual, lapse } from './almanac.js'; import { BROAD, BARE, toss } from './grove.js'; const BUD = 90, FALL = 6, /* 한 산비탈에서 나무마다 이르고 늦은 정도. 여드레쯤을 높이로 바꾼 것(m) */ EARLY = 230;
const bare = (s, n, y) => { const T = d => usual(s, d) - lapse(s, d) * (y - s.z) / 1000; if (n > 200) return T(n) < FALL; let sum = 0; for (let d = 1; d <= n; d++) sum += Math.max(0, T(d) - 5); return sum < BUD; };
/* n: 올해 며칠째 → 잎이 없는 데가 시작하는 해발(m) */ export function leafless(s, n) { let a = -500, b = 5000; if (bare(s, n, a)) return -1e5; if (!bare(s, n, b)) return 1e5; for (let i = 0; i < 12; i++) { const y = (a + b) / 2; if (bare(s, n, y)) b = y; else a = y; } return b; }
/* 넓은잎나무의 종류를 잎이 있고 없음에 맞춘다. 날이 바뀔 때 한 번이면 되고, 그리고 부딪히는 데에는 드는 것이 없다. 바뀐 것이 있으면 true */
export function shed(G, line) { if (G.line === line) return false; G.line = line; const { T } = G; let any = false; for (let i = 0, k = 0; i < T.length; i += 4, k++) { const v = T[i + 3]; if (v < BROAD * 64) continue; const h = v % 64, to = (T[i + 1] + (toss(k, 5, 77) - .5) * 2 * EARLY > line ? BARE : BROAD) * 64 + h; if (to !== v) { T[i + 3] = to; any = true; } } return any; }
