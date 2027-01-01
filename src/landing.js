/* 이 출발점에서 내려설 자리. 계기의 높이는 모두 여기서 잰다. 실제로도 뛰기 전에 내릴 곳을 정하고 고도계를 거기에 맞춘다.
   손으로 정한 자리(to)가 있으면 거기다. 없으면 길(lines.js)의 끝에서, 길도 없으면 뛰는 쪽 앞에서 찾는다. 활공해서 닿고, 넓고 평평하며, 낮은 땅이다 */
const { hypot, abs, sin, cos, min, max, PI } = Math;
/* 찾는 넓이와 칸(m), 고르게 평평해야 하는 반지름(m), 봐줄 기울기, 닿을 수 있다고 치는 활공비 */ const WIDE = 2400, STEP = 60, ROOM = 45, LEAN = .16, GLIDE = 1.8;
/* 둘레가 얼마나 기울었나. 반듯하게 똑같은 높이는 호수다 */ export function lean(p, x, z) { const y = p.height(x, z); let most = 0, same = true; for (let i = 0; i < 8; i++) for (const r of [ROOM / 2, ROOM]) { const d = p.height(x + r * cos(i * PI / 4), z + r * sin(i * PI / 4)) - y; if (abs(d) > .02) same = false; most = max(most, abs(d) / r); } return same && y !== 0 ? Infinity : most; }
export function landing(p, s) {
  if (s.to) return { x: s.to.x, y: p.height(s.to.x, s.to.z), z: s.to.z };
  const top = p.height(s.x, s.z), L = s.line, end = L?.length ? [L.at(-1)[0], L.at(-1)[2]] : [s.x - sin(s.yaw) * 1500, s.z - cos(s.yaw) * 1500], half = (p.half ?? Infinity) - 200; let best = null, least = Infinity;
  const look = (x, z, lax) => { if (abs(x) > half || abs(z) > half) return; const y = p.height(x, z), far = hypot(x - s.x, z - s.z), drop = top - y; if (drop < 30 || far > drop * GLIDE) return; /* 낮은 것이 먼저고, 길에서 먼 만큼 깎는다 */ const cost = y + hypot(x - end[0], z - end[1]) * .3; if (cost >= least) return; const l = lean(p, x, z); if (l > LEAN * lax) return; least = cost + l * 100; best = { x, y, z }; };
  for (const lax of [1, 2, 4]) { for (let x = -WIDE; x <= WIDE; x += STEP) for (let z = -WIDE; z <= WIDE; z += STEP) look(end[0] + x, end[1] + z, lax); if (best) return best; }
  /* 어디에도 없으면 길의 끝, 그것도 맵 밖이면 뛰는 자리 */ const [x, z] = end.map(c => min(half, max(-half, c))); return { x, y: p.height(x, z), z };
}
