/* 올라온 비행이 말이 되는지 본다. 비행 시간, 속도, 거리, 길은 보낸 사람의 말을 믿지 않고 녹화에서 다시 잰다.
   스릴 점수는 산의 겉면이 있어야 셀 수 있어 여기서는 다시 재지 못한다. 최소 이격도 그렇다 */
import { HZ, WIDE, FINE } from './parcel.js';
const { hypot, min, max, round } = Math, G = 9.81;
/* 사람이 낼 수 없는 빠르기(m/s). 머리로 내리꽂아도 이만큼은 못 간다 */ const FASTEST = 150, /* 이보다 짧은 것은 비행이 아니다(초) */ LEAST = 2, /* 땅에서 뛸 때 발이 떨어지는 빠르기의 한도 */ RUN = 12;
export function judge(f, { n, P, Q }) {
  const no = why => ({ why }), at = (i, k) => P[i * WIDE + k], gap = (i, j) => hypot(at(i, 0) - at(j, 0), at(i, 1) - at(j, 1), at(i, 2) - at(j, 2)), out = i => Q[i * FINE + FINE - 1] & 1, a = round(f.off * HZ); let b = -1; for (let i = 0; i < n; i++) if (out(i)) { b = i; break; }
  if (b < 0) return no('낙하산 없음'); if (b - a < LEAST * HZ) return no('너무 짧음');
  for (let i = 0; i < n * WIDE; i++) if (!(P[i] > -12000 && P[i] < 12000)) return no('맵 밖'); for (let i = 1; i < n; i++) if (gap(i, i - 1) * HZ > FASTEST) return no('너무 빠름');
  /* 발이 떨어졌다는 때부터 정말 떨어지는가. 서 있던 시간을 비행으로 치지 못한다 */ if (at(a, 1) - at(a + 2 * HZ, 1) < 6) return no('떨어지지 않음'); if (!f.high && a > 0 && gap(a, a - 1) * HZ > RUN) return no('땅에서 뛰지 않음');
  for (let i = a + 2 * HZ; i + 2 * HZ <= b; i += HZ / 2) if (gap(i, i + 2 * HZ) < 8) return no('날다가 멈춤');
  /* 저절로 힘이 솟지 않는가. 바람이 보태 줄 수 있는 만큼은 봐준다 */ const E = i => at(i, 1) + (gap(i, i - 1) * HZ) ** 2 / 2 / G, e = min(E(a + 1), E(a + 2)), W = f.set.speed; for (let i = a + 2; i < b; i++) if (E(i) - e > 60 + 14 * W + (1 + .3 * W) * (i - a) / HZ) return no('힘이 저절로 솟음');
  /* 내려섰는가 */ if (gap(n - 1, max(b, n - 1 - HZ / 2)) > 1) return no('내려서지 않음');
  let far = 0, fast = 0; for (let i = a + 1; i <= b; i++) { far += hypot(at(i, 0) - at(i - 1, 0), at(i, 2) - at(i - 1, 2)); fast = max(fast, gap(i, i - 1) * HZ); }
  const line = [], dot = i => line.push([0, 1, 2].map(k => +at(i, k).toFixed(1))); for (let i = 0; i < n; i += HZ) dot(i); if ((n - 1) % HZ) dot(n - 1);
  return { t: (b - a) / HZ, far, fast: fast * 3.6, ratio: far / max(1, at(a, 1) - at(b, 1)), off: a / HZ, line };
}
