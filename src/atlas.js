/* 맵 파일을 고를 때 불러온다. 파일을 그냥 열어도 되도록 스크립트로 부른다 */
const got = {}; globalThis.LAND = (id, info, text) => { got[id] = [info, text]; };
/* 눌러 담긴 그대로 [설명, 글] */ export async function callLand(id) {
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = `maps/${id}.js`; s.onload = () => { s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('맵 파일을 찾지 못했다. maps 폴더를 게임 파일 옆에 둔다')); }; document.head.append(s); });
  const all = got[id]; delete got[id]; return all;
}
/* 글을 풀어 높이의 바이트로. 화면과 따로 도는 일꾼도 부른다 */
export async function inflate(text) {
  const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}
export async function fetchLand(id) { const [info, text] = await callLand(id); return [await inflate(text), info]; }
