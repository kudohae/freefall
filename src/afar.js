/* 그 자리에서 앞이 얼마나 멀리 보이는가(km). 눈에 보이는 것과 같은 공기를 읽는다: 산을 돌며 생긴 구름과 눈비(air.js), 그리고 축축한 공기의 먼지.
   앞으로 여러 갈래를 내다보아 가운데 것을 답한다. 까만 것의 윤곽이 2%만 남을 때까지를 보인다고 친다(ln 50 = 3.9) */
import { DIM } from './drops.js'; const { sin, cos, max } = Math; export const DIMMED = 3.9, END = 8000;
/* air: 그 산의 공기, land: 땅, at: [x, y, z], yaw: 보는 쪽, haze: 구름도 눈비도 없을 때 보이는 거리(km) */
export function afar(air, land, [x, y, z], yaw, haze) {
  const dust = DIMMED / haze, o = [0, 0, 0, 0], all = []; for (const turn of [-.7, -.35, 0, .35, .7]) for (const dip of [0, -.17, -.35]) { const a = yaw + turn, h = cos(dip), dx = -sin(a) * h, dz = -cos(a) * h, dy = sin(dip); let t = 0, d = 0;
    while (t < DIMMED && d < END) { const ds = max(20, d * .04), m = d + ds / 2, X = x + dx * m, Y = y + dy * m, Z = z + dz * m; /* 땅에 막히면 거기까지의 공기가 이어진다고 본다 */ if (d > 0 && Y < land.height(X, Z)) break; const k = (air.water(X, Y, Z, o)[0] + dust) * ds / 1000; if (t + k >= DIMMED) { d += ds * (DIMMED - t) / k; t = DIMMED; } else { t += k; d += ds; } }
    all.push(d / 1000 * DIMMED / t); }
  return all.sort((a, b) => a - b)[all.length >> 1];
}
/* 그 자리가 구름 속인가. 내리는 눈비가 가리는 몫은 뺀다 */ export const cloudy = (air, x, y, z) => { const [all, rain, snow] = air.water(x, y, z); return all - rain * DIM[3] - snow * DIM[2] > DIMMED; };
