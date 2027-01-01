/* 출정 화면 아래의 한 줄. 고르는 것이 모두 큰 글자로 서 있고, 누른 것은 그 자리에서 옆으로 넓어지며 조정이 딸려 나온다. 창을 따로 띄우지 않는다.
   무엇을 고를 수 있는지는 plan.js 가, 적을 값은 brief.js 가 정하고 여기서는 놓기만 한다 */
import { write } from './words.js'; import { Dials } from './dials.js'; import { Band } from './band.js';
const el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; }, press = (b, on) => b.setAttribute('aria-pressed', on);
/* 펼치면 나오는 것: 고르는 말(plan.js 의 rows)과 그 아래의 줄(dials) */ const ITEMS = [['place', '출발점'], ['when', '때', [['계절', '날짜'], ['시각', '시각']]], ['fall', '눈비', [['눈비', '시간당 눈비']]], ['wind', '바람', [['바람', '바람'], ['풍향', '풍향']]], ['air', '공기', [['기온', '골짜기 기온'], ['공기', '수증기'], ['기온감률', '기온감률']]], ['kit', '장비']], /* 이 안에서만 바뀌는 이름 */ SAY = { 바람: '풍속' };
export class Strip {
  /* plan(), set(고른 것), change(): 휠과 줄로 바꾼 뒤, pile(): 쌓인 눈, yaw(): 산을 보는 쪽, kit(): 장비를 눌렀다, turn(): 열리거나 닫혔다 */
  constructor(root, o) {
    Object.assign(this, { root, o }); this.open = ''; this.dials = new Dials(o.plan, o.change); this.picks = []; this.items = {};
    for (const [k, name, sets] of ITEMS) {
      const box = el('div', { className: 'in' }), head = el('button', { onclick: () => k === 'kit' ? o.kit() : this.show(this.open === k ? '' : k) }, el('small', { textContent: name }), el('b'), el('em')), e = el('div', { className: 'item' }, head, el('div', { className: 'sums' }), el('div', { className: 'grow', inert: true }, box)); e.dataset.k = k; this.items[k] = e;
      for (const [row, dial] of sets ?? []) box.append(el('div', {}, this.pick(row), this.slide(dial))); root.append(e);
    }
    /* 눈비가 시작된 때는 시간띠에서 끈다 */ const b = el('div', { className: 'band' }); this.items.fall.querySelector('.in').append(b); this.band = new Band(b, { plan: o.plan, set: o.set, pile: o.pile, yaw: o.yaw });
  }
  pick(row) { const e = el('p', { className: 'pick' }); e.row = row; this.picks.push(e); return e; }
  slide(name) { const e = this.dials.rows[this.o.plan().dials.findIndex(d => d.name === name)]; if (SAY[name]) e.firstChild.textContent = SAY[name]; return e; }
  show(k) { this.open = k; this.root.classList.toggle('wide', !!k); for (const i in this.items) { const e = this.items[i], on = i === k; e.classList.toggle('open', on); press(e.firstElementChild.matches('button') ? e.firstElementChild : e.querySelector('button'), on); e.querySelector('.grow').inert = !on; } this.o.turn(k); }
  /* 펼친 것의 옆으로 d 칸 */ step(d) { const all = ITEMS.slice(0, 5).map(i => i[0]), i = all.indexOf(this.open); this.show(all[(i + d + all.length) % all.length]); }
  /* all: { 이름: [큰 값, 작은 값, [[라벨, 값]…]] }. 아직 셈하는 중인 값은 빈 글로 오고, 그 자리에 도는 고리를 둔다 */
  draw(all) {
    for (const k in all) { const [a, b, facts = []] = all[k], e = this.items[k], f = e.querySelector('.sums'); write(e.querySelector('button>b'), a); write(e.querySelector('em'), b); /* 긴 이름은 작게 */ e.style.setProperty('--f', a.length > 7 ? 2.3 : a.length > 5 && k === 'place' ? 3.1 : 4); while (f.children.length < facts.length) f.append(el('span', {}, el('small'), el('b'))); while (f.children.length > facts.length) f.lastChild.remove(); facts.forEach(([n, v], i) => { const [x, y] = f.children[i].children; write(x, n); write(y, v); y.classList.toggle('spin', !v); }); }
  }
  /* 고르는 말과 줄. 눌린 단추를 갈아 끼우지 않는다 */
  tell() {
    const P = this.o.plan(), rows = new Map(P.rows); for (const e of this.picks) { const all = rows.get(e.row); while (e.children.length < all.length) e.append(el('button')); while (e.children.length > all.length) e.lastChild.remove(); all.forEach(([t, on, to], i) => { const b = e.children[i]; write(b, t); press(b, on); b.onclick = () => this.o.set(to); }); } this.dials.draw(); this.band.draw(P.falling.kind);
  }
}
