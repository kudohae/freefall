/* 보이는 윙슈트. 물리의 천(wing.js)과 같은 꼭짓점에 옷감을 친다. 판은 셋이다: 가운데(앞의 V자 지퍼 사이와 두 다리 사이), 왼팔 밑, 오른팔 밑.
   판마다 앞면과 뒷면이 있고, 사이에 바람이 들어차 부푼다. 색과 꿰맨 줄은 판의 펼친 그림에 그린다 */
import * as T from 'three'; import { CUTS, corners, corner } from './wing.js'; 
const { sin, min, max, PI, hypot, sqrt, abs, pow } = Math, NU = 23, NV = 25, SIZE = 256, clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const V = q => p => corner(p, q, [0, 0, 0]), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/* 꺾은선 위의 자리(길이로 잰 비율) */
const along = (p, u) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); const d = u * L.at(-1); let i = 1; while (i < p.length - 1 && L[i] < d) i++; return lerp(p[i - 1], p[i], (d - L[i - 1]) / (L[i] - L[i - 1] || 1)); };
/* 세 점을 지나는 부드러운 뒷단 */
const curve = (a, m, b, t) => { const c = [0, 1, 2].map(k => 2 * m[k] - (a[k] + b[k]) / 2), s = 1 - t; return [0, 1, 2].map(k => s * s * a[k] + 2 * s * t * c[k] + t * t * b[k]); };
/* 앞 지퍼 줄에서 몸의 두께의 절반: 목, 가슴, 허리, 엉덩이, 무릎, 발목 */ const GIRTH = [[0, .075], [.12, .145], [.28, .14], [.40, .13], [.68, .09], [1, .07]], girth = u => { let i = 1; while (i < GIRTH.length - 1 && GIRTH[i][0] < u) i++; const [a, x] = GIRTH[i - 1], [b, y] = GIRTH[i]; return mix(x, y, clamp((u - a) / (b - a), 0, 1)); };
/* 날개의 두께: 앞은 둥글고 뒤로 갈수록 얇다 */ const foil = u => 2.6 * (sqrt(u) - u) * (1 - .35 * u) + .06 * (1 - u);

/* ── 옷감 그림. u: 목이나 팔(0)에서 뒷단(1)으로, v: 가운데 판은 왼쪽 지퍼(0)에서 오른쪽 지퍼(1), 팔 판은 지퍼(0)에서 손목(1)으로 ── */
export function paint(cut, dye, part, face) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), S = c.width = c.height = SIZE, P = (v, u) => [v * S, u * S], shape = (col, ...p) => { x.fillStyle = col; x.beginPath(); p.forEach(([v, u], i) => x[i ? 'lineTo' : 'moveTo'](...P(v, u))); x.fill(); }, line = (col, w, ...p) => { x.strokeStyle = col; x.lineWidth = w * S; x.beginPath(); p.forEach(([v, u], i) => x[i ? 'lineTo' : 'moveTo'](...P(v, u))); x.stroke(); }, stitch = 'rgba(0,0,0,.28)';
  if (part === 'arm') {
    x.fillStyle = dye.main; x.fillRect(0, 0, S, S);
    /* 작은 옷은 팔 끝 쪽에 비스듬한 색 띠, 큰 옷은 끝단이 다른 색 */ if (cut === 0) { shape(dye.trim, [.62, 0], [.80, 0], [.52, 1], [.30, 1]); shape(dye.side, [.80, 0], [1, 0], [1, 1], [.52, 1]); } else if (dye.trim !== dye.dark) shape(dye.trim, [.90, .3], [1, .3], [1, 1], [.90, 1]);
    for (let i = 1; i < 7; i++) line(stitch, .008, [i / 7, .1], [i / 7, 1]);
    /* 팔을 감싼 앞단과, 바람이 드는 입 */ shape(dye.dark, [0, 0], [1, 0], [1, .10], [.3, .15], [0, .24]); if (face === 'front') { for (let i = 0; i < 5; i++) shape('#050506', [.30 + i * .13, .035], [.39 + i * .13, .035], [.39 + i * .13, .075], [.30 + i * .13, .075]); } line(dye.trim, .012, [.05, .235], [.3, .152], [1, .102]);
    line(dye.dark, .035, [0, .985], [1, .985]); line(dye.zip, .03, [0, 0], [0, 1]);
  } else {
    x.fillStyle = dye.side; x.fillRect(0, 0, S, S); for (let i = 1; i < 6; i++) line(stitch, .007, [i / 6, .42], [i / 6, 1]);
    if (cut === 0) { /* 다리 사이의 화살 무늬 */ shape(dye.main, [.5, .60], [.92, 1], [.70, 1], [.5, .74], [.30, 1], [.08, 1]); } else if (dye.trim !== dye.side) { shape(dye.trim, [0, .74], [.13, .90], [.10, 1], [0, 1]); shape(dye.trim, [1, .74], [.87, .90], [.90, 1], [1, 1]); }
    if (face === 'front') { /* 배의 바람 드는 입 둘 */ shape('#08090a', [.30, .50], [.44, .50], [.42, .535], [.32, .535]); shape('#08090a', [.56, .50], [.70, .50], [.68, .535], [.58, .535]); } else { /* 등: 어깨부터 허리까지 */ shape(dye.dark, [0, 0], [1, 0], [1, .12], [.5, .2], [0, .12]); }
    line(dye.zip, .035, [0, 0], [0, 1]); line(dye.zip, .035, [1, 0], [1, 1]); line(dye.dark, .03, [0, .985], [1, .985]);
  }
  return c;
}

