/* 그날의 공기: 기온, 습도, 기압, 밀도. 몸이 타는 공기와 태블릿이 보여 주는 값이 모두 이 하나를 묻는다.
   골짜기 바닥의 기온과 습도만 씨앗에서 나오고 나머지는 법칙이다: 오를수록 식고(flow.js 의 안정된 정도), 수증기는 위로 갈수록 줄고, 햇볕에 데워지고 그늘에 식은 만큼은 바람을 푼 결과에서 온다 */
import { column, vapor, thick } from './body.js'; import { COOL, dice } from './flow.js';
const { exp, log, min, max } = Math; /* 수증기가 1/e 로 줄어드는 높이(m). 하늘이 맑으므로 어느 높이에서도 CLEAR 보다 축축하지 않다 */ const WET = 2200, CLEAR = .92, TOP = 4500;
export class Weather {
  /* sky: 브리핑에서 고른 하늘(almanac.js). 있으면 기온과 수증기를 거기에 묻고, 없으면 씨앗에서 뽑는다 */
  constructor(seed, base, air = null, sky = null) { if (sky) this.under(sky); const r = dice(seed ^ 0x77a1); this.base = base; this.air = air; this.t0 = 8 + 15 * r(); this.e0 = (.35 + .45 * r()) * vapor(this.t0); let most = 0; for (let h = 0; h <= TOP; h += 100) most = max(most, this.moist(base + h) / vapor(this.calm(base + h))); if (most > CLEAR) this.e0 *= CLEAR / most; this.press ||= column(y => this.calm(y), y => this.moist(y), base); }
  /* 고른 하늘로 갈아 쓴다. 불던 바람은 그대로다 */ under(sky) { this.calm = sky.temp; this.moist = sky.moist; /* 그날의 기온에서 나온 기압 */ this.press = sky.press; }
  /* 햇볕을 셈하지 않은 기온 */ calm(y) { return this.t0 - COOL * (y - this.base); }
  /* 수증기의 압력 */ moist(y) { return this.e0 * exp(-(y - this.base) / WET); }
  temp(x, y, z) { return this.calm(y) + (this.air ? this.air.warm(x, y, z) : 0); }
  rho(x, y, z) { const T = this.temp(x, y, z); return thick(this.press(y), T, min(this.moist(y), vapor(T))); }
  at(x, y, z) { const temp = this.temp(x, y, z), p = this.press(y), e = min(this.moist(y), vapor(temp)), g = log(e / 6.112), rho = thick(p, temp, e); return { temp, hum: e / vapor(temp), dew: 243.5 * g / (17.67 - g), press: p, rho, /* 표준 공기라면 이 밀도가 되는 높이 */ like: (1 - (rho / 1.225) ** (1 / 4.2559)) / 2.2558e-5 }; }
}
