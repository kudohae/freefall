/* 기록을 파일 하나로 내보내고 가져온다. 모든 맵의 비행과 녹화, 지정한 자리, 리더보드 열쇠가 들어간다 */
import { pack, unpack, proper } from './parcel.js'; import { path } from './league.js';
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function save(vault, store) {
  await vault.ready; const flights = []; for (const f of vault.list) { let tape = null; if (f.taped) try { tape = b64(await pack(await vault.tape(f))); } catch { /* 읽지 못하는 녹화는 요약만 남긴다 */ } const { id, ...o } = f; flights.push({ ...o, taped: !!tape, tape }); }
  return JSON.stringify({ freefall: 1, when: Date.now(), me: store.get('me', null), own: store.get('own', {}), flights });
}
/* 이미 있는 비행은 건너뛴다. 가져온 수와 건너뛴 수를 돌려준다. 우리 파일이 아니면 던진다 */
export async function load(text, vault, store) {
  const o = JSON.parse(text); if (o?.freefall !== 1 || !Array.isArray(o.flights)) throw new Error('다른 파일'); await vault.ready; let added = 0, same = 0, bad = 0; const was = new Set(vault.list.map(f => `${f.map} ${f.when} ${f.t}`));
  /* 오래된 것부터 넣는다 */ for (const g of [...o.flights].sort((a, b) => a?.when - b?.when)) {
    const f = proper(g); if (!f || !Number.isFinite(g.when)) { bad++; continue; } if (was.has(`${f.map} ${g.when} ${g.t}`)) { same++; continue; } let tape = null; if (typeof g.tape === 'string') try { tape = await unpack(raw(g.tape)); } catch { bad++; continue; }
    Object.assign(f, { t: g.t, when: g.when, done: !!g.done, taped: !!tape, long: Number.isFinite(g.long) ? g.long : 0, line: tape ? path(g.line) : null }); if (typeof g.sent === 'string') f.sent = g.sent.slice(0, 40); /* 루트의 번호는 비어 있으면 그대로, 차 있으면 다음 번호로 */ const p = Number.isInteger(g.p) && g.p > 0 && tape && f.done ? g.p : 0; if (p && !vault.of(f.map).some(m => m.p === p)) f.p = p; await vault.add(f, tape); if (p && !f.p) vault.route(f); added++;
  }
  /* 이 브라우저에 이름이 없을 때만 이어받는다 */ if (!store.get('me', null)?.name && /^[0-9a-f]{64}$/.test(o.me?.key) && typeof o.me.name === 'string') store.set('me', { key: o.me.key, name: o.me.name });
  const own = store.get('own', {}); let moved = false; for (const [k, s] of Object.entries(o.own ?? {})) if (!own[k] && [s?.x, s?.z, s?.deg].every(Number.isFinite)) { own[k] = { x: s.x, z: s.z, deg: s.deg, ...[s.to?.x, s.to?.z].every(Number.isFinite) && { to: { x: s.to.x, z: s.to.z } } }; moved = true; } if (moved) store.set('own', own); return { added, same, bad };
}
