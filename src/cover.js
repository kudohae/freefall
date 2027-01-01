/* 땅을 실제로 덮은 것. 측량청의 지도와 항공사진에서 옮긴 것이라(tools/cover.mjs) 규칙으로 정하는 것이 없다. 자료가 있는 맵에만 있고, 없는 맵은 비탈과 높이로 어림한다(grove.js 의 plots)
   겉의 칸(3m)에는 포장길, 자갈길, 물, 풀이 덮은 몫이 열여섯 단계로 있다. 숲의 칸(10m)에는 나무, 덤불, 얼음이 덮은 몫(0~255)이 있다. lone, rock: 홀로 선 나무와 큰 바위의 자리 */
const { floor, min, max, round } = Math, clamp = (x, a, b) => min(b, max(a, x));
export const COVERED = new Set(['lauterbrunnen']);
export class Cover {
  constructor(b, { W, Q, parts }, half) { Object.assign(this, { W, Q, half }); let at = 0; for (const [k, n] of Object.entries(parts)) { const a = b.slice(at, at + n); this[k] = k === 'lone' || k === 'rock' ? new Uint16Array(a.buffer) : /* 폭포(falls.js) */ k === 'falls' ? new Float32Array(a.buffer) : a; at += n; } }
  /* 그 점을 덮은 몫(0~1). 0 포장길, 1 자갈길, 2 물, 3 풀 */ at(x, z, q) { const { W, half } = this, i = clamp(floor((x + half) / (2 * half) * W), 0, W - 1), j = clamp(floor((z + half) / (2 * half) * W), 0, W - 1), v = (q < 2 ? this.ways : this.wet)[j * W + i]; return (q & 1 ? v >> 4 : v & 15) / 15; }
  /* 길이나 물이 지나 나무도 바위도 놓일 수 없는 데 */ bar(x, z) { return this.at(x, z, 0) > .25 || this.at(x, z, 1) > .3 || this.at(x, z, 2) > .3; }
  /* 자리를 [동, 남]으로 */ dots(k, f) { const A = this[k], m = 2 * this.half / 65535; for (let i = 0; i < A.length; i += 2) f(A[i] * m - this.half, A[i + 1] * m - this.half, i >> 1); }
  /* 바람과 눈과 숲 바닥이 읽는 빽빽함. 홀로 선 나무 한 그루는 수관(지름 5m 쯤)이 10m 칸의 다섯에 하나를 덮고, 사람 키를 조금 넘는 덤불은 바람에 그만큼 덜 걸린다 */
  get thick() { const { Q, tree, bush, half } = this, D = new Uint8Array(Q * Q); for (let k = 0; k < D.length; k++) D[k] = min(255, tree[k] + bush[k] * .12); this.dots('lone', (x, z) => { const k = min(Q - 1, floor((z + half) / (2 * half) * Q)) * Q + min(Q - 1, floor((x + half) / (2 * half) * Q)); D[k] = min(255, D[k] + 51); }); return { D, W: Q }; }
  /* 그림카드에 올릴 겉의 그림. 한 점에 넷을 4비트씩 */ get skin() { const { ways, wet } = this, o = new Uint16Array(ways.length); for (let k = 0; k < o.length; k++) { const a = ways[k], b = wet[k]; o[k] = (a & 15) << 12 | (a >> 4) << 8 | (b & 15) << 4 | b >> 4; } return o; }
}
