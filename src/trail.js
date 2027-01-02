/* 고른 출발점에서 땅에 붙어 나는 길. 알리는 표시라서 부딪히지 않는다. 길은 tools/lines.mjs 가 찾아 lines.js 에 적는다 */
import * as T from 'three';
const { hypot, max } = Math, LONG = 14, WIDE = .5, FAR = 60, NEAR = 12, MOST = 400;
/* 금과 금 사이(m) */ export const GAP = 32;
/* 1초마다 적힌 점을 매끄럽게 잇는다 */
export function smooth(L) {
  const P = [], n = L.length, at = (i, u) => { const a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(n - 1, i + 2)]; return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)); };
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 16; k++) P.push(at(i, k / 16)); P.push(L[n - 1]); return P;
}
/* 그 위에 같은 간격으로 [자리, 나아가는 쪽]을 놓는다 */
export function dashes(L) {
  const P = smooth(L), out = []; let far = 0, next = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d); while (l && next <= far + l) { const u = (next - far) / l; out.push([a.map((v, k) => v + d[k] * u), d.map(v => v / l)]); next += GAP; } far += l; } return out;
}
export function trail() {
  const ink = new T.MeshBasicMaterial({ color: 0xff1a0d, side: T.DoubleSide, fog: false }), root = new T.InstancedMesh(new T.PlaneGeometry(1, 1), ink, MOST), sets = new Map(), M = new T.Matrix4(), S = new T.Vector3(), N = new T.Vector3(), D = new T.Vector3(), P = new T.Vector3(), W = new T.Vector3(); root.frustumCulled = false; root.count = 0; let on = [];
  return { root, /* 어느 출발점의 길을 보일까. 길이 없는 자리면 치운다. 내 루트(no)는 노랑 */ pick(s) { if (s?.line && !sets.has(s.line)) sets.set(s.line, dashes(s.line).slice(1, MOST + 1)); on = sets.get(s?.line) ?? []; ink.color.set(s?.no ? 0xffd21f : 0xff1a0d); root.count = on.length; },
    /* 금은 늘 보는 쪽으로 넓은 면을 돌리고, 아주 멀거나 바로 곁이면 보이는 굵기가 그대로다. 눈앞을 지나는 금이 화면을 덮지 않는다 */ update({ position: e }) { on.forEach(([p, d], i) => { P.set(...p); D.set(...d); N.subVectors(e, P); const u = max(-LONG / 2, Math.min(LONG / 2, N.dot(D))), w = WIDE * max(1, N.length() / FAR) * Math.min(1, W.copy(N).addScaledVector(D, -u).length() / NEAR); S.crossVectors(D, N).normalize(); N.crossVectors(S, D); M.makeBasis(S.multiplyScalar(w), D.multiplyScalar(LONG), N).setPosition(P); root.setMatrixAt(i, M); }); root.instanceMatrix.needsUpdate = true; },
    free() { root.geometry.dispose(); ink.dispose(); root.dispose(); } };
}
