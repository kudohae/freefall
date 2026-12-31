/* 비와 눈과 구름이 몸에 하는 일. 옷은 부딪힌 물을 머금어 무거워지고, 맞는 바람에 마른다. 고글에는 물방울이 맺히고, 빨리 날면 바람이 쓸어 낸다 */
import { full, DIM } from './drops.js';
const { min, max, exp, hypot, sqrt } = Math;
/* 옷감 1m² 가 머금는 물(kg)과, 몸과 윙슈트의 겉넓이와 바람을 맞는 넓이(m²) */ const HOLD = .3, SKIN = [1.9, 2.6], FACE = [.55, .75];
/* 구름 방울은 가벼워서 몸을 비켜 흐른다. 부딪히는 몫 */ const MEET = .12;
/* 고글 1m² 를 다 덮는 물(kg) */ const FILM = .05;
export class Soak {
  /* water: 옷이 머금은 물(kg), lens: 고글이 물방울에 덮인 정도(0~1), patter: 1초에 몸 1m² 를 때리는 비(kg) */ water = 0; lens = 0; patter = 0; o = [0, 0, 0, 0];
  clear() { this.water = this.lens = this.patter = 0; }
  /* w: [가리는 정도 1/km, 비, 눈 g/m³, 볕], U: 맞는 바람(m/s), at: 그 자리의 { T 기온, p 기압 hPa, hum 습도 }, suit: 윙슈트를 입은 정도 */
  step(dt, w, U, { T, p, hum }, suit) {
    const rain = w[1] / 1000, snow = w[2] / 1000, cloud = max(0, w[0] - w[1] * DIM[3] - w[2] * DIM[2]) / DIM[0] / 1000, /* 가만히 있어도 비는 6m/s 로 떨어진다 */ v = hypot(U, 6), vs = hypot(U, 1.1), stick = min(1, max(0, (T + 3) / 3)), hit = rain * v + snow * vs * stick * .6 + cloud * U * MEET; this.patter = rain * v; const area = SKIN[0] + SKIN[1] * suit, face = FACE[0] + FACE[1] * suit, most = HOLD * area, full0 = this.water / most;
    /* 바람이 젖은 옷을 말린다. 열을 나르는 만큼 물도 나른다 */ const hc = 8 + 10 * sqrt(max(0, U)), dry = hc / 1005 * full(T, p) * max(0, 1 - hum) * area * min(1, full0 * 3); this.water = max(0, min(most, this.water + (hit * face * (1 - full0) - dry) * dt));
    /* 고글: 앞에서 맺히고, 바람의 힘이 방울이 붙은 힘을 넘으면 밀려난다 */ const strip = (U / 25) ** 2 * .9 + .012; this.lens = max(0, min(1, (this.lens + hit / FILM * (1 - this.lens) * dt) * exp(-strip * dt)));
  }
}
