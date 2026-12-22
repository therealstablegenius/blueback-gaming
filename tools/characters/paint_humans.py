#!/usr/bin/env python3
"""Paints the shared human textures from the 3D shape itself (numpy, scipy, Pillow). No photographs are used.

  python3 paint_humans.py --mh /path/to/makehuman/data --out <floor>/kc3d
skin_male / skin_female.webp  tone multiplier around mid grey (the game tints it with each character's skin colour)
skin_normal.webp              pores, lip lines, knuckles      eye.webp  iris + sclera      weave.webp  tileable twill normal
"""
import argparse, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
ap = argparse.ArgumentParser(); ap.add_argument('--mh', required=True); ap.add_argument('--out', required=True); A = ap.parse_args(); os.makedirs(A.out, exist_ok=True)
sys.argv = ['x', '--mh', A.mh, '--out', '/tmp', '--only', 'none']
import shape_humans as S
N = 2048; step = S.step
q = [x for x in S.FACES['body']]; T = np.array([[f[0], f[i], f[i + 1]] for f in q for i in (1, 2)]); vi, ti = T[..., 0], T[..., 1]

def raster(A_, ):
    """Interpolate per-vertex attributes over the uv layout."""
    out = np.zeros((N, N, A_.shape[1]), 'f4'); hit = np.zeros((N, N), bool)
    for v, t in zip(vi, ti):
        p = S.VT[t] * N; p[:, 1] = N - p[:, 1]; lo = np.maximum(np.floor(p.min(0) - 1).astype(int), 0); hi = np.minimum(np.ceil(p.max(0) + 1).astype(int), N - 1)
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); a, b, c = p; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        w0 = ((b[1] - c[1]) * (x + .5 - c[0]) + (c[0] - b[0]) * (y + .5 - c[1])) / d; w1 = ((c[1] - a[1]) * (x + .5 - c[0]) + (a[0] - c[0]) * (y + .5 - c[1])) / d; w2 = 1 - w0 - w1; k = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
        yy, xx = y[k], x[k]; out[yy, xx] = w0[k][:, None] * A_[v[0]] + w1[k][:, None] * A_[v[1]] + w2[k][:, None] * A_[v[2]]; hit[yy, xx] = True
    return out, hit
def spread(img, hit):
    i = ndi.distance_transform_edt(~hit, return_distances=False, return_indices=True); return img[tuple(i)]
def fbm(p, f, seed, o=4):
    r = np.zeros(p.shape[:-1], 'f4'); a = 1.; flat = p.reshape(-1, 3)
    for k in range(o): r += a * S.noise(flat * f, seed + k).reshape(r.shape); a *= .55; f *= 2.1
    return r / 2
def mag(names):
    m = sum(np.linalg.norm(S.target(n), axis=1) for n in names); return m / m.max()

