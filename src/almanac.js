/* 그날의 하늘. 고르는 것은 원인(날짜, 시각, 기온, 수증기, 상공풍, 감률)뿐이고 해의 자리와 나머지 날씨는 여기서 나온다. 브리핑이 보여 주는 값과 몸이 타는 공기가 모두 이 하나다.
   평년값은 어림이다. 관측 자료를 구하면 바꾼다 */
import { press, vapor, thick } from './body.js';
const { sin, cos, tan, asin, atan2, exp, log, min, max, sqrt, PI, round, floor } = Math, R = PI / 180, clamp = (x, a, b) => min(b, max(a, x));
/* z: 평년값을 잰 높이, year: 연평균, half: 여름과 겨울 차이의 절반, swing: 맑은 날 낮과 밤의 차이 */
export const SITES = { lauterbrunnen: { lat: 46.56, lon: 7.91, zone: 'Europe/Zurich', z: 800, year: 8.2, half: 9, swing: 10 }, walensee: { lat: 47.14, lon: 9.2, zone: 'Europe/Zurich', z: 420, year: 10.2, half: 9.3, swing: 9 }, chamonix: { lat: 45.9, lon: 6.87, zone: 'Europe/Paris', z: 1040, year: 7.3, half: 9.2, swing: 12 }, yosemite: { lat: 37.74, lon: -119.57, zone: 'America/Los_Angeles', z: 1200, year: 12.3, half: 9, swing: 17 } };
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
/* c: { T 골짜기 하루 평균 기온, q 수증기, speed dir 3000m 바람, fall 감률(K/km) } → 그 시각의 하늘 */
export function sky(s, n, h, c, D = daylight(s, n)) {
  const e0 = mix(c.q, press(s.z)), moist = z => e0 * exp(-(z - s.z) / 2200), /* 고른 감률은 골짜기에서 3km 위까지. 그 위는 보통의 감률이다 */ line = (T, z) => { const d = (z - s.z) / 1000; return T - c.fall * min(d, 3) - 6.5 * max(0, d - 3); }, part = r => r <= .8 ? 0 : 1 - sqrt(max(0, 1 - r) / .2);
  /* 구름이 많은 날은 덜 데워지고 덜 식는다 */ let thickness = 0, tot = 0; for (let z = s.z; z < 8000; z += 200) { const p = part(moist(z) / vapor(line(c.T, z))); tot = max(tot, p); if (p > .9) thickness += 200; }
  const T0 = c.T + sway(s, n, h, D) * (1 - .65 * tot), S = sun(s, n, h), heat = max(0, sin(S.el * R)) * (1 - .8 * tot);
  const temp = z => { const k = exp(-(z - s.z) / 700); return line(c.T, z) + (T0 - c.T) * k; }, wet = z => moist(z) / vapor(temp(z));
  const L = []; for (let z = s.z; z <= 7000; z += 100) L.push(part(wet(z)));
  /* 햇볕에 데워진 덩이가 떠올라 식다가 물방울이 맺히는 높이. 거기까지 오를 힘이 있어야 뭉게구름이 된다 */ const e = min(e0, vapor(T0)), g = log(e / 6.112), dew = 243.5 * g / (17.67 - g), lcl = s.z + 125 * max(0, T0 - dew), reach = s.z + 1000 * (1.2 + 3.5 * heat) / max(.35, 9.8 - c.fall) * (heat > .15 ? 1 : 0); let puff = 0; if (reach > lcl && lcl < 6500) { puff = clamp(.15 + .45 * wet(lcl), 0, .55); const a = round((lcl - s.z) / 100), b = round((min(reach, 6800) - s.z) / 100); for (let i = a; i <= b && i < L.length; i++) L[i] = max(L[i], puff); }
  const cover = max(...L), base = L.findIndex(v => v > .12), top = L.findLastIndex(v => v > .12), full = L.filter(v => v > .85).length * 100, rate = full > 1500 ? .5 * (full / 1000 - 1) * e0 / 6 : 0, zero = c.fall > 0 ? (() => { for (let z = 0; z < 8000; z += 50) if (temp(max(z, s.z)) + (z < s.z ? c.fall * (s.z - z) / 1000 : 0) <= 0) return z; return 8000; })() : 8000;
  const at = z => { const T = temp(z), p = press(z), E = min(moist(z), vapor(T)), w = log(E / 6.112), rh = E / vapor(T), rho = thick(p, T, E), i = clamp(round((z - s.z) / 100), 0, L.length - 1), /* 구름 밑이 마르면 떨어지다 날아간다 */ under = max(0, s.z + base * 100 - z) / 1000, wetness = z < s.z + top * 100 ? clamp(1 - under * (1 - rh) * .9, 0, 1) : 0, rain = rate * wetness > .1 ? rate * wetness : 0, kind = !rain ? '' : T < .5 ? '눈' : T < 2 ? '진눈깨비' : '비'; return { T, rh, dew: 243.5 * w / (17.67 - w), p, rho, like: (1 - (rho / 1.225) ** (1 / 4.2559)) / 2.2558e-5, kind, rate: rain, far: L[i] > .95 ? .08 : min(70 * (1 - rh) ** .7 + 3, rain ? 12 / rain ** .63 : 99), wind: c.speed * clamp((z - s.z) / (3000 - s.z), .06, 1.6) ** .6, in: L[i] }; };
  return { sun: S, T0, temp, moist, L, z0: s.z, cover, base: base < 0 ? null : s.z + base * 100, top: s.z + top * 100, zero, rate, at };
}
/* 공기를 지나온 햇빛. 해가 낮을수록 긴 길을 지나 약해지고 푸른빛을 잃는다. el: 해의 높이(도) */
export function beam(el) { const e = max(0, el), m = 1 / (sin(e * R) + .50572 * (e + 6.07995) ** -1.6364); return [5.8, 13.5, 33.1].map((r, i) => exp(-((r + [.65, 1.88, .085][i]) * 8e-3 + 9.9 * 1.2e-3) * m)); }
/* 가장 밝은 빛깔을 1 로 본 빛깔 */ export const sunlight = el => { const c = beam(el); return c.map(v => v / c[0]); }, light = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
/* 눈이 녹지 않고 남는 높이(m). 하루 평균이 0도인 데보다 조금 아래다 */ export const frost = ({ site, T, w }) => site.z + T / w.fall * 1000 - 450;
/* 이보다 덮이면 구름이 보인다 */ export const CLEAR = .12;
/* 하늘이 맑은 채로 품을 수 있는 수증기(담을 수 있는 것의 몇 할). 비행에 구름이 그려지기 전까지는 여기까지만 고른다 */
export function clearest(s, n, h, c, full, D) { const ok = w => sky(s, n, h, { ...c, q: w * full }, D).cover < CLEAR; let a = 0, b = .005; /* 마른 쪽부터 훑어 처음 구름이 끼는 데를 찾는다. 그 아래는 어디나 맑다 */ while (ok(b)) { a = b; if (b === 1) return 1; b = min(1, b + .04); } for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a; }
