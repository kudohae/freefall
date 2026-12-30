/* 출발점 깃발. 어느 맵이든 출발점(spots)마다 하나씩 선다. 알리는 표시라서 부딪히지 않는다 */
import * as T from 'three';
const { sin, cos, abs, max, hypot, atan2 } = Math, TALL = 2.8, FAR = 38;
/* 꽂을 자리: 옆과 뒤 3.5m 둘레에서 선 땅과 높이가 가장 비슷한 곳 */
export function post(g, s) { const y = g.height(s.x, s.z, s.y); let best = null; for (const a of [-1.2, 1.2, -1.6, 1.6, -2.1, 2.1, -2.6, 2.6]) { const x = s.x - sin(s.yaw + a) * 3.5, z = s.z - cos(s.yaw + a) * 3.5, h = g.height(x, z, s.y), d = abs(h - y); if (!best || d < best.d - .2) best = { d, at: [x, h, z] }; } return best.at; }
/* 이만큼 멀어지면 그 뒤로는 보이는 크기가 그대로다 */ export const grow = d => max(1, d / FAR);
export function flags(g) {
  const root = new T.Group(), red = new T.MeshBasicMaterial({ color: 0xff1a0d, side: T.DoubleSide, fog: false }), white = new T.MeshBasicMaterial({ color: 0xf2f2f2, fog: false });
  /* 끝이 제비 꼬리로 갈라진 천 */ const cloth = new T.ShapeGeometry(new T.Shape([[0, 0], [1.75, 0], [1.45, .55], [1.75, 1.1], [0, 1.1]].map(p => new T.Vector2(...p)))).translate(0, TALL - 1.1, 0), pole = new T.CylinderGeometry(.03, .03, TALL + 1, 8).translate(0, TALL / 2 - .5, 0);
  /* 천 위의 번호. 화면 왼쪽 위 목록과 같다 */ const plate = new T.PlaneGeometry(1.1, 1.1).translate(.7, TALL - .55, .004), inks = [], digit = i => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '900 124px "Pretendard Sub", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(i + 1, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t, transparent: true, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }); inks.push(t, m); return m; };
  const all = g.spots.map((s, i) => { const f = new T.Group(); f.add(new T.Mesh(pole, white), new T.Mesh(cloth, red), new T.Mesh(plate, digit(i))); f.position.set(...post(g, s)); root.add(f); return f; });
  /* 천은 늘 보는 쪽으로 넓은 면을 돌린다 */ const update = ({ position: e }) => { for (const f of all) { const p = f.position, dx = e.x - p.x, dz = e.z - p.z; f.rotation.y = atan2(dx, dz); f.scale.setScalar(grow(hypot(dx, e.y - p.y, dz))); } };
  return { root, update, free() { for (const x of [red, white, cloth, pole, plate, ...inks]) x.dispose(); } };
}
