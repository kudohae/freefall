/* 낙하산에 매달린 사람의 두 손. 게임은 손을 대신 움직여 주지 않으므로, 시험에서 가려는 쪽(yaw)과 멈추려는 뜻(flare 0~1)을 플레이어처럼 손으로 옮긴다 */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function hands(p, I, yaw = I.yaw, flare = 0) {
  const c = p.f.chute; if (!c.out || c.grip[0] < 1 || c.grip[1] < 1) { I.set.LH = I.set.RH = null; return I; }
  const rate = c.R[3] * c.w[0] + c.R[4] * c.w[1] + c.R[5] * c.w[2], to = clamp(wrap(yaw - c.heading) * 3 - rate * 1.2 - c.R[3], -1, 1), arm = x => ({ open: 1 - clamp(flare + x, 0, 1), far: 1 }); I.set.LH = arm(to); I.set.RH = arm(-to); return I;
}
/* 두 손을 똑같이, 또는 한 손만 내린다(0~1) */
export const down = (I, l, r) => { I.set.LH = l === null ? null : { open: 1 - l, far: 1 }; I.set.RH = r === null ? null : { open: 1 - r, far: 1 }; return I; };
