/* 그날의 하늘. 고르는 것은 원인(날짜, 시각, 기온, 수증기, 상공풍, 감률)뿐이고 해의 자리와 나머지 날씨는 여기서 나온다. 브리핑이 보여 주는 값과 몸이 타는 공기가 모두 이 하나다.
   평년값은 어림이다. 관측 자료를 구하면 바꾼다 */
import { press, column, vapor, thick } from './body.js'; import { layer } from './flow.js'; import { column as rise } from './drops.js';
const { sin, cos, tan, asin, atan2, exp, log, min, max, sqrt, PI, round, floor } = Math, R = PI / 180, clamp = (x, a, b) => min(b, max(a, x));
/* z: 평년값을 잰 높이, year: 연평균, half: 여름과 겨울 차이의 절반, swing: 맑은 날 낮과 밤의 차이, rain: 한겨울과 한여름에 전선이 지나는 날의 몫 */
export const SITES = { lauterbrunnen: { lat: 46.56, lon: 7.91, zone: 'Europe/Zurich', z: 800, year: 8.2, half: 9, swing: 10, rain: [.42, .46] }, walensee: { lat: 47.14, lon: 9.2, zone: 'Europe/Zurich', z: 420, year: 10.2, half: 9.3, swing: 9, rain: [.42, .46] }, chamonix: { lat: 45.9, lon: 6.87, zone: 'Europe/Paris', z: 1040, year: 7.3, half: 9.2, swing: 12, rain: [.42, .4] }, yosemite: { lat: 37.74, lon: -119.57, zone: 'America/Los_Angeles', z: 1200, year: 12.3, half: 9, swing: 17, rain: [.36, .02] } };
/* 그 나라 시계가 세계시보다 앞선 시간. 서머타임까지 */ const offs = {}; const off = (zone, ms) => { const k = zone + floor(ms / 864e5); return offs[k] ??= (() => { const p = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map(x => [x.type, +x.value])); return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms) / 36e5; })(); };
export const YEAR = 2026, dateOf = n => new Date(Date.UTC(YEAR, 0, n));
/* 해의 자리. n: 올해 며칠째, h: 그곳 시계. az: 북에서 시계 방향, el: 높이(도) */
export function sun(s, n, h) {
  const noon = Date.UTC(YEAR, 0, n, 12), o = off(s.zone, noon), t = (Date.UTC(YEAR, 0, n) + (h - o) * 36e5 - Date.UTC(2000, 0, 1, 12)) / 864e5, g = (357.529 + .98560028 * t) * R, q = 280.459 + .98564736 * t, L = (q + 1.915 * sin(g) + .02 * sin(2 * g)) * R, e = (23.439 - 3.6e-7 * t) * R, ra = atan2(cos(e) * sin(L), cos(L)), d = asin(sin(e) * sin(L)), H = ((18.697374558 + 24.06570982441908 * t) * 15 + s.lon) * R - ra, la = s.lat * R;
  return { el: asin(sin(la) * sin(d) + cos(la) * cos(d) * cos(H)) / R, az: ((atan2(-sin(H), tan(d) * cos(la) - sin(la) * cos(H)) / R) % 360 + 360) % 360 };
}
/* 해가 뜨고 지고 가장 높은 때 */ export function daylight(s, n) { let up = null, down = null, top = 0, best = -99, was = sun(s, n, 0).el; for (let h = 1 / 30; h <= 24; h += 1 / 30) { const e = sun(s, n, h).el; if (was < -.83 && e >= -.83) up = h; if (was >= -.83 && e < -.83) down = h; if (e > best) { best = e; top = h; } was = e; } return { up, down, top, best }; }
const mix = (q, p) => q * p / (622 + q), ratio = (e, p) => 622 * e / (p - e);
/* 그날 낮의 평균 기온과 고를 수 있는 폭 */ export const usual = (s, n) => s.year + s.half * cos(2 * PI * (n - 201) / 365), SPAN = 9;
const sway = (s, n, h, D) => { const w = s.swing * (.75 + .25 * cos(2 * PI * (n - 201) / 365)), p = D.top + 2.6, u = ((h - p) % 24 + 36) % 24 - 12; return w / 2 * (cos(2 * PI * u / 24) + .18 * cos(4 * PI * u / 24)); };
/* 골짜기 공기가 담을 수 있는 수증기의 끝(g/kg). 그날 평균 기온에서 다 찬 만큼이다 */
export const most = (s, T) => ratio(vapor(T), press(s.z));
/* c: { T 골짜기 하루 평균 기온, q 수증기, speed dir 3000m 바람, fall 감률(K/km), lift 전선이 공기를 밀어 올리는 빠르기(m/s) } → 그 시각의 하늘. 구름과 눈비는 고르지 않는다. 오른 공기가 식어 맺힌 것이다(drops.js) */
const risen = new Map();
export function sky(s, n, h, c, D = daylight(s, n)) {
  const e0 = mix(c.q, press(s.z)), moist = z => e0 * exp(-(z - s.z) / 2200), /* 고른 감률은 골짜기에서 3km 위까지. 그 위는 보통의 감률이다 */ day = layer({ d: 0, fall: c.fall, z0: s.z }), line = z => c.T + day(z), lift = c.lift || 0, key = [s.lat, c.T, c.q, c.fall, lift].join(); let up = risen.get(key); if (!up) { const p = column(line, moist, s.z); if (risen.size > 40) risen.clear(); risen.set(key, up = rise({ T: line, p, q: z => { const e = min(moist(z), vapor(line(z))); return .622 * e / (p(z) - e); }, rho: z => thick(p(z), line(z), min(moist(z), vapor(line(z)))), z0: s.z, lift })); }
  /* 구름이 덮은 만큼 덜 데워지고 덜 식는다. 두꺼운 구름을 지나는 빛의 몫이다 */ const tau = up.shade(s.z), pass = 1 / (1 + .075 * tau);
  const swing = sway(s, n, h, D), T0 = c.T + swing * pass, now = layer({ d: T0 - c.T, fall: c.fall, z0: s.z }), S = sun(s, n, h), heat = max(0, sin(S.el * R)) * pass;
  const temp = z => c.T + now(z), weigh = column(temp, moist, s.z), wet = z => moist(z) / vapor(temp(z));
  const L = []; for (let z = s.z; z <= 7000; z += 100) L.push(up.c(z) > 1e-6 ? 1 - exp(-up.c(z) * 45e3) : 0);
  /* 햇볕에 데워진 덩이가 떠올라 식다가 물방울이 맺히는 높이. 거기까지 오를 힘이 있어야 뭉게구름이 된다 */ const e = min(e0, vapor(T0)), g = log(e / 6.112), dew = 243.5 * g / (17.67 - g), lcl = s.z + 125 * max(0, T0 - dew), reach = s.z + 1000 * (1.2 + 3.5 * heat) / max(.35, 9.8 - c.fall) * (heat > .15 ? 1 : 0); let puff = 0; if (reach > lcl && lcl < 6500) { puff = clamp(.15 + .45 * wet(lcl), 0, .55); const a = round((lcl - s.z) / 100), b = round((min(reach, 6800) - s.z) / 100); for (let i = a; i <= b && i < L.length; i++) L[i] = max(L[i], puff); }
  const cover = max(...L), base = L.findIndex(v => v > .12), top = L.findLastIndex(v => v > .12), zero = c.fall > 0 ? (() => { for (let z = 0; z < 8000; z += 50) if (temp(max(z, s.z)) + (z < s.z ? c.fall * (s.z - z) / 1000 : 0) <= 0) return z; return 8000; })() : 8000;
  const at = z => { const T = temp(z), p = weigh(z), E = min(moist(z), vapor(T)), w = log(E / 6.112), rh = E / vapor(T), rho = thick(p, T, E), i = clamp(round((z - s.z) / 100), 0, L.length - 1), /* 그 높이를 지나 떨어지는 물(mm/h) */ r = up.R(z) * 3600, f = up.S(z) * 3600, rain = r + f > .05 ? r + f : 0, kind = !rain ? '' : f > .8 * rain ? '눈' : f > .2 * rain ? '진눈깨비' : '비'; return { T, rh, dew: 243.5 * w / (17.67 - w), p, rho, like: (1 - (rho / 1.225) ** (1 / 4.2559)) / 2.2558e-5, kind, rate: rain, /* 구름과 눈비가 없다면 보이는 거리(km). 습한 공기의 먼지는 물을 머금어 커진다 */ haze: 70 * (1 - min(1, rh)) ** .7 + 6, far: min(70 * (1 - min(1, rh)) ** .7 + 6, 3.9 / (up.c(z) * rho * 15e4 + up.s(z) * rho * 12e3 + up.r(z) * rho * 1200 + 1e-6)), in: L[i] }; };
  return { sun: S, T0, /* 맑은 날 이 시각에 하루 평균보다 더운 정도 */ swing, press: weigh, temp, moist, L, z0: s.z, cover, base: base < 0 ? null : s.z + base * 100, top: s.z + top * 100, zero, at, /* z 위의 구름이 볕을 가리는 정도 */ shade: up.shade };
}
/* 그날의 하늘을 100m 마다 적은 것. 바람과 물을 푸는 일꾼에게 보낸다. lift: 저기압과 전선이 공기를 밀어 올리는 빠르기(m/s) */ export function sound(S, lift = 0) { const L = f => Float64Array.from({ length: 96 }, (_, i) => f(S.z0 + i * 100)); return { z0: S.z0, T: L(S.temp), p: L(S.press), q: L(z => { const e = S.moist(z); return .622 * e / (S.press(z) - e); }), rho: L(z => thick(S.press(z), S.temp(z), min(S.moist(z), vapor(S.temp(z))))), lift }; }
/* 공기를 지나온 햇빛. 해가 낮을수록 긴 길을 지나 약해지고 푸른빛을 잃는다. el: 해의 높이(도) */
export function beam(el) { const e = max(0, el), m = 1 / (sin(e * R) + .50572 * (e + 6.07995) ** -1.6364); return [5.8, 13.5, 33.1].map((r, i) => exp(-((r + [.65, 1.88, .085][i]) * 8e-3 + 9.9 * 1.2e-3) * m)); }
/* 가장 밝은 빛깔을 1 로 본 빛깔 */ export const sunlight = el => { const c = beam(el); return c.map(v => v / c[0]); }, light = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
