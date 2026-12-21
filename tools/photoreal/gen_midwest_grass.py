"""Midwest interstate right-of-way turf: mown tall fescue / smooth brome with straw thatch, clover
and bare soil patches, as a seamless 2 m x 2 m ground PBR tile (2048 px -> ~1 mm/texel).

Reference: MoDOT roadside mowing keeps the 15-30 ft clear zone at ~4-8 in height; dominant
species tall fescue (Festuca arundinacea, 5-10 mm wide blades) and smooth brome; late-summer
mix of green and dormant straw. Variant 'summer' (default) and 'winter' (dormant tan) via --season.
Run: python3 tools/photoreal/gen_midwest_grass.py [--season winter]
"""
import math, sys
import numpy as np
from PIL import Image, ImageDraw
from pr_common import *

N = 2048
TILE_M = 2.0
PXM = N / TILE_M


def grass(season='summer', n=N, seed=2070):
    r = rng(seed)
    pad = 96
    S = n + 2 * pad
    col = Image.new('RGB', (S, S)); hgt = Image.new('I', (S, S), 0)
    dc, dh = ImageDraw.Draw(col), ImageDraw.Draw(hgt)
    # soil + thatch underlayer
    soil = periodic_noise(n, 2.4, seed + 1)
    if season == 'summer':
        greens = [(0.055, 0.12, 0.025), (0.08, 0.16, 0.035), (0.11, 0.19, 0.05), (0.14, 0.2, 0.06)]
        straw_frac = 0.22
    else:
        greens = [(0.07, 0.085, 0.03), (0.09, 0.1, 0.04)]
        straw_frac = 0.78
    straws = [(0.30, 0.24, 0.13), (0.38, 0.31, 0.17), (0.24, 0.18, 0.10)]
    dryness = periodic_noise(n, 3.2, seed + 2)  # large patches of drier turf
    count = int(n * n / 70)
    order = 0
    for k in range(count):
        x, y = r.uniform(0, n), r.uniform(0, n)
        dry = dryness[int(y) % n, int(x) % n]
        is_straw = r.random() < straw_frac * (0.4 + 1.2 * dry)
        c = np.array(straws[r.integers(len(straws))] if is_straw else greens[r.integers(len(greens))]) * r.uniform(.8, 1.2)
        # blade seen from above/oblique: length 15-80 mm in projection, width 3-8 mm, slight curve
        Lm = r.gamma(2.0, 0.018) + 0.012; w = r.uniform(0.003, 0.008)
        ang = r.uniform(0, 2 * math.pi) if is_straw else r.normal(-math.pi / 2, 0.9)
        curve = r.normal(0, 0.5)
        segs = 5; pts = []; px, py = x + pad, y + pad; a = ang
        for s in range(segs + 1):
            pts.append((px, py)); a += curve / segs; px += math.cos(a) * Lm * PXM / segs; py += math.sin(a) * Lm * PXM / segs
        order += 1
        base_h = int(order / count * 40000) + 10000
        for s in range(segs):
            t = s / segs
            ww = max(1, int(w * PXM * (1 - t * 0.85)))
            shade = 0.55 + 0.45 * t  # tips catch light, base in self-shadow
            cc = tuple(int(v) for v in to8(srgb_encode(c * shade)))
            dc.line([pts[s], pts[s + 1]], fill=cc, width=ww)
            dh.line([pts[s], pts[s + 1]], fill=base_h + int(t * 15000), width=ww)
    if season == 'summer':  # white clover leaflets
        for k in range(int(n * n / 30000)):
            x, y = r.uniform(0, n) + pad, r.uniform(0, n) + pad
            for j in range(3):
                a = j * 2 * math.pi / 3 + r.uniform(0, 1); rad = r.uniform(3, 7)
                cx, cy = x + math.cos(a) * rad, y + math.sin(a) * rad
                cc = tuple(int(v) for v in to8(srgb_encode(np.array((0.06, 0.15, 0.035)) * r.uniform(.7, 1.15))))
                dc.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=cc); dh.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=int(r.uniform(30000, 52000)))
    C = np.asarray(col, np.float32); Hh = np.asarray(hgt, np.float32)
    # wrap the padding into the tile, keeping whichever layer is higher (painter's order)
    out_c = C[pad:pad + n, pad:pad + n].copy(); out_h = Hh[pad:pad + n, pad:pad + n].copy()
    for (sy, dy) in ((slice(0, pad), slice(n - pad, n)), (slice(n + pad, S), slice(0, pad)), (slice(pad, pad + n), slice(0, n))):
        for (sx, dx) in ((slice(0, pad), slice(n - pad, n)), (slice(n + pad, S), slice(0, pad)), (slice(pad, pad + n), slice(0, n))):
            if sy == slice(pad, pad + n) and sx == slice(pad, pad + n): continue
            ph, pc = Hh[sy, sx], C[sy, sx]
            m = ph > out_h[dy, dx]
            out_h[dy, dx] = np.where(m, ph, out_h[dy, dx]); tgt = out_c[dy, dx]; tgt[m] = pc[m]; out_c[dy, dx] = tgt
    covered = out_h > 0
    soil_col = to8(srgb_encode(np.array([0.09, 0.065, 0.045])[None, None] * (0.7 + 0.6 * soil[..., None])))
    thatch = to8(srgb_encode(np.array([0.2, 0.16, 0.09])[None, None] * (0.6 + 0.6 * periodic_noise(n, 1.0, seed + 3, lo=100)[..., None])))
    under = np.where((soil > 0.62)[..., None], soil_col, thatch)
    out_c = np.where(covered[..., None], out_c, under)
    h = np.where(covered, out_h / 65535, 0.05 + 0.08 * soil)
    # depth-based occlusion: low layers darker
    ao = np.clip(0.35 + 0.65 * h * 1.6, 0, 1) * cavity_ao(h, (2, 6, 14))
    lin = (out_c / 255) ** 2.2 * ao[..., None] ** 0.6
    micro = 0.88 + 0.24 * periodic_noise(n, 0.6, seed + 4, lo=120)
    lin *= (micro * (0.9 + 0.2 * dryness))[..., None]
    lin = wrap_blur(lin, (0.5, 0.5, 0))
    base = to8(srgb_encode(lin))
    rough = np.where(covered, 0.62 + 0.25 * (out_c.mean(-1) / 255 > 0.25), 0.95)  # waxy cuticle vs dry straw
    normal = height_to_normal(wrap_blur(h, 0.6), 4.0)
    return base, normal, orm(ao, rough, np.zeros_like(h))


def main():
    season = sys.argv[sys.argv.index('--season') + 1] if '--season' in sys.argv else 'summer'
    d = OUT / 'materials' / f'midwest-roadside-grass{"-winter" if season == "winter" else ""}'
    b, nm, o = grass(season)
    save_png(b, d / 'basecolor.png'); save_png(nm, d / 'normal.png'); save_png(o, d / 'orm.png')
    t = Image.new('RGB', (1024, 1024)); s = Image.fromarray(b).resize((512, 512))
    for x in (0, 512):
        for y in (0, 512): t.paste(s, (x, y))
    t.save('/tmp/grass_tile.png'); Image.fromarray(b).crop((0, 0, 1024, 1024)).save('/tmp/grass_crop.png')


if __name__ == '__main__':
    main()
