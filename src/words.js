/* 게임 안에서 고친 글. 원래 글은 코드에 그대로 두고, 화면에 나가는 길목에서 바꿔 끼운다.
   어디에 있던 무슨 글인지로 기억하고, 그때그때 달라지는 숫자는 자리만 기억한다({1}, {2}) */
const NUM = /[+\-−]?\d(?:[\d.,]*\d)?/g, nums = s => s.match(NUM) || [], keyOf = (where, s) => where + '/' + s.replace(NUM, '#');
/* 같은 글이면 건드리지 않고 쓴다 */ export const write = (e, t) => { t = String(t); if (e.said !== t) e.textContent = e.said = t; };
export class Words {
  /* baked: 게임 파일에 구워 둔 것, mine: 이 브라우저에서 고친 것. null 은 원래 글로 되돌렸다는 뜻이다 */
  constructor(baked = {}, mine = {}) { this.baked = baked; this.mine = mine; }
  /* 고칠 수 있는 글인가 */ can(s) { return /\p{L}/u.test(s); }
  of(where, s) { const k = keyOf(where, s), to = k in this.mine ? this.mine[k] : this.baked[k]; if (to == null) return s; const n = nums(s); return to.replace(/\{(\d+)\}/g, (m, i) => n[i - 1] ?? m); }
  /* s 를 to 로 고친다. 비우거나 도로 같게 적으면 원래 글이다 */
  put(where, s, to) { const k = keyOf(where, s), left = nums(s); if (!to.trim() || to === s) { if (k in this.baked) this.mine[k] = null; else delete this.mine[k]; return; } this.mine[k] = to.replace(NUM, m => { const i = left.indexOf(m); if (i < 0) return m; left[i] = null; return `{${i + 1}}`; }); }
  /* 원래 글과 다른 것 모두 */ get all() { return Object.fromEntries(Object.entries({ ...this.baked, ...this.mine }).filter(([, v]) => v !== null)); }
}
