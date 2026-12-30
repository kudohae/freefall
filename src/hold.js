/* 태블릿을 두 손으로 드는 자리. 가슴 좌표: 원점은 두 어깨 가운데, x 오른쪽, y 머리 쪽, z 등 쪽. 화면은 모른다 */
const { hypot, cos, sin } = Math, add = (p, ...t) => { const o = [...p]; for (const [v, k] of t) for (let i = 0; i < 3; i++) o[i] += v[i] * k; return o; }, unit = v => { const l = hypot(...v); return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* 액정의 가로와 세로, 기기의 두께(m). 11인치쯤 */ export const SCREEN = [.248, .155], THICK = .008, RIM = .009;
/* 눈에서 액정까지의 거리와 눈 아래로 숙인 각도 */ const FAR = .36, DOWN = .62;
/* 손 모형에서 잰 것(손목에서: 손바닥 쪽, 손끝 쪽, 엄지 쪽): 검지 끝의 살 */ const TIP = [.066, .163, .036]; /* 검지를 따라 쥔 펜: 굵기의 반, 검지 끝에서 더 나온 길이, 전체 길이 */ export const PEN = [.0042, .085, .165], NIB = [TIP[0] + PEN[0], TIP[1] + PEN[1], TIP[2]];
/* 눈 앞에 든 자리. X Y 는 액정의 오른쪽과 위, N 은 눈 쪽 */
export function rest(eye) { const N = [0, sin(DOWN), cos(DOWN)], X = [1, 0, 0]; return { at: add(eye, [N, -FAR]), X, Y: cross(N, X), N }; }
/* 손의 틀. palm 손바닥이 보는 쪽, t 손끝이 가리키는 쪽. 오른손은 왼손의 거울이라 굽는 축의 부호가 반대다 */
function hand(palm, t, n) { const T = unit(t), p = unit(add(palm, [T, -dot(palm, T)])), h = n ? p.map(v => -v) : p; return { h, t: T, c: cross(h, T), out: ([a, b, c]) => add([0, 0, 0], [p, a], [T, b], [cross(h, T), c]) }; }
/* 받치는 손: 손가락은 뒷면을 받치고, 손을 조금 비틀어 엄지가 앞 테두리로 넘어온다. n 0 왼손, 1 오른손 */
const LEAN = .42, ROLL = .42; export function grip(S, n) { const s = n ? 1 : -1, T = add([0, 0, 0], [S.X, -s * cos(LEAN)], [S.Y, sin(LEAN)]), thumb = add([0, 0, 0], [S.X, s * sin(LEAN)], [S.Y, cos(LEAN)]), H = hand(add([0, 0, 0], [S.N, cos(ROLL)], [thumb, -sin(ROLL)]), T, n); return { ...H, wrist: add(S.at, [S.X, s * (SCREEN[0] / 2 + RIM + .058)], [S.Y, -.112], [S.N, -THICK - .080]) }; }
/* 짚는 오른손: 쥔 펜의 끝이 액정의 (u, v)에 닿는다. u v 는 왼쪽 위에서 0~1, up 은 유리에서 띄운 높이 */
export function touch(S, u, v, up) { /* 왼쪽을 짚을수록 손끝이 왼쪽으로 눕는다. 팔이 몸 앞을 가로지르는 데 끝이 있기 때문이다 */ const t = add([0, 0, 0], [S.X, -.1 - 1.3 * (1 - u)], [S.Y, .72], [S.N, -.62]), H = hand(S.N.map(c => -c), t, 1), tip = H.out(NIB), at = add(S.at, [S.X, (u - .5) * SCREEN[0]], [S.Y, (.5 - v) * SCREEN[1]], [S.N, up]); return { ...H, tip, wrist: at.map((c, i) => c - tip[i]) }; }
/* 어깨에서 잰 손목(바깥, 머리, 등). 몸의 자세가 쓰는 자다 */ export const reachOf = (w, n) => [(n ? w[0] : -w[0]) - .19, w[1], w[2]];
/* 짚는 손은 검지만 펴고 나머지 세 손가락을 접는다. 손 모형의 점 하나가 옮겨 갈 자리 */
export function curl(p) { const [h, t, c] = p, K = .098; if (t <= K || c >= .0165) return p; const s = t - K, off = h - (.025 + s * .39), ramp = (a, b) => Math.min(1, Math.max(0, (s - a) / (b - a))); let x = 0, y = 0, a = 0; for (let i = 0; i < 24; i++) { const u = s * (i + .5) / 24; a = 1.45 * Math.min(1, u / .02) + 1.5 * Math.min(1, Math.max(0, (u - .034) / .016)); x += sin(a) * s / 24; y += cos(a) * s / 24; } a = 1.45 * ramp(0, .02) + 1.5 * ramp(.034, .05); return [.025 + x + off * cos(a), K + y - off * sin(a), c]; }
