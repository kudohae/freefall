/* 부딪히는 장면. 부딪힐지를 미리 점치지 않는다. 부딪힌 걸음을 물러 그 직전에서 멈추므로 언제나 맞다. 화면은 모른다 */
/* 얼린 그림만, 글자, 암전이 이어지는 시간(초). 사이는 모두 뚝 끊긴다 */ const CUTS = [['still', .45], ['title', .9], ['black', .5]];
export class Ending {
  constructor() { this.t = -1; } get on() { return this.t >= 0; } start() { this.t = 0; } stop() { this.t = -1; }
  step(dt) { let t = this.t += dt; for (const [name, long] of CUTS) { if (t < long) return name; t -= long; } this.stop(); return 'end'; }
}
