/* 게임 소스는 그대로 두고, 묶을 때 땅과 하늘만 새것으로 바꿔 끼운다 */
import fs from 'node:fs'; import path from 'node:path'; const here = f => path.resolve('tools/mass/' + f);
const edits = {
  'main.js': [
    [`const info = json('terrain'), bodyInfo = json('body-info'), [nb, fb, bb, font] = await Promise.all(['near', 'far', 'body', 'font'].map(open));`, `const bodyInfo = json('body-info'), [bb, font] = await Promise.all(['body', 'font'].map(open));`],
    [`const ground = new Ground(unpack(nb, info.n), unpack(fb, info.farN), info), sun = sunDir(SUN);`, `const P = nature(LAND.seed, LAND.over), ground = new Ground(P), W = weather(P), sun = sunDir(W.sun);`],
    [`blow.postMessage({ near: ground.near, far: ground.far, info, sun`, `blow.postMessage({ P, sun`],
    [`st = atmosphere(sun)`, `st = sky(sun, W)`], [`scene.fog = haze(st, sun);`, `scene.fog = haze(st, sun); scene.fog.density = W.fog;`],
    [`aerial: raw('aerial') }, sun); scene.add(world.grp); await wait();`, `aerial: raw('aerial'), carver: code('carver') }, sun); scene.add(world.grp); { /* 햇빛의 색과 눈의 적응은 그 땅의 공기에서 나온다 */ /* 눈은 해의 빛깔에도 반쯤 익는다 */ const w0 = world.light, y0 = w0[0] * .3 + w0[1] * .6 + w0[2] * .1, c = w0.map(v => y0 * (v / y0) ** .5), L = 7.2, E = (c[0] * .3 + c[1] * .6 + c[2] * .1) * L * .55 + (st.mean[0] * .3 + st.mean[1] * .6 + st.mean[2] * .1) * 1.7; lamp.color.setRGB(...c.map(v => v / Math.max(...c))); lamp.intensity = L * Math.max(...c); globalThis.EYE = 1.9 / E * (1.05 - .25 * world.D.pale[1]); } await wait();`],
    [`const cx = ground.inside(b.x[0], b.x[2]) ? world.info.image.data[(Math.floor((b.x[2] + ground.half) / ground.cell) * ground.n + Math.floor((b.x[0] + ground.half) / ground.cell)) * 4 + 2] / 255 : 1, high = clamp((b.x[1] - ground.height(b.x[0], b.x[2])) / 160, 0, 1);`, `const cx = world.lit(b.x[0], b.x[1] + 1, b.x[2]), high = 0;`],
    [`map(ground, world.info.image.data,`, `map(ground, null,`],
    [`ground.normal(x[0], x[2])[1] > .82`, `ground.normal(x[0], x[2], undefined, undefined, ground.bed(x[0], x[2], x[1]))[1] > .82`],
    [`high = max(0, x[1] - ground.height(x[0], x[2]) - p.stand)`, `high = max(0, x[1] - ground.height(x[0], x[2], x[1] + .5) - p.stand)`],
    [`const LANE = { home: [-300, 1900, 150, 1.27], gear: [-900, 1500, -200, 1.2] };`, `const LANE = { home: [...LAND.lane, 1.27], gear: [...LAND.lane, 1.2] };`],
    [`player.f.x[1] < (lane === 'gear' ? 800 : 1150)`, `player.f.x[1] < LAND.lane[1] - 700`], [`ex: 1.08,`, `ex: EYE,`], [`ex: .62, ap: 1`, `ex: EYE * .57, ap: 1`], [`ex: .55, ap: 1`, `ex: EYE * .5, ap: 1`], [`ex: .82 }`, `ex: EYE * .76 }`],
    [`import { Ground, unpack, HOME } from './ground.js';`, `import { Ground, HOME, nature } from './ground.js'; import { sky, weather } from './sky.js';`]
  ],
  'blow.js': [[`{ near, far, info, sun, seed }`, `{ P, sun, seed }`], [`new Ground(near, far, info)`, `new Ground(P)`]],
  'air.js': [[`this.g.height(x, z)`, `this.g.height(x, z, y + 1.5)`], [`this.g.normal(x, z, [0, 0, 0], 12)`, `this.g.normal(x, z, [0, 0, 0], 12, y - h)`]],
  'canopy.js': [[`ground.height(x[0] + p[0], x[2] + p[2]) + .04`, `ground.height(x[0] + p[0], x[2] + p[2], x[1] + 1) + .04`], [`ground.height(x[0], x[2]) < 9`, `ground.height(x[0], x[2], x[1] + 1) < 9`], [`ground.height(x[0] + p[0], x[2] + p[2]) + .03`, `ground.height(x[0] + p[0], x[2] + p[2], x[1] + 1) + .03`]],
  'chute.js': [[`y = x[1] + r[1] - g.height(X, Z);`, `gy = g.height(X, Z, x[1] + r[1] + 1.5), y = x[1] + r[1] - gy;`], [`g.wet(X, Z)`, `g.wet(X, Z, x[1] + r[1] + 1.5)`], [`g.normal(X, Z)`, `g.normal(X, Z, undefined, undefined, gy)`]],
  'legs.js': [[`dy = g.bed(x, z) - H[1]`, `dy = g.bed(x, z, H[1]) - H[1]`], [`this.p = [p[0], g.bed(p[0], p[1]), p[1]]; g.normal(p[0], p[1], this.n, .25);`, `this.p = [p[0], g.bed(p[0], p[1], this.hip[1]), p[1]]; g.normal(p[0], p[1], this.n, .25, this.p[1]);`], [`g.bed(x[0] + r[0], x[2] + r[2])`, `g.bed(x[0] + r[0], x[2] + r[2], x[1] + .6)`], [`y = g.bed(c[0], c[1])`, `y = g.bed(c[0], c[1], H[1])`], [`g.normal(c[0], c[1], n, .25)`, `g.normal(c[0], c[1], n, .25, y)`],
    [`y = p[1] - g.bed(p[0], p[2]); let gap;`, `by = g.bed(p[0], p[2], p[1] + .4), y = p[1] - by; let gap;`], [`g.normal(p[0] + d[0] * t, p[2] + d[2] * t, n, .25)`, `g.normal(p[0] + d[0] * t, p[2] + d[2] * t, n, .25, p[1] + d[1] * t)`], [`g.normal(p[0], p[2], n, .25)`, `g.normal(p[0], p[2], n, .25, by)`]],
  'player.js': [[`wet: this.g.wet(f.x[0], f.x[2])`, `wet: this.g.wet(f.x[0], f.x[2], f.x[1])`]],
  'view.js': [[`lift = this.g.height(p[0] + d[0], p[2] + d[2]) + .35`, `lift = this.g.height(p[0] + d[0], p[2] + d[2], p[1] + 1.6) + .35`], [`this.g.height(c.position.x, c.position.z)`, `this.g.height(c.position.x, c.position.z, c.position.y + 1)`]]
};
export const swap = { name: 'swap', setup(b) { b.onResolve({ filter: /\/(ground|land|sky)\.js$/ }, a => a.importer.includes('mass') && !a.path.startsWith('./') ? undefined : /src[\\/]/.test(a.importer) ? { path: here(path.basename(a.path)) } : undefined); b.onLoad({ filter: /[\\/]src[\\/]\w+\.js$/ }, a => { let s = fs.readFileSync(a.path, 'utf8'); for (const [x, y] of edits[path.basename(a.path)] || []) { if (s.split(x).length !== 2) throw Error(`${path.basename(a.path)}: 바꿀 곳이 ${s.split(x).length - 1}개다: ${x.slice(0, 60)}`); s = s.replace(x, () => y); } return { contents: s, loader: 'js' }; }); } };
