/* 출발점마다의 최고점. 살아서 내려선 비행만 적는다. 점수를 재는 식이 바뀌면 옛 점수와 견줄 수 없으므로 새로 시작한다 */
import { REACT, VEER, STEADY, RIGHT, POINT } from './thrill.js';
export const RULE = [REACT, VEER, STEADY, RIGHT, POINT].join();
export class Records {
  constructor(store, rule = RULE) { this.store = store; this.rule = rule; const old = store.get('records', null); this.all = old?.rule === rule && old.best ? old.best : {}; }
  best(map, spot) { return this.all[map]?.[spot]?.sum ?? 0; }
  /* one: { sum 쌓은 스릴, 그 밖에 적어 둘 것 }. 최고점이면 적고 참 */
  add(map, spot, one) { if (!(one.sum * POINT >= 1) || one.sum <= this.best(map, spot)) return false; (this.all[map] ||= {})[spot] = one; this.store.set('records', { rule: this.rule, best: this.all }); return true; }
}
