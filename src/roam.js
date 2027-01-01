/* 몸 없이 눈만 다니는 카메라. 아무것에도 부딪히지 않는다. 시안을 둘러보는 도구라 시안 주소에서만 켜진다.
   보는 쪽으로 W S, 옆으로 A D, 위아래로 Space 와 Shift, 빠르기는 휠이다 */
const { min, max, exp, hypot, sin, cos } = Math, TURN = .0021, SLOW = 2, FAST = 600, /* 서 있는 눈의 높이보다 조금 위. 바닥이 이보다 가까우면 선다 */ TALL = 2, /* 몸 가운데의 높이, 몸이 벽에서 떨어져야 하는 거리(섰을 때, 떴을 때) */ MID = 1.1, SIDE = .4, LIMBS = 1;
export class Roam {
  constructor() { this.on = false; this.at = [0, 0, 0]; this.v = [0, 0, 0]; this.pace = 25; }
  start(at) { this.on = true; this.at = [...at]; this.v = [0, 0, 0]; }
  end() { this.on = false; }
  /* 화면 한 장마다. 휠을 굴렸으면 참 */
  frame(con, dt) {
    const { look, key } = con, { dx, dy, dw } = con, h = c => key.has(c) ? 1 : 0; con.dx = con.dy = con.dw = 0; look.yaw -= dx * TURN * con.speed; look.pitch = min(1.54, max(-1.54, look.pitch - dy * TURN * con.speed)); if (dw) this.pace = min(FAST, max(SLOW, this.pace * 1.25 ** dw));
    const a = h('KeyW') - h('KeyS'), b = h('KeyD') - h('KeyA'), c = h('Space') - (h('ShiftLeft') || h('ShiftRight')), { yaw, pitch } = look, d = [-sin(yaw) * cos(pitch) * a + cos(yaw) * b, sin(pitch) * a + c, -cos(yaw) * cos(pitch) * a - sin(yaw) * b], l = max(1, hypot(...d)), k = 1 - exp(-dt * 10);
    for (let i = 0; i < 3; i++) { this.v[i] += (d[i] / l * this.pace - this.v[i]) * k; this.at[i] += this.v[i] * dt; } return !!dw;
  }
  see(view, { yaw, pitch }) { const c = view.cam; c.position.set(...this.at); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.fov = view.fov = view.wide; c.updateProjectionMatrix(); c.updateMatrixWorld(); view.right.setFromMatrixColumn(c.matrixWorld, 0); view.up.setFromMatrixColumn(c.matrixWorld, 1); view.ahead.setFromMatrixColumn(c.matrixWorld, 2).negate(); }
  /* 여기에 몸이 생기면 어디에 놓이나. 바닥이 가까우면 서고(high 0), 아니면 그 자리에 뜬다. 벽에 붙었으면 그만큼 비켜 준다. 무엇의 속이면 null */
  body(g) {
    const n = [0, 0, 0], p = [...this.at]; if (p[1] < g.bed(p[0], p[2], p[1]) || g.gap(p, n) <= 0) return null;
    for (let i = 0; i < 4; i++) { const y = g.bed(p[0], p[2], p[1]), stand = p[1] - y < TALL, q = stand ? [p[0], y + MID, p[2]] : p, d = g.gap(q, n), need = stand ? SIDE : LIMBS; if (d >= need) return { x: p[0], y: p[1], z: p[2], high: stand ? 0 : p[1] - y }; for (let j = 0; j < 3; j++) if (j !== 1 || !stand) p[j] += n[j] * (need - d + .02); }
    return null;
  }
}
