-- 리더보드의 표. 여러 번 돌려도 괜찮다
-- id 는 게임이 만든 열쇠를 갈아 만든 값이다. 열쇠는 적지 않는다. fold 는 크기와 띄어쓰기를 뺀 이름이다. day, used: 그날 올린 횟수
CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL, fold TEXT NOT NULL UNIQUE, born INTEGER NOT NULL, day INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0);
-- 한 사람이 맵마다, 땅과 공중마다 둘까지 둔다: 가장 오래 난 것과 점수가 가장 높은 것
CREATE TABLE IF NOT EXISTS flights (id TEXT PRIMARY KEY, player TEXT NOT NULL, map TEXT NOT NULL, high INTEGER NOT NULL, ver INTEGER NOT NULL, t REAL NOT NULL, sum INTEGER NOT NULL, born INTEGER NOT NULL, hash TEXT NOT NULL UNIQUE, meta TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS by_time ON flights (map, high, ver, t);
CREATE INDEX IF NOT EXISTS by_sum ON flights (map, high, ver, sum);
CREATE INDEX IF NOT EXISTS by_player ON flights (player, map);
-- 녹화는 크므로 따로 둔다
CREATE TABLE IF NOT EXISTS tapes (id TEXT PRIMARY KEY, data BLOB NOT NULL);
