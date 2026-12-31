/* 마우스를 잡고 놓는다. 브라우저에게 Esc 는 마우스를 놓게 하는 키다. Esc 를 누른 채로 잡으면 그 Esc 가 곧바로 도로 놓게 하고, 게임은 멈춘 것으로 안다. 그래서 Esc 에서 손을 뗀 뒤에 잡는다.
   doc 은 문서, el 은 잡을 그림, want() 는 지금 잡아야 하는가, lost() 는 놓쳤을 때 할 일 */
export const SOON = 300;
export class Grip {
  constructor(doc, el, { want, lost, now = () => performance.now() }) { Object.assign(this, { doc, el, want, lost, now, esc: false, busy: false, since: -1e9, /* 방금 Esc 로 이어 날았는가 */ back: false }); }
  get on() { return !!this.doc.pointerLockElement; }
  async take() { if (this.busy || this.esc || this.on || !this.want()) return; this.busy = true; try { await this.el.requestPointerLock({ unadjustedMovement: true }); } catch (e) { if (e?.name === 'NotSupportedError') try { await this.el.requestPointerLock(); } catch { } } this.busy = false; }
  /* 누름과 뗌. Esc 를 떼는 소식은 오지 않을 때가 있으므로 다른 것을 누르면 뗀 것으로 친다 */
  down(code) { if (code === 'Escape') { this.esc = true; return; } this.esc = this.back = false; this.take(); }
  up(code) { if (code !== 'Escape' || !this.esc) return; this.esc = false; this.back = true; this.take(); }
  /* 잡히거나 놓쳤다. 이어 날자마자 놓친 것은 사람이 멈춘 것이 아니라 아까의 Esc 다. 잡지 않은 채로 날다가 다음 누름에서 잡는다 */
  change() { if (this.on) { this.since = this.now(); if (!this.want()) this.doc.exitPointerLock(); return; } const echo = this.back && this.now() - this.since < SOON; this.back = false; if (!echo) this.lost(); }
}
