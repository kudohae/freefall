/* 관절 게이지. 화면 한쪽에 가만히 선 사람 꼴이 있고, 그 팔다리와 허리가 곧 게이지다. 관절마다 매끈한 반투명 줄 하나이고, 값은 그 줄 안에서 차오른다. 몸이 어디를 보든, 땅이든 공중이든 읽는 법은 하나다:
   팔다리는 벌리고 편 만큼 몸 쪽에서 끝으로 찬다. 허리는 가운데가 곧은 자리이고, 어깨의 가로줄은 비틀기, 등의 세로줄은 굽히기(아래)와 젖히기(위)다 */
import { LIMB, LO, HI, openOf, farOf } from './body.js'; import { BENT } from './controls.js'; import { svg, put } from './stroke.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), part = (v, i) => clamp(v < 0 ? -v / LO[i] : v / HI[i], -1, 1);
/* 뒤에서 본 몸(가운데 x = 60). 한쪽 팔다리의 줄: [이름, 몸 쪽 끝, 먼 끝]. 줄끼리는 떨어져 있어 겹쳐 짙어지는 데가 없다 */ const MID = 60;
const HALF = { H: [['shoulder', [30, 49], [40, 82]], ['elbow', [44.5, 97], [50, 132]]], F: [['hip', [12, 121], [16, 156]], ['knee', [18, 172], [21, 207]]] };
export const JOINTS = [...Object.keys(LIMB).flatMap(limb => HALF[limb[1]].map(([name, ...ends]) => ({ key: name + limb[0], limb, line: ends.map(([x, y]) => [MID + (limb[0] === 'L' ? -x : x), y]) }))), { key: 'twist', limb: 'waist', both: true, line: [[MID - 13, 46], [MID + 13, 46]] }, { key: 'bend', limb: 'waist', both: true, line: [[MID, 106], [MID, 63]] }];
/* q: 자세. 조작하는 만큼 그대로다. 버튼을 누른 채 끌면 어깨(고관절), 휠을 굴리면 팔꿈치(무릎)만 간다 */
export function levels(q) { const o = { twist: part(q[0], 0), bend: part(q[1], 1) }; for (const k in LIMB) { const i = LIMB[k], [r, m] = HALF[k[1]].map(s => s[0] + k[0]); o[r] = openOf(q, i); o[m] = clamp((farOf(q, i) - BENT) / (1 - BENT), 0, 1); } return o; }
/* 값 v 일 때 차오른 데의 두 끝 */ export const filled = ({ both, line: [a, b] }, v) => { const at = k => a.map((x, i) => x + (b[i] - x) * k); return both ? [at(.5), at(.5 + v / 2)] : [a, at(v)]; };
export class Joints {
  constructor(root) {
    const add = (to, t, c, o) => { const e = svg(t, c); put(e, o); to.append(e); return e; }, d = (a, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; this.root = root; this.d = d;
    /* 줄마다 어두운 것과 밝은 것을 같은 꼴로 겹쳐, 눈 위에서도 그늘에서도 보인다 */ for (const c of ['shade', 'rail']) add(root, 'circle', c, { cx: MID, cy: 19, r: 13 });
    this.marks = JOINTS.map(j => { const g = add(root, 'g', 'joint', {}); for (const c of ['shade', 'rail']) add(g, 'path', c, { d: d(...j.line) }); return { ...j, g, m: add(g, 'path', 'fill', {}) }; });
  }
  /* held: 잡고 있는 손발 */
  draw(on, q, held) { this.root.classList.toggle('off', !on); if (!on) return; const l = levels(q); this.root.classList.toggle('busy', held.size > 0); for (const { g, m, ...j } of this.marks) { put(m, { d: this.d(...filled(j, l[j.key])) }); g.classList.toggle('hot', held.has(j.limb)); } }
}