/* 판 하나의 네 가장자리. 돌려주는 것은 (u, v) → 자리 */
function patch(f, cut, part, zip) {
  const C = f.C, body = (x, y, z) => [C[0] * x + C[1] * y + C[2] * z, C[3] * x + C[4] * y + C[5] * z - .22, C[6] * x + C[7] * y + C[8] * z], c = CUTS[cut], K = [corners(c, 0), corners(c, 1)].map(q => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, V(v)(f)])));
  /* 앞 지퍼: 목에서 가슴과 허리 옆을 지나 다리를 따라 발목까지 */ const seam = n => { const s = n ? 1 : -1, q = K[n]; return [body(s * .06, .27, 0), body(s * .12, .10, 0), body(s * .13, -.08, 0), add(q.H, [s * .06, .02, 0]), add(q.K, [s * .07, 0, 0]), add(q.A, [s * .06, 0, 0])]; };
  if (part === 'body') { const a = seam(0), b = seam(1), t0 = K[0].T, t1 = K[1].T, low = v => { /* 꼬리: 발목에서 내려갔다가 곧게 */ const e = min(1, min(v, 1 - v) / .09), p = v < .5 ? add(K[0].A, [-.06, 0, 0]) : add(K[1].A, [.06, 0, 0]), q = lerp(t0, t1, v); return lerp(p, q, ease(e)); }; return (u, v) => { const L = along(a, u), R = along(b, u), w = pow(u, 5), m = lerp(L, R, v), e = low(v), E = lerp(a[5], b[5], v); return add(m, [e[0] - E[0], e[1] - E[1], e[2] - E[2]], w); }; }
  const n = part, s = n ? 1 : -1, q = K[n], k = 3 + n * 3, left = seam(n), sh = [f.a[k * 3], f.a[k * 3 + 1], f.a[k * 3 + 2]], el = [f.b[k * 3], f.b[k * 3 + 1], f.b[k * 3 + 2]];
  /* 앞단은 팔보다 조금 앞에 선다 */ const out = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d) || 1; return [p[0] - d[1] / l * .052 * s, p[1] + d[0] / l * .052 * s, p[2]]; }, top = [left[0], out(sh, sh, el), out(el, sh, q.W), out(q.W, el, q.W)], hang = [left[0], left[1], left[2], add(left[3], [s * .05, 0, 0])];
  const Top = v => { const p = along(top, v); return zip < 1 ? lerp(along(hang, v), p, zip) : p; }, Low = v => curve(left[5], lerp(left[4], q.N, zip), lerp(left[5], q.G, zip), v), Out = u => lerp(top[3], q.G, u), W0 = Top(1), G0 = Low(1);
  return (u, v) => { const t = Top(v), b = Low(v), l = along(left, u), r = zip < 1 ? lerp(W0, G0, u) : Out(u), c00 = left[0], c01 = W0, c10 = left[5], c11 = G0; return [0, 1, 2].map(i => mix(t[i], b[i], u) + mix(l[i], r[i], v) - (1 - u) * ((1 - v) * c00[i] + v * c01[i]) - u * ((1 - v) * c10[i] + v * c11[i])); };
}
/* 천 안에 든 몸: [토막, 시작의 굵기, 끝의 굵기]. 천은 이것들을 뚫지 못하고 감싼다 */ const LIMBS = [[3, .075, .058], [4, .058, .046], [6, .075, .058], [7, .058, .046], [9, .105, .078], [10, .078, .056], [12, .105, .078], [13, .078, .056]];
const PARTS = [['body', 'body'], [0, 'arm'], [1, 'arm']];
export class Suit {
  constructor(parent) {
    this.meshes = []; for (const [part, kind] of PARTS) for (const face of ['front', 'back']) { const n = NU * NV, g = new T.BufferGeometry(), uv = new Float32Array(n * 2), idx = [], flip = (face === 'front') !== (part === 0); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { uv.set([j / (NV - 1), 1 - i / (NU - 1)], (i * NV + j) * 2); if (i < NU - 1 && j < NV - 1) { const a = i * NV + j, b = a + NV; flip ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); } }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); const m = new T.MeshPhysicalMaterial({ roughness: .7, specularIntensity: .4, side: T.DoubleSide, shadowSide: T.BackSide }); m.onBeforeCompile = s => { /* 얇은 천이라 뒤에서 든 빛이 조금 비친다 */ s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*.08;'); }; const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; parent.add(mesh); this.meshes.push({ mesh, part, kind, face, P: g.attributes.position.array }); }
  }
  /* 화면에서 짚은 곳이 옷의 어느 부위인가. 부위마다 다른 색으로 칠해 보고 그 색을 읽는다 */
  at(hit) { const m = this.meshes.find(m => m.mesh === hit.object); if (!m) return null; const keys = ['main', 'side', 'trim', 'dark', 'zip'], ids = Object.fromEntries(keys.map((k, i) => [k, `rgb(${40 + i * 45},0,200)`])), x = paint(this.cut, ids, m.kind, m.face).getContext('2d'), d = x.getImageData(clamp(hit.uv.x * SIZE | 0, 0, SIZE - 1), clamp((1 - hit.uv.y) * SIZE | 0, 0, SIZE - 1), 1, 1).data; return keys[clamp(Math.round((d[0] - 40) / 45), 0, 4)]; }
  /* 고른 모양과 색으로 물들인다 */
  dress(cut, dye) { this.cut = cut; const made = {}; for (const m of this.meshes) { const k = m.kind + m.face, t = made[k] ||= Object.assign(new T.CanvasTexture(paint(cut, dye, m.kind, m.face)), { colorSpace: T.SRGBColorSpace, anisotropy: 8 }); m.mesh.material.map?.dispose(); m.mesh.material.map = t; m.mesh.material.needsUpdate = true; } }
  /* f: pose() 가 준 틀(몸 좌표), s: {suit, puff, belt}, wind: 바람의 빠르기 */
  update(f, s, wind, time) {
    const on = s.suit > 0; for (const m of this.meshes) m.mesh.visible = on; if (!on) return; const shake = min(1, wind / 45), base = this.base ||= PARTS.map(() => new Float32Array(NU * NV * 7)), wrap = LIMBS.map(([i, r0, r1]) => { const a = [f.a[i * 3], f.a[i * 3 + 1], f.a[i * 3 + 2]], d = [f.b[i * 3] - a[0], f.b[i * 3 + 1] - a[1], f.b[i * 3 + 2] - a[2]]; return [...a, ...d, d[0] * d[0] + d[1] * d[1] + d[2] * d[2], r0, r1 - r0]; });
    PARTS.forEach(([part, kind], w) => { /* 판마다 제가 감싸는 팔다리: 가운데는 두 다리, 옆은 그쪽 팔 */ const body = wrap.filter((_, n) => kind === 'arm' ? n < 4 && (n >> 1 & 1) === part : n > 3), at = patch(f, this.cut, part, kind === 'arm' ? s.belt.zip[part] : 1), B = base[w], sg = part === 0 ? -1 : 1; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) B.set(at(i / (NU - 1), j / (NV - 1)), (i * NV + j) * 7);
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const o = (i * NV + j) * 7, u = i / (NU - 1), v = j / (NV - 1), a = (max(0, i - 1) * NV + j) * 7, b = (min(NU - 1, i + 1) * NV + j) * 7, c = (i * NV + max(0, j - 1)) * 7, d = (i * NV + min(NV - 1, j + 1)) * 7, tx = B[b] - B[a], ty = B[b + 1] - B[a + 1], tz = B[b + 2] - B[a + 2], dx = B[d] - B[c], dy = B[d + 1] - B[c + 1], dz = B[d + 2] - B[c + 2]; let nx = ty * dz - tz * dy, ny = tz * dx - tx * dz, nz = tx * dy - ty * dx; const l = hypot(nx, ny, nz) || 1e-6, g = (nz < 0 ? -1 : 1) / l, flat = clamp(l / .0006, 0, 1); nx = mix(0, nx * g, flat); ny = mix(0, ny * g, flat); nz = mix(1, nz * g, flat);
        /* 두께: 몸 위에서는 몸을 감싸고, 날개에서는 날개 모양이다. 칸마다 볼록하다 */ const hb = girth(u), wide = clamp(l * 160, 0, 1), rib = abs(sin(PI * v * (kind === 'arm' ? 7 : 6))), hw = foil(u) * .062 * (.35 + .65 * s.puff) + .012 * rib * s.puff; let h, sag; if (kind === 'arm') { const k = ease(clamp(v * 1.7, 0, 1)); h = mix(hb, hw * sqrt(max(0, 1 - pow(v, 9))) , k); sag = 4 * v * (1 - v) * u; } else { const e = min(v, 1 - v) * 2, legs = clamp((u - .42) / .16, 0, 1); /* 다리 사이는 다리보다 얇다 */ h = mix(hb * (1 + .12 * sqrt(e)), mix(hb, .045 * (.4 + .6 * s.puff) + .010 * rib * s.puff, ease(clamp(e * 2.4, 0, 1))), ease(legs)) * (1 - .9 * pow(u, 14)); sag = e * legs * u; }
        const wave = sag * (.004 + .045 * (1 - s.puff)) * shake * sin(time * 67 + v * 8 + u * 15 + w * 2), bow = sag * .05 * s.puff * shake * wide; let hi = bow + wave + h, lo = bow + wave - h; for (const [ax, ay, az, bx, by, bz, ll, r0, r1] of body) { const px = B[o] - ax, py = B[o + 1] - ay, pz = B[o + 2] - az, t = clamp((px * bx + py * by + pz * bz) / ll, 0, 1), ex = px - bx * t, ey = py - by * t, ez = pz - bz * t, r = r0 + r1 * t, dn = ex * nx + ey * ny + ez * nz, d2 = (ex * ex + ey * ey + ez * ez - dn * dn) / (r * r * 2.6); if (d2 < 1 && abs(dn) < r * 1.5) { const g = r * 1.1 * (1 - d2); hi = max(hi, g - dn); lo = min(lo, -g - dn); } }
        for (let k = 0; k < 2; k++) { const P = this.meshes[w * 2 + k].P, q = (i * NV + j) * 3, H = k ? hi : lo; P[q] = B[o] + nx * H; P[q + 1] = B[o + 1] + ny * H; P[q + 2] = B[o + 2] + nz * H; } } });
    for (const { mesh: { geometry: g } } of this.meshes) { g.attributes.position.needsUpdate = true; /* 빛을 받지 않는 고스트에는 면의 방향이 필요 없다 */ if (!this.plain) g.computeVertexNormals(); }
  }
}
