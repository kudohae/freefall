/* 몸에 단 계기의 모양: 왼 손등의 고도계, 헬멧 왼쪽의 위성 수신기, 오른쪽의 고도 경보기 */
import * as T from 'three';
const dark = () => new T.MeshStandardMaterial({ color: 0x15171b, roughness: .55 }), box = (w, h, d, m = dark()) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
/* 쉬는 자세의 손에서 손목, 손가락 쪽, 손등 쪽을 찾는다 */
function hand(geo, bone, arm) {
  const p = geo.attributes.position, I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, own = b => { const o = []; for (let i = 0; i < p.count; i++) { let k = 0, m = 0; for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (w > m) { m = w; k = I.getComponent(i, j); } } if (k === b) o.push(new T.Vector3().fromBufferAttribute(p, i)); } return o; };
  const H = own(bone), mid = v => v.reduce((s, q) => s.add(q), new T.Vector3()).divideScalar(v.length), c = mid(H), d = c.clone().sub(mid(own(arm))).normalize(), a = new T.Vector3(1, 0, 0).cross(d); if (a.length() < .1) a.set(0, 1, 0).cross(d); a.normalize(); const b = d.clone().cross(a);
  /* 손은 납작하다. 가장 얇은 쪽이 손등의 방향이다 */ let thin = 1e9, n = a; for (let i = 0; i < 90; i++) { const t = i / 90 * Math.PI, q = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)), s = H.reduce((m, v) => m + v.clone().sub(c).dot(q) ** 2, 0); if (s < thin) { thin = s; n = q; } }
  const along = H.map(v => v.clone().sub(c).dot(d)), lo = Math.min(...along); return { at: c.clone().addScaledVector(d, lo * .55), d, n, deep: Math.sqrt(thin / H.length) };
}
export class Gadgets {
  constructor(me) {
    this.me = me; const h = hand(me.mesh.geometry, 5, 4); this.hand = h; /* 이 몸의 자료에서는 찾은 쪽이 손바닥이다. 뒤집어 손등으로 */ h.n.negate();
    const c = this.screen = document.createElement('canvas'); c.width = 256; c.height = 176; this.map = new T.CanvasTexture(c); this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = 8;
    this.watch = new T.Group(); this.watch.matrixAutoUpdate = false; const face = new T.Mesh(new T.PlaneGeometry(.052, .036), new T.MeshBasicMaterial({ map: this.map, toneMapped: false })); face.position.z = .0085; const strap = box(.098, .026, .004); strap.position.z = -.004; this.body = new T.Group(); this.body.add(box(.066, .05, .016), face, strap); this.watch.add(this.body); me.root.add(this.watch);
    const g = me.head.children[0].geometry; g.computeBoundingBox(); const b = g.boundingBox, y = b.min.y + (b.max.y - b.min.y) * .42, z = b.min.z + (b.max.z - b.min.z) * .6; this.top = new T.Vector3(0, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2);
    const side = (s, w) => { const o = new T.Group(), m = box(.017, .046, .062), l = box(.004, .01, .01, new T.MeshBasicMaterial({ color: w })); l.position.set(s * .009, .012, -.016); o.add(m, l); o.position.set(s * (b.max.x + .004), y, z); me.head.add(o); return o; }; this.gps = side(-1, 0x4dff8a); this.alarm = side(1, 0xff5038);
    for (const o of [this.watch, this.gps, this.alarm]) o.traverse(m => { m.layers.enable(1); m.castShadow = m.receiveShadow = true; }); this.M = new T.Matrix4(); this.X = new T.Vector3(); this.Y = new T.Vector3(); this.Z = new T.Vector3();
  }
  /* 고른 것만 단다 */ show({ wrist, tone, alarm }) { this.watch.visible = !!wrist.on; this.gps.visible = !!tone.of; this.alarm.visible = !!alarm.on; }
  /* 액정에 적는다 */ write(name, value, unit) { const say = name + value + unit; if (this.said === say) return; this.said = say; const x = this.screen.getContext('2d'); x.fillStyle = '#c9d3c4'; x.fillRect(0, 0, 256, 176); x.fillStyle = '#10140f'; x.font = '600 26px "SUIT",sans-serif'; x.textBaseline = 'top'; x.fillText(name, 16, 14); x.textAlign = 'right'; x.fillText(unit, 240, 14); x.font = '900 100px "SUIT",sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(value, 242, 154); x.textAlign = 'left'; this.map.needsUpdate = true; }
  /* 손을 따라간다 */ step() {
    const { me, hand: h, X, Y, Z } = this, B = me.bones[5].matrixWorld, d = X.copy(h.d).transformDirection(B), n = Z.copy(h.n).transformDirection(B); Y.copy(n).cross(d).normalize(); const p = h.at.clone().applyMatrix4(B).addScaledVector(n, h.deep + .02);
    /* 글자는 손가락을 앞으로 뻗었을 때 바로 읽히게 놓는다 */ this.watch.matrix.makeBasis(Y.negate(), d, n).setPosition(p); this.watch.matrixWorldNeedsUpdate = true;
  }
  where(o, v) { return v.setFromMatrixPosition(o.matrixWorld); }
  /* 머리 가운데 */ head(v) { return v.copy(this.top).applyMatrix4(this.me.head.matrixWorld); }
}