lips = mag(['mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr']); lid = mag([f'expression/units/african/eye-{s}-closure' for s in ('left', 'right')])
hand = S.wsum('wrist.L') + S.wsum('wrist.R'); head = S.wsum('head') + S.wsum('neck01')
rng = np.random.default_rng(7); heights = None
for sex in ('male', 'female'):  # the head, hands and chest share one layout
    P = S.macro(dict(S.CAST['marcus' if sex == 'male' else 'tasha'], face={})); nrm = np.zeros_like(P); f = np.cross(P[vi[:, 1]] - P[vi[:, 0]], P[vi[:, 2]] - P[vi[:, 0]])
    for k in range(3): np.add.at(nrm, vi[:, k], f)
    nrm = S.unit(nrm); eye = [np.array(P[np.unique([c[0] for q in S.FACES[g] for c in q])]) for g in ('helper-l-eye', 'helper-r-eye')]; ec = np.array([(e.min(0) + e.max(0)) / 2 for e in eye]); er = np.ptp(eye[0], 0).max() / 2
    palm = np.zeros(S.NV)
    for s, k in (('L', 1), ('R', -1)): palm += S.wsum('wrist.' + s) * step(.1, .8, -nrm[:, 1])
    M, hit = raster(np.c_[P, nrm, lips, lid, hand, head, palm]); M = spread(M, hit); p = M[..., :3]; n = M[..., 3:6]; lp, ld, hn, hd, pm = [M[..., 6 + i] for i in range(5)]; face = hd * step(0, .3, n[..., 2])
    x = np.abs(p[..., 0]); ex, ey, ez = abs(ec[0]); rel = (x - ex) / er; ry = (p[..., 1] - ec[0][1]) / er; near = step(ez - 1.2, ez - .4, p[..., 2]) * face
    c = np.full((N, N, 3), .66, 'f4')
    # blood, melanin and oil: three scales of soft variation
    big, mid, fine = fbm(p, 1.6, 3), fbm(p, 7, 11), fbm(p, 34, 23, 3); c *= (1 + .055 * big + .035 * mid + .028 * fine)[..., None]
    red = near * (np.exp(-((rel - .35) / 1.3) ** 2 - ((ry + 2.1) / 1.1) ** 2) * .6 + np.exp(-(x / (.9 * er)) ** 2 - ((ry + 2.0) / .8) ** 2) * .7); c *= 1 + red[..., None] * np.array([.10, -.03, -.05])
    forehead = near * step(1.6, 3.2, ry); c *= 1 + (forehead * .05)[..., None]
    # sockets and lids: darker, warmer
    sock = near * np.exp(-(rel / 1.55) ** 2 - ((ry + .05) / 1.05) ** 2); c *= 1 - sock[..., None] * np.array([.20, .25, .26])
    under = near * np.exp(-((rel + .1) / 1.1) ** 2 - ((ry + 1.25 + .12 * rel ** 2) / .28) ** 2); c *= 1 - under[..., None] * np.array([.10, .12, .10])
    # lash line: hugs the lid opening
    lidv = np.unique(vi[np.isin(vi, np.where(lid > .02)[0]).any(1)]); edges = np.sort(np.vstack([[[f0[i], f0[(i + 1) % 4]] for i in range(4)] for f0 in [[k[0] for k in qd] for qd in q]]), 1); u, cnt = np.unique(edges, axis=0, return_counts=True); rim = np.unique(u[cnt == 1]); rim = rim[(np.linalg.norm(P[rim][:, None] - ec[None], axis=2).min(1) < er * 1.6)]
    if len(rim) < 6:   # closed lid pocket: take the lid vertices that touch the eyeball
        r0 = np.linalg.norm(P[:, None] - ec[None], axis=2).min(1); rim = np.where((r0 < er * 1.06) & (lid > .15))[0]
    d = cKDTree(P[rim]).query(p.reshape(-1, 3))[0].reshape(N, N) / er; up = step(-.25, .35, ry); lash = np.exp(-(d / (.13 + .07 * up * (sex == 'female'))) ** 2) * near * (.45 + .5 * up); c *= 1 - .88 * lash[..., None]
    # brows: individual hairs swept outward along an arch
    t = np.clip((rel + 1.45) / 3.2, 0, 1); arch = (1.48 if sex == 'male' else 1.55) + .34 * np.sin(np.pi * np.clip(t * .82, 0, 1)) - .30 * step(.7, 1, t); w = (.33 if sex == 'male' else .22) * np.interp(t, [0, .12, .55, 1], [.7, 1, .85, .22]); u_ = (ry - arch) / w
    hairs = .5 + .5 * np.sin((rel * 31 - ry * (22 - 34 * t)) + 7 * fbm(p, 11, 5, 3)); hairs = .66 + .34 * step(.2, .75, hairs + .25 * fine); brow = np.exp(-np.abs(u_) ** 2.6) * step(-1.5, -1.25, rel) * step(1.85, 1.35, rel) * near * hairs; c *= 1 - brow[..., None] * np.array([.80, .84, .86]) * (.86 if sex == 'male' else .70)
    # lips
    L = step(.28, .55, lp) * near; lines = .5 + .5 * np.sin(p[..., 0] * 95 + 2 * fbm(p, 8, 2, 2)); tone = np.array([.92, .77, .76]) if sex == 'male' else np.array([.98, .70, .70]); c *= 1 - L[..., None] * (1 - tone * (.93 + .07 * lines[..., None]))
    if sex == 'male':
        my = P[lips > .8][:, 1].mean(); mz = P[lips > .8][:, 2].mean(); ch = (p[..., 1] - my) / er; beard = step(1.5, .7, ch - .22 * np.clip(x / er - 1.6, 0, 3)) * step(-4.2, -2.9, ch) * step(4.4, 3.2, x / er) * face * (1 - step(.12, .35, lp)) * step(-.5, .1, n[..., 2]); hole = 1 - .55 * np.exp(-((x / er - 1.5) / .5) ** 2 - ((ch + .7) / .5) ** 2)
        dots = rng.random((N, N)); dots = ndi.gaussian_filter((dots > .80).astype('f4'), .7); dots = np.clip(dots / .32, 0, 1.4); c *= 1 - (beard * hole * (.13 + .24 * dots))[..., None] * np.array([.9, 1, 1.0])
    # hands: light palms, darker knuckles, pale nails come from the palm mask edge
    c = c * (1 - pm[..., None]) + pm[..., None] * np.minimum(c * np.array([1.30, 1.18, 1.10]) + .06, .95)
    c *= 1 - (hn * (1 - pm) * .06 * step(.2, .9, fbm(p, 5, 41)))[..., None]
    im = np.clip(np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055), 0, 1); Image.fromarray((im * 255).astype('u1')).save(f'{A.out}/human_skin_{sex}.webp', quality=82, method=6)
    if sex == 'male':
        cell = rng.random((N, N)); pores = -ndi.gaussian_filter((cell > .93).astype('f4'), 1.1) * 4; h = pores * (.55 + .45 * near) * (1 - L) * (1 - .6 * pm) + .5 * fine * .5 - L * (1 - lines) * 1.2 + .35 * ndi.gaussian_filter(rng.standard_normal((N, N)), 2.2) * 3
        crease = np.sin(p[..., 0] * 24 + 2 * fbm(p, 6, 9, 2)) * hn * .7; h = h + crease; gy, gx = np.gradient(ndi.gaussian_filter(h, .8)); v = np.dstack([-gx * 1.3, gy * 1.3, np.ones_like(gx)]); v = S.unit(v)
        Image.fromarray(((v * .5 + .5) * 255).round().astype('u1')).resize((1024, 1024), Image.LANCZOS).save(f'{A.out}/human_skin_normal.webp', quality=86, method=6)

