/* 손에 든 태블릿. 몸통은 3D 물건이고, 액정 자리는 그림에 구멍을 내어 뒤에 놓인 진짜 화면(#pad)이 비친다. 그래서 그림의 해상도를 낮춰도 글이 또렷하다.
   어디에 있는지는 두 손이 정한다: 왼손이 받치고 오른손은 펜을 쥔다 */
import * as T from 'three'; import { SCREEN, THICK, RIM, PEN, NIB, rest, grip, touch, reachOf } from './hold.js';
const { exp } = Math, [W, H] = SCREEN, V = (a = [0, 0, 0]) => new T.Vector3(...a);
export class Slate {
  constructor(parent, sky) {
    const g = this.root = new T.Group(); g.matrixAutoUpdate = false; g.visible = false; const box = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
    const body = new T.Mesh(new T.ExtrudeGeometry(box(W + 2 * RIM, H + 2 * RIM, .012), { depth: THICK - .002, bevelSize: .001, bevelThickness: .001, bevelSegments: 2, curveSegments: 10 }), new T.MeshStandardMaterial({ color: 0x3a3e42, roughness: .42, metalness: .85 })); body.position.z = -THICK + .0005;
    /* 유리 테두리. 액정 자리는 뚫려 있다 */ const frame = box(W + 2 * RIM - .001, H + 2 * RIM - .001, .0115), hole = new T.Path(); hole.moveTo(-W / 2, -H / 2); hole.lineTo(-W / 2, H / 2); hole.lineTo(W / 2, H / 2); hole.lineTo(W / 2, -H / 2); hole.closePath(); frame.holes.push(hole);
    const glass = new T.Mesh(new T.ShapeGeometry(frame, 10), new T.MeshPhysicalMaterial({ color: 0x050607, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 })); glass.position.z = .0008;
    /* 액정: 빛을 되비추는 만큼만 그리고, 비침(alpha)을 0으로 적어 구멍을 낸다. 유리는 앞에서 볼 때 4%, 비스듬할수록 더 되비춘다 */
    this.face = new T.Mesh(new T.PlaneGeometry(W, H), new T.ShaderMaterial({ blending: T.NoBlending, uniforms: { sky: { value: sky }, open: { value: 0 } }, vertexShader: 'varying vec3 p,n;void main(){/* 맵의 좌표는 수천 m 라서 거치면 1mm 가까이 어긋난다. 눈에서 잰 자리로만 셈한다 */ vec4 w=modelViewMatrix*vec4(position,1.);p=(vec4(w.xyz,0.)*viewMatrix).xyz;n=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*w;}', fragmentShader: 'uniform sampler2D sky;uniform float open;varying vec3 p,n;void main(){vec3 v=normalize(p),r=reflect(v,n);float f=.04+.96*pow(1.-max(0.,dot(-v,n)),5.);vec3 s=texture2D(sky,vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.31830989+.5)).rgb;gl_FragColor=vec4(min(s,vec3(12.))*f*step(-.05,r.y),1.-open);}' })); this.face.position.z = .0008;
    for (const m of [body, glass]) m.castShadow = m.receiveShadow = true; g.add(body, glass, this.face); parent.add(g); { /* 펜 */ const [r, , l] = PEN, p = this.pen = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xc8ccce, roughness: .5 }), a = new T.Mesh(new T.CylinderGeometry(r, r, l - .014, 16), m), b = new T.Mesh(new T.CylinderGeometry(.0008, r, .014, 16), new T.MeshStandardMaterial({ color: 0x2a2c2e, roughness: .6 })); a.position.y = -.014 - (l - .014) / 2; b.position.y = -.007; p.add(a, b); for (const o of p.children) o.castShadow = o.receiveShadow = true; p.visible = false; parent.add(p); } this.up = 0; this.grips = [0, 1].map(() => ({ q: new T.Quaternion(), w: 0 })); this.hands = null; this.corner = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => V([x * W / 2, y * H / 2, .0012]));
  }
  /* on: 들고 있는가, f: 지금 자세, q: 관절, eye: 눈(가슴 좌표), cur: 짚은 자리(0~1), down: 누르고 있는가. 두 손목이 갈 자리를 hands 에 적는다 */
  update(on, f, q, eye, cur, down, dt) {
    this.up += ((on ? 1 : 0) - this.up) * (1 - exp(-dt / .11)); if (!on && this.up < .03) { this.up = 0; this.root.visible = this.pen.visible = false; this.hands = null; for (const g of this.grips) g.w = 0; return; } this.root.visible = this.pen.visible = true;
    /* 눈은 숨 쉬듯 흔들리지만 든 자리는 천천히 따라간다 */ const e = this.eye ||= [...eye]; for (let i = 0; i < 3; i++) e[i] += (eye[i] - e[i]) * (1 - exp(-dt / .4)); const S = rest(e);
    /* 왼손은 받치고 오른손은 펜을 쥔다 */ const L = grip(S, 0), P = touch(S, cur[0], cur[1], down ? .001 : .011), l0 = reachOf(L.wrist, 0), r0 = reachOf(P.wrist, 1); this.hands = on ? [l0, r0] : null;
    /* 왼손이 받칠 자리에서 벗어난 만큼 태블릿도 벗어난다 */ const off = [l0[0] - q[2], q[3] - l0[1], q[4] - l0[2]];
    const C = f.C, M = this.chest ||= new T.Matrix4(); M.set(C[0], C[1], C[2], 0, C[3], C[4], C[5], 0, C[6], C[7], C[8], 0, 0, 0, 0, 1); M.multiply(new T.Matrix4().makeTranslation(0, .22, 0)).premultiply(new T.Matrix4().makeTranslation(0, -.22, 0)); const at = S.at.map((v, i) => v + off[i]); this.root.matrix.copy(M).multiply(new T.Matrix4().makeBasis(V(S.X), V(S.Y), V(S.N)).setPosition(V(at))); this.root.matrixWorldNeedsUpdate = true;
    /* 손목을 돌린 정도 */ const B = new T.Matrix4(), turn = new T.Quaternion().setFromRotationMatrix(M); [L, P].forEach((h, n) => { const k = this.grips[n]; k.q.setFromRotationMatrix(B.makeBasis(V(h.h), V(h.t), V(h.c))).premultiply(turn); k.w = this.up; });
    /* 펜은 오른손을 따라간다 */ const Q = this.grips[1].q; this.pen.quaternion.copy(Q); this.pen.position.set(-NIB[0], NIB[1], NIB[2]).applyQuaternion(Q).add(V(P.wrist.map((v, l) => v + q[5 + l] - r0[l])).applyMatrix4(M));
  }
  /* 액정의 네 귀퉁이가 화면에서 놓이는 자리에 맞춰 뒤의 화면을 찌그러뜨린다. el 은 w × h 크기 */
  lay(el, w, h, cam, X, Y) {
    const p = this.corner.map(c => { const v = c.clone().applyMatrix4(this.root.matrixWorld).project(cam); return [(v.x + 1) / 2 * X, (1 - v.y) / 2 * Y]; }), [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, a = (sx * dy2 - dx2 * sy) / D, b = (dx1 * sy - sx * dy1) / D, m = [(x1 - x0 + a * x1) / w, (y1 - y0 + a * y1) / w, 0, a / w, (x3 - x0 + b * x3) / h, (y3 - y0 + b * y3) / h, 0, b / h, 0, 0, 1, 0, x0, y0, 0, 1];
    el.style.transform = `matrix3d(${m.map(v => +v.toFixed(9)).join()})`;
  }
}
