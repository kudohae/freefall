/* 목. 1인칭의 눈은 두 눈 사이에 박힌 카메라라서, 머리가 가는 대로 간다. 셈은 모두 가슴에서 잰 각으로 한다
   머리는 가슴에 얹혀 있다: 몸이 꺾이고 구르면 머리도 그대로 실려 간다
   목은 보려는 쪽으로 도로 돌린다: 실려 간 만큼을 알아채고 되돌리는 데 시간(TURN)이 든다. 내가 보려는 쪽을 바꾼 것은 미리 아는 일이라 곧바로 돈다
   목에는 끝이 있다: 가슴 앞에서 REACH 넘게는 못 돌린다. 몸이 뒤집히면 세상도 뒤집혀 보인다
   고개의 좌우는 머리 꼭대기를 축으로 돈다. 그 축은 어깨선에 직각이고, 목이 숙고 젖힐 수 있는 데까지만 하늘을 향한다 */
import * as T from 'three'; const { min, max, exp, hypot, sin, cos, atan2, acos, asin, sqrt, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), turn = a => a - Math.round(a / (2 * PI)) * 2 * PI;
/* 되돌리는 데 드는 시간(초), 목(75도)과 눈동자(30도)가 가는 데까지, 보이는 머리가 도는 데까지(라디안) */ export const TURN = .2, REACH = 1.83, NECK = 1.05;
/* 목을 숙이고 젖히는 끝, 눈은 머리 축에서 이보다 가까이는 못 본다(라디안) */ const BOW = -.7, BACK = 1.83, NEAR = .35, SIN = cos(NEAR) ** 2, WRY = 1.13;
const M = new T.Matrix4(), B = new T.Quaternion(), D0 = new T.Quaternion(), D1 = new T.Quaternion(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), E = new T.Quaternion();
export class Neck {
  constructor() { /* q: 가슴에서 잰 머리, head: 보이는 머리, eye: 세상에서 잰 눈, roll: 어깨선을 따르는 기울기 */ this.q = new T.Quaternion(); this.head = new T.Quaternion(); this.eye = new T.Quaternion(); this.reset(); }
  reset() { this.was = null; this.a = this.roll = 0; this.back = false; }
  /* 가슴에서 잰 쪽 d 를 보는 머리. 축은 어깨선에 직각이고 등 쪽으로 a 만큼 누웠다 */
  toward(d, a, o) { Z.set(-d[0], -d[1], -d[2]); X.set(0, cos(a), sin(a)).cross(Z); if (X.lengthSq() < 1e-8) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); return o.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
  /* R: 몸, C: 몸에서 잰 가슴, look: 보려는 쪽, firm: 디딘 정도, slung: 줄에 매달린 정도. 디디거나 매달린 몸은 허리와 발까지 돌려 어디든 본다 */
  step(R, C, look, firm, slung, dt) {
    const c = this.c ||= new Float64Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = R[i * 3] * C[j] + R[i * 3 + 1] * C[3 + j] + R[i * 3 + 2] * C[6 + j];
    const into = ({ yaw, pitch }) => { const g = [-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)]; return [0, 1, 2].map(j => c[j] * g[0] + c[3 + j] * g[1] + c[6 + j] * g[2]); }, d = into(look), first = !this.was;
    const loose = max(firm, slung), far = REACH + (PI - REACH) * loose, W = X.set(0, 0, -1).applyQuaternion(this.q).clone(), held = d => { const t = acos(clamp(-d[2], -1, 1)); if (t <= far) return d; /* 등 뒤로 넘어간 것은 지금 고개가 돌아간 쪽으로 쫓는다 */ const m = (t - far) / (PI - far), x = d[0] + W.x * m, y = d[1] + W.y * m + 1e-6, k = sin(far) / hypot(x, y); return [x * k, y * k, -cos(far)]; }, h = held(d);
    /* 머리 축은 하늘에 가장 가까운 쪽이다. 어깨선이 곧게 서면 어느 쪽도 아니라 그대로 둔다 */ const up = atan2(c[5], c[4]), flat = c[4] * c[4] + c[5] * c[5], s = h[1] * h[1] + h[2] * h[2]; let to = clamp(up < (BOW + BACK) / 2 - PI ? up + 2 * PI : up, BOW, BACK);
    /* 보는 쪽이 머리 축과 나란해질 수는 없으니 축이 비켜 선다. 가슴 앞으로 보는 길과 어깨 너머로 돌아보는 길 가운데 덜 비키는 쪽으로 간다. 목은 잘 비틀리지 않아서 돌아보는 길이 더 힘들다(WRY). 그래서 등을 아래로 하고 누우면 세상이 거꾸로 선다 */ const e = atan2(h[1], -h[2]), tight = (1 - loose) * clamp((s - .5) / (SIN - .5), 0, 1), room = PI - tight * (PI - asin(min(1, sqrt(SIN / s)))), ways = [0, PI].map(o => clamp(to + (c => c - clamp(c, -room, room))(turn(e + o - to)), BOW, BACK)), cost = ways.map((a, i) => Math.abs(a - to) + WRY * tight * i - (this.back === !!i ? .17 * tight : 0)); this.back = cost[1] < cost[0]; to = ways[+this.back];
    this.a += (to - this.a) * (first ? 1 : 1 - exp(-dt * flat / TURN));
    this.toward(h, this.a, D1); if (first) this.q.copy(D1); else { this.q.premultiply(this.toward(held(into(this.was)), this.a, D0).invert()).premultiply(D1); this.q.slerp(D1, 1 - exp(-dt / (TURN * (1 - firm) + 1e-4))).normalize(); } this.was = { yaw: look.yaw, pitch: look.pitch };
    B.setFromRotationMatrix(M.set(c[0], c[1], c[2], 0, c[3], c[4], c[5], 0, c[6], c[7], c[8], 0, 0, 0, 0, 1)); this.eye.multiplyQuaternions(B, this.q); const n = 2 * acos(min(1, Math.abs(this.q.w))); this.head.copy(this.q); if (n > NECK) this.head.copy(E).slerp(this.q, NECK / n);
    /* 몸 밖에서 볼 때의 기울기: 보는 쪽으로 머리 축을 눌러 편 각. 축이 보는 쪽과 나란할수록 뜻이 없어 천천히 따른다 */ const u = [0, 1, 2].map(i => c[i * 3 + 1] * cos(this.a) + c[i * 3 + 2] * sin(this.a)), { yaw, pitch } = look, a = u[0] * cos(yaw) - u[2] * sin(yaw), b = u[1] * cos(pitch) + (u[0] * sin(yaw) + u[2] * cos(yaw)) * sin(pitch); this.roll = turn(this.roll + turn(atan2(-a, b) - this.roll) * (first ? 1 : 1 - exp(-dt * (a * a + b * b) / .25)));
    return this;
  }
}