# ---- eye: looking straight down the optical axis
n = 512; y, x = np.mgrid[0:n, 0:n]; u, v = (x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1; r = np.hypot(u, v); a = np.arctan2(v, u); R = .42
ribs = np.zeros_like(r)
for k in range(9): f = rng.integers(20, 90); ribs += np.sin(a * f + rng.uniform(0, 6.3) + 3 * np.sin(r * rng.uniform(6, 16)))
iris = np.array([.20, .095, .040]) * (1 + .22 * ribs / 3)[..., None] * (1 + .9 * np.exp(-((r - .24) / .06) ** 2))[..., None]; iris *= (1 - .75 * step(R * .80, R, r))[..., None]; iris *= step(.135, .165, r)[..., None]
scl = np.array([.80, .755, .70]) * (1 - .30 * step(.5, 1, r))[..., None] * (1 + step(.55, 1, r)[..., None] * np.array([.04, -.10, -.12]))
vein = np.zeros_like(r)
for k in range(26): vein = np.maximum(vein, np.exp(-((a - (rng.uniform(-3.1, 3.1) + .12 * np.sin(r * rng.uniform(8, 20)))) * r / .008) ** 2) * step(.55 + rng.random() * .2, 1, r) * rng.uniform(.2, .6))
scl *= 1 - vein[..., None] * np.array([.08, .35, .35]); m = step(R + .02, R - .03, r)[..., None]; c = np.clip(scl * (1 - m) + iris * m, 0, 1); Image.fromarray(((1.055 * c ** (1 / 2.4) - .055).clip(0, 1) * 255).astype('u1')).resize((256, 256), Image.LANCZOS).save(f'{A.out}/human_eye.webp', quality=88)
# ---- weave: 16 x 16 twill, tileable
n = 256; y, x = np.mgrid[0:n, 0:n]; k = 16; warp = np.abs(np.sin(np.pi * x * k / n)); weft = np.abs(np.sin(np.pi * y * k / n)); over = ((x * k // n + y * k // n) % 4 < 2); h = np.where(over, warp ** .6 * (.7 + .3 * weft), weft ** .6 * (.55 + .3 * warp)); h += ndi.gaussian_filter(rng.standard_normal((n, n)), 1.2, mode='wrap') * .35; h = ndi.gaussian_filter(h, .8, mode='wrap')
gx, gy = np.roll(h, -1, 1) - np.roll(h, 1, 1), np.roll(h, -1, 0) - np.roll(h, 1, 0); v = S.unit(np.dstack([-gx * 1.6, gy * 1.6, np.ones_like(h)])); Image.fromarray((np.dstack([v[..., 0] * .5 + .5, v[..., 1] * .5 + .5, v[..., 2] * .5 + .5]) * 255).round().astype('u1')).save(f'{A.out}/human_weave.webp', quality=88)
print({f: os.path.getsize(f'{A.out}/{f}') for f in os.listdir(A.out) if f.startswith('human_') and f.endswith('.webp')})
