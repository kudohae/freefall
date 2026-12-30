/* 관절 게이지. 화면 한쪽에 가만히 선 실루엣이 있고, 관절마다 곁의 눈금자에서 표시가 오르내린다. 몸이 어디를 보든, 땅이든 공중이든 읽는 법은 하나다:
   맨 아래가 모으고 굽힌 끝, 맨 위가 벌리고 편 끝이다. 허리만 가운데가 곧은 자리이고, 가로는 비틀기, 세로는 굽히기(아래)와 젖히기(위)다 */
import { LIMB, LO, HI, openOf, farOf } from './body.js'; import { BENT } from './controls.js'; import { svg, put } from './stroke.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), part = (v, i) => clamp(v < 0 ? -v / LO[i] : v / HI[i], -1, 1);
/* 실루엣(뒤에서 본 몸, 150×206)에서 관절의 자리. 눈금자는 그 바깥쪽에 선다 */ const HALF = 11, OUT = 18;
const ROOT = { H: ['shoulder', 57, 21], F: ['hip', 114, 10] }, MID = { H: ['elbow', 90, 31], F: ['knee', 156, 14] };
export const JOINTS = [...Object.keys(LIMB).flatMap(limb => [ROOT, MID].map(set => { const [name, y, dx] = set[limb[1]], s = limb[0] === 'L' ? -1 : 1; return { key: name + limb[0], limb, x: 75 + s * (dx + OUT), y }; })), { key: 'twist', limb: 'waist', x: 75, y: 106, flat: true }, { key: 'bend', limb: 'waist', x: 75, y: 82 }];
/* q: 자세. 조작하는 만큼 그대로다. 버튼을 누른 채 끌면 어깨(고관절), 휠을 굴리면 팔꿈치(무릎)의 표시만 간다 */
export function levels(q) { const o = { twist: part(q[0], 0), bend: part(q[1], 1) }; for (const k in LIMB) { const i = LIMB[k], [r, m] = [ROOT, MID].map(s => s[k[1]][0] + k[0]); o[r] = openOf(q, i); o[m] = clamp((farOf(q, i) - BENT) / (1 - BENT), 0, 1); } return o; }
const BODY = [['M54 57L44 90', 12], ['M96 57L106 90', 12], ['M44 90L38 122', 9], ['M106 90L112 122', 9], ['M65 114L61 156', 15], ['M85 114L89 156', 15], ['M61 156L58 196', 11], ['M89 156L92 196', 11]];
export class Joints {
  constructor(root) {
    const add = (to, t, c, o) => { const e = svg(t, c); put(e, o); to.append(e); return e; };
    /* 밝은 눈 위에서도 보이도록 같은 몸을 조금 크게, 어둡게 먼저 깐다 */ for (const [c, grow] of [['back', 4], ['body', 0]]) { const g = add(root, 'g', c, {}); add(g, 'circle', 'trunk', { cx: 75, cy: 27, r: 11 }); add(g, 'path', 'trunk', { d: 'M54 50Q75 44 96 50L89 86L91 116L59 116L61 86Z' }); for (const [d, w] of BODY) add(g, 'path', '', { d, 'stroke-width': w + grow }); }
    this.root = root; this.marks = JOINTS.map(j => { const g = add(root, 'g', 'ruler', {}), { x, y, flat } = j, line = (a, b) => flat ? `M${x + a} ${y + b}` : `M${x + b} ${y + a}`, to = (a, b) => line(a, b).replace('M', 'L'), rail = line(-HALF, 0) + to(HALF, 0) + [-HALF, HALF].map(e => line(e, -2) + to(e, 2)).join(''), tick = line(0, -4) + to(0, 4); add(g, 'path', 'under', { d: rail }); add(g, 'path', 'rail', { d: rail }); const m = add(g, 'g', '', {}); add(m, 'path', 'under tick', { d: tick }); add(m, 'path', 'tick', { d: tick }); return { ...j, g, m }; });
  }
  /* held: 잡고 있는 손발 */
  draw(on, q, held) {
    this.root.classList.toggle('off', !on); if (!on) return; const l = levels(q);
    for (const { key, limb, flat, g, m } of this.marks) { const two = limb === 'waist', v = (two ? l[key] : l[key] * 2 - 1) * HALF; put(m, { transform: flat ? `translate(${v.toFixed(1)} 0)` : `translate(0 ${(-v).toFixed(1)})` }); g.classList.toggle('hot', held.has(limb)); }
  }
}
