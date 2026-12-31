# 리더보드 서버

Cloudflare Workers(코드)와 D1(표)에서 돈다. 무료 요금제로 시작한다.

**열려 있다(2026-12-31)**: `https://freefall-board.kudohoi21.workers.dev`. 코드를 고친 뒤에는 `server` 폴더에서 `npx wrangler deploy`만 다시 하면 된다.

## 처음 여는 차례
`server` 폴더의 터미널에서 한 줄씩 돌린다. `npx`는 처음에 Cloudflare의 도구(wrangler)를 내려받는다.

1. `npx wrangler login`: 브라우저가 열리면 직접 로그인한다.
2. `npx wrangler d1 create freefall-board`: 나온 `database_id`를 `wrangler.toml`에 적는다.
3. `npx wrangler d1 execute freefall-board --remote --file=schema.sql`: 표를 만든다.
4. `npx wrangler deploy`: 나온 주소(`https://freefall-board.….workers.dev`)를 `src/league.js`의 `SERVER`에 적는다.
5. 게임 폴더에서 `npm run build`.

`SERVER`가 비어 있으면 게임에 리더보드가 나오지 않는다.

## 이 컴퓨터에서 돌려 보기
`node server/local.mjs`를 켜고, 게임의 개발자 콘솔에서 `freefall.store.set('server', 'http://localhost:8787')`을 적은 뒤 새로고침한다. 끝나면 `localStorage.removeItem('freefall.server')`.

## 관리
- 기록 하나 지우기: `npx wrangler d1 execute freefall-board --remote --command "DELETE FROM flights WHERE id = '…'"` (`tapes`도 같은 id로 지운다)
- 비행의 물리나 점수 셈이 바뀌면 `src/parcel.js`의 `VER`를 올리고 서버와 게임을 함께 새로 낸다. 옛 기록은 남지만 순위에는 새 번호끼리만 선다.

## 정한 것
- 계정이 없다. 처음 올릴 때 닉네임을 정하면 게임이 열쇠(난수 32바이트)를 만들어 브라우저에 둔다. 서버는 간 값(SHA-256)만 적는다. 열쇠를 잃으면 그 이름은 되찾을 수 없다. "내보내기" 파일에 열쇠가 들어간다.
- 한 사람이 맵마다, 땅과 공중마다 둘까지 둔다: 가장 오래 난 것과 점수가 가장 높은 것.
- 비행 시간, 속도, 거리, 활공비, 길은 녹화에서 다시 잰다(`src/referee.js`). **스릴 점수와 최소 이격은 확인하지 못한다.** 산의 겉면이 있어야 셀 수 있는데 서버에는 산이 없다.
- 하루 100번, 녹화 10분, 한 통 1.5MB까지. 접속 주소(IP)는 적지 않는다.
