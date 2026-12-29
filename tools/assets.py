"""에셋 만들기. python3 tools/assets.py
받는 곳: 지형 AWS Terrain Tiles(노르웨이 Kartverket), 몸 MakeHuman, 질감과 하늘 Poly Haven. 원본은 assets/raw, 결과는 assets."""
import io, json, math, os, urllib.request, zlib
import numpy as np
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.makedirs('assets/raw', exist_ok=True)

def get(name, url):
    p = 'assets/raw/' + name
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-build'}), timeout=120) as r: open(p, 'wb').write(r.read())
    return p

# ── 지형. 가운데 5km는 약 5m 간격, 둘레 60km는 약 80m 간격
LAT, LON = 59.0337, 6.5790
def tiles(z, x0, y0, n):
    H = np.zeros((256 * n, 256 * n))
    for j in range(n):
        for i in range(n):
            a = np.asarray(Image.open(get(f'dem_{z}_{x0+i}_{y0+j}.png', f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0+i}/{y0+j}.png')).convert('RGB')).astype(float)
            H[j*256:(j+1)*256, i*256:(i+1)*256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return H
def tile(z): return (LON + 180) / 360 * 2**z, (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) / 2 * 2**z
def pack(H, name):
    q = np.clip(np.round((H + 20) / .05), 0, 65535).astype('<u2'); d = q.copy(); d[:, 1:] = q[:, 1:] - q[:, :-1]   # 옆 칸과의 차이만 적으면 훨씬 작다
    b = d.reshape(-1).view('u1').reshape(-1, 2).T.tobytes(); open(f'assets/{name}.bin', 'wb').write(zlib.compress(b, 9)); print(name, H.shape, os.path.getsize(f'assets/{name}.bin') // 1024, 'KB')
m14 = 156543.034 * math.cos(math.radians(LAT)) / 2**14
X, Y = tile(14); x0, y0 = int(X) - 2, int(Y) - 2; near = tiles(14, x0, y0, 4)
near[near < .4] = -8; pack(near, 'near.raw')
cx, cy = (x0 + 2) / 16, (y0 + 2) / 16   # 가운데의 z10 타일 좌표
fx, fy = int(cx) - 1, int(cy) - 1; far = tiles(10, fx, fy, 3); far[far < 1] = -40; pack(far, 'far')
json.dump({'cell': m14, 'n': 1024, 'farCell': m14 * 16, 'farN': 768, 'farX': (fx - cx) * 256 * m14 * 16, 'farZ': (fy - cy) * 256 * m14 * 16}, open('assets/terrain.json', 'w'))

# ── 질감과 하늘
TEX = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{0}/{0}_diff_1k.jpg'
for out, t in (('cliff', 'marble_cliff_03'), ('rock', 'rock_face_03'), ('ground', 'aerial_grass_rock'), ('aerial', 'aerial_rocks_02')):
    Image.open(get(f't_{t}.jpg', TEX.format(t))).convert('RGB').save(f'assets/{out}.jpg', quality=78)
SKY = 'qwantani_late_afternoon_puresky'; SUN_AZ = 295   # 해 높이 19도. 6월 저녁 시에라그처럼 서북서쪽에 둔다
def hdr(p):
    d = open(p, 'rb').read(); i = d.index(b'\n\n') + 2; j = d.index(b'\n', i); h, w = int(d[i:j].split()[1]), int(d[i:j].split()[3]); p = j + 1; o = np.zeros((h, w, 4), 'u1')
    for y in range(h):
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                n = d[p]; p += 1
                if n > 128: o[y, x:x+n-128, c] = d[p]; p += 1; x += n - 128
                else: o[y, x:x+n, c] = np.frombuffer(d, 'u1', n, p); p += n; x += n
    return o
K = hdr(get(f's_{SKY}.hdr', f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/{SKY}_1k.hdr')); lum = np.ldexp(K[..., :3].astype(float).sum(-1), K[..., 3].astype(int) - 136); sy, sx = np.unravel_index(lum[:256].argmax(), (256, 1024))
az = math.radians(SUN_AZ); K = np.roll(K, int(round((math.atan2(-math.cos(az), math.sin(az)) / 2 / math.pi + .5) * 1024)) - sx, 1); open('assets/sky.bin', 'wb').write(zlib.compress(K.transpose(2, 0, 1).tobytes(), 9))
json.dump({'azimuth': SUN_AZ, 'elevation': 90 - (sy + .5) / 512 * 180}, open('assets/sun.json', 'w'))

# ── 몸. MakeHuman 의 x(왼쪽), y(위), z(앞)를 게임의 x(오른쪽), y(머리), z(등)로
MH = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
V, F, on = [], [], False
for l in open(get('base.obj', MH + '3dobjs/base.obj')):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): on = l.split()[1] == 'body'
    elif l.startswith('f ') and on: F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
V = np.array(V); S = 1.78 / 16.66; sk = json.load(open(get('default.mhskel', MH + 'rigs/default.mhskel')))
def body(p): return np.stack([-p[..., 0] * S, (p[..., 1] - 5.25) * S, -(p[..., 2] - .15) * S], -1)
J = lambda b, e='head': body(V[sk['joints'][sk['bones'][b][e]]].mean(0))
W = json.load(open(get('default_weights.mhw', MH + 'rigs/default_weights.mhw')))['weights']
PART = ['head', 'chest', 'pelvis', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shankL', 'footL', 'thighR', 'shankR', 'footR']
def part(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; n = b.split('.')[0]
    for k, p in (('upperarm', 'uarm'), ('lowerarm', 'farm'), ('wrist', 'hand'), ('finger', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shank'), ('foot', 'foot'), ('toe', 'foot')):
        if n.startswith(k): return PART.index(p + s)
    if n.startswith(('neck01', 'spine01', 'spine02', 'spine03', 'clavicle', 'shoulder', 'breast')): return 1
    if n in ('root', 'spine04', 'spine05', 'pelvis'): return 2
    return 0
w = np.zeros((len(V), 15))
for b, l in W.items():
    for i, x in l: w[i, part(b)] += x
used = np.unique(np.concatenate(F)); new = -np.ones(len(V), int); new[used] = np.arange(len(used)); F = [[new[i] for i in f] for f in F]
P = body(V[used]); w = w[used]; w /= w.sum(1, keepdims=True)
nb = [set() for _ in used]
for f in F:
    for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
ii = np.concatenate([[i] * len(s) for i, s in enumerate(nb)]).astype(int); jj = np.concatenate([list(s) for s in nb]).astype(int); deg = np.bincount(ii, minlength=len(P))
def lap(A): return np.stack([np.bincount(ii, A[jj, k], len(P)) / deg for k in range(A.shape[1])], 1) - A
tri = np.array([t for f in F for t in ((f[0], f[1], f[2]), (f[0], f[2], f[3]))])
def normals(P):
    n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, tri[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
hand = w[:, [5, 8]].sum(1); foot = w[:, [11, 14]].sum(1); head = w[:, 0]; suit = np.clip(1 - hand - foot * .5 - head, 0, 1)
for _ in range(4): suit = suit + .5 * lap(suit[:, None])[:, 0]
# 옷은 살의 굴곡을 덮고, 신발은 발가락을 덮는다
for _ in range(26): P += lap(P) * (.5 * np.clip(suit, 0, 1))[:, None]; P -= lap(P) * (.42 * np.clip(suit, 0, 1))[:, None]
for _ in range(60): P += lap(P) * (.5 * np.clip(foot * 1.4 - .3, 0, 1))[:, None]
N = normals(P); P += N * (.013 * np.clip(suit, 0, 1) + .012 * np.clip(foot, 0, 1) + .002 * hand)[:, None]
top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True)
region = np.where(head > .5, 3, np.where(hand > .5, 1, np.where(foot > .5, 2, 0)))
keep = ~np.all(region[tri] == 3, axis=1) | (P[tri][:, :, 1].min(1) < .12); tri = tri[keep]   # 헬멧 안의 얼굴은 그리지 않는다
rest = {'shoulderL': J('upperarm01.L'), 'elbowL': J('lowerarm01.L'), 'wristL': J('wrist.L'), 'hipL': J('upperleg01.L'), 'kneeL': J('lowerleg01.L'), 'ankleL': J('foot.L'), 'neck': J('neck02'), 'crown': J('head', 'tail'), 'waist': J('spine03'), 'fingerL': J('finger3-1.L'), 'toeL': J('toe2-1.L')}
print({k: v.round(3).tolist() for k, v in rest.items()}); lo, hi = P[region == 3].min(0), P[region == 3].max(0); print('head', lo.round(3), hi.round(3), 'verts', len(P), 'tris', len(tri))
buf = P.astype('<f4').tobytes() + top.astype('u1').tobytes() + np.round(tw * 255).astype('u1').tobytes() + region.astype('u1').tobytes() + b'\0' * (-len(P) % 4) + tri.astype('<u2').tobytes()
open('assets/body.bin', 'wb').write(zlib.compress(buf, 9))
json.dump({'verts': len(P), 'tris': len(tri), 'rest': {k: v.round(4).tolist() for k, v in rest.items()}, 'headLo': lo.round(4).tolist(), 'headHi': hi.round(4).tolist()}, open('assets/body.json', 'w'))
