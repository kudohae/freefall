/* 부딪히는 장면의 차례. 부딪힐지를 미리 점치지 않는다. 부딪힌 걸음을 물러 그 직전의 몸에서 이어 가므로 언제나 맞다. 화면은 모른다 */
/* 구르는 몸, 그 위의 글자, 소리까지 끊긴 암전이 이어지는 시간(초). 사이는 뚝 끊긴다 */ const CUTS = [['limp', 1.5], ['title', .9], ['black', .5]];
/* 글자가 뜰 때 몸의 시간이 흐르는 빠르기. 다 멈추지는 않는다 */ const SLOW = .05;
export class Ending {
  constructor() { this.t = -1; } get on() { return this.t >= 0; } start() { this.t = 0; } stop() { this.t = -1; }
  /* 몸의 시간이 흐르는 빠르기. 제 빠르기로 부딪혀서 글자가 뜰 때까지 점점 느려진다 */ get pace() { const k = Math.min(1, Math.max(0, this.t / CUTS[0][1])); return SLOW + (1 - SLOW) * (1 - k * k * (3 - 2 * k)); }
  step(dt) { let t = this.t += dt; for (const [name, long] of CUTS) { if (t < long) return name; t -= long; } this.stop(); return 'end'; }
}
