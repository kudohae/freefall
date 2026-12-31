/* 고스트의 몸. 게임의 몸, 윙슈트, 낙하산을 반투명한 흰색으로 그린다. 몸은 쓸 만큼만 만들어 두고 돌려쓴다 */
import * as T from 'three'; import { Human } from './human.js'; import { Suit } from './suit.js'; import { Canopy } from './canopy.js'; import { pose, frame } from './body.js';
const { hypot, max, min } = Math, clamp = (x, a, b) => min(b, max(a, x));
export class Cast {
  /* roots(): 어깨에서 줄이 시작하는 네 자리(몸 좌표) */ constructor(scene, geo, info, roots) { Object.assign(this, { scene, geo, info, roots, pool: [], head: new T.Vector3() }); }
  make() { const me = new Human(this.geo, this.info, true), suit = new Suit(me.root), silk = new Canopy(this.scene, true), ink = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide }); suit.plain = true; for (const { mesh } of suit.meshes) { mesh.material.dispose(); mesh.material = ink; mesh.castShadow = mesh.receiveShadow = false; } me.root.visible = false; this.scene.add(me.root); return { me, suit, silk, ink, f: frame() }; }
  hide() { for (const a of this.pool) { a.me.root.visible = false; a.silk.update(null); } }
  /* set: 놓은 고스트들, sel: 고른 비행, eye: 눈 자리. 너무 가까운 것은 화면을 가리므로 거둔다 */
  draw(set, sel, eye, land, clock) {
    let k = 0; for (const g of set) { if (!g.reel) continue; const a = this.pool[k] ||= this.make(); k++; const s = g.reel.at(g.t), c = s.chute, near = hypot(s.x[0] - eye.x, s.x[1] - eye.y, s.x[2] - eye.z), show = near > 1.2; pose(s.q, a.f); a.me.update(a.f, s.R, s.x, .85, null, 0, clock); a.me.root.visible = show; g.x = s.x; /* 고른 것은 조금 더 또렷하다 */ const on = g.f === sel; a.ink.opacity = on ? .42 : .26; for (const m of [a.me.mesh, ...a.me.head.children]) m.material.opacity = on ? .42 : .26;
      const n = g.f.suit | 0; a.suit.cut = max(0, n - 1); /* 옷감을 새로 짜는 일이 가장 무겁다. 멈춘 것은 다시 짜지 않고, 조금만 멀어도 띄엄띄엄 짠다. 몸과 함께 움직이므로 티가 나지 않는다 */ const same = a.did === g && a.when === g.t, turn = near < 15 ? 1 : near < 60 ? 2 : 5; if (show && !same && (a.did !== g || (this.beat + k) % turn === 0)) { a.did = g; a.when = g.t; a.suit.update(a.f, { suit: n, puff: s.puff, belt: { zip: [1, 1] } }, g.play ? 30 : 0, clock); }
      if (c.out && show) { const world = r => [0, 1, 2].map(i => s.x[i] + s.R[i * 3] * r[0] + s.R[i * 3 + 1] * r[1] + s.R[i * 3 + 2] * r[2]); a.silk.update({ x: c.x, R: c.R, fill: c.fill, taut: c.taut, tied: c.tied, brake: c.brake, v: [0, -5, 0], size: g.f.size ? g.f.k ?? 1 : 1, pilot: (g.f.pilot || 36) / 36 }, { root: this.roots().map(world), hand: null }, land, clock); } else a.silk.update(null); }
    this.beat = (this.beat | 0) + 1; for (; k < this.pool.length; k++) { this.pool[k].me.root.visible = false; this.pool[k].silk.update(null); }
  }
}
