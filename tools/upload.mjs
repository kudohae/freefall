/* 고친 것을 모두 깃헙에 올린다. "깃헙에 올리기.bat" 을 열면 돈다.
   순서: 고친 것을 묶는다 → 깃헙에서 먼저 바뀐 것을 합친다 → 올린다. 어디서 멈추든 고친 것은 이 컴퓨터에 남는다 */
import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), LIMIT = 100 * 1024 * 1024; // 깃헙은 한 파일에 100MB 까지 받는다
const git = (...a) => { const r = spawnSync('git', ['-c', 'core.quotepath=false', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || r.error?.message || '').trim() }; };
const stop = (say, r) => { console.log('\n[멈춤] ' + say); if (r) console.log('\n--- git 이 한 말 ---\n' + [r.out, r.err].filter(Boolean).join('\n')); process.exit(1); };
const must = (r, say) => r.ok ? r.out : stop(say, r), list = s => s.split('\0').filter(Boolean);

const branch = must(git('symbolic-ref', '--short', 'HEAD'), '깃헙과 연결된 폴더가 아니에요.'), url = must(git('remote', 'get-url', 'origin'), '올릴 깃헙 주소가 없어요.');
if (existsSync(join(root, '.git', 'MERGE_HEAD'))) stop('전에 하던 합치기가 끝나지 않았어요. 그것부터 마쳐야 해요.');

must(git('add', '-A'), '고친 파일을 모으지 못했어요.');
const files = list(must(git('diff', '--cached', '--name-only', '--no-renames', '-z'), '고친 파일을 읽지 못했어요.')), big = files.filter(f => existsSync(join(root, f)) && statSync(join(root, f)).size > LIMIT);
if (big.length) { git('reset', '-q'); stop('100MB 가 넘는 파일은 깃헙이 받지 않아요. 아무것도 올리지 않았어요.\n  ' + big.join('\n  ')); }
if (files.length) {
  console.log(`고친 파일 ${files.length}개\n  ` + files.slice(0, 20).join('\n  ') + (files.length > 20 ? `\n  … 그 밖에 ${files.length - 20}개` : ''));
  const d = new Date(), z = n => String(n).padStart(2, '0'); must(git('commit', '-q', '-m', `수정 ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`), '고친 것을 묶지 못했어요.');
}

console.log('\n깃헙 확인 중…');
const again = '고친 것은 이 컴퓨터에 남아 있으니, 이 파일을 다시 열면 이어서 올려요.', there = 'origin/' + branch;
must(git('fetch', '-q', 'origin'), '깃헙에 닿지 못했어요. 인터넷이나 로그인을 확인해 주세요. ' + again);
const has = git('rev-parse', '-q', '--verify', there).ok, count = range => +must(git('rev-list', '--count', range), '깃헙과 견주지 못했어요.');
if (has && count('HEAD..' + there)) {
  console.log('깃헙에서 먼저 바뀐 것을 합치는 중…');
  const r = git('merge', '-q', '--no-edit', there);
  if (!r.ok) { git('merge', '--abort'); stop('같은 곳을 깃헙과 이 컴퓨터에서 다르게 고쳤어요. 어느 쪽을 남길지 정해야 해서 올리지 않았어요. 고친 것은 이 컴퓨터에 그대로 있어요.', r); }
}
if (has && !count(there + '..HEAD')) { console.log('\n새로 올릴 것이 없어요. 깃헙과 똑같아요.'); process.exit(0); }
console.log('올리는 중…');
must(git('push', '-q', '-u', 'origin', branch), '올리지 못했어요. ' + again);
console.log('\n[완료] 깃헙에 올렸어요.\n' + url.replace(/\/\/[^/@]*@/, '//'));
