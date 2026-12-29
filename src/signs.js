/* 세상 속에 서 있는 큰 글자. 사람 뒤에 서고, 앞의 것에 가린다 */
import * as T from 'three'; const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const FACE = '"Pretendard Sub","Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif';
const Q = new T.Vector3();
export class Sign {
  constructor(scene, text, weight = 900) { this.weight = weight; this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide })); this.mesh.visible = false; this.mesh.frustumCulled = false; scene.add(this.mesh); this.say(text); }
  /* 글을 바꾼다 */ say(text) { if (text === this.text) return; this.text = text; const { weight } = this, c = document.createElement('canvas'), x = c.getContext('2d'), f = `${weight} 400px ${FACE}`, set = () => { x.font = f; x.letterSpacing = '-18px'; x.fillStyle = '#fff'; x.textBaseline = 'middle'; }; set(); c.width = Math.ceil(x.measureText(text).width + 40); c.height = 480; set(); x.fillText(text, 20, 250); const m = new T.CanvasTexture(c); m.anisotropy = 16; m.colorSpace = T.SRGBColorSpace; m.generateMipmaps = true; m.minFilter = T.LinearMipmapLinearFilter; this.wide = c.width / 480; const { material: q } = this.mesh; q.map?.dispose(); if (!q.map) q.needsUpdate = true; q.map = m; }
  hide() { this.mesh.visible = false; }
  /* 눈앞 거리 d, 화면 한가운데에서 (x, y)만큼. x와 y는 화면의 폭과 높이를 1로 잰다. size 는 그 거리에서의 높이(m) */
  put(cam, d, x, y, size, light = 1, clear = 1) { const m = this.mesh, h = 2 * d * Math.tan(cam.fov * Math.PI / 360), q = cam.quaternion; m.visible = clear > .01; m.position.copy(cam.position).addScaledVector(Q.set(0, 0, -1).applyQuaternion(q), d).addScaledVector(Q.set(1, 0, 0).applyQuaternion(q), h * cam.aspect * x).addScaledVector(Q.set(0, 1, 0).applyQuaternion(q), h * y); m.quaternion.copy(q); m.scale.set(size * this.wide, size, 1); m.material.color.setScalar(light); m.material.opacity = clamp(clear, 0, 1); }
  /* 화면 폭의 w 만큼 차지하는 크기 */ fit(cam, d, w, tall = 1) { const h = 2 * d * Math.tan(cam.fov * Math.PI / 360); return Math.min(h * cam.aspect * w / this.wide, h * tall); }
}
