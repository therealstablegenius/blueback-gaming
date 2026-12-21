"""I-70 rural Missouri roadway: worn dense-graded asphalt PBR, MUTCD lane markings and a
40 ft (12.192 m) single-direction roadway GLB.

Reference dimensions (FHWA MUTCD 2009/2023 §3B, MoDOT Engineering Policy Guide 620/231):
- Travel lane 12 ft (3.658 m); outside paved shoulder 10 ft (3.048 m); inside shoulder 4 ft (1.219 m).
- Broken lane line: 10 ft dash, 30 ft gap (40 ft cycle). MoDOT interstate line width 6 in (0.152 m).
- Right edge line solid white 6 in; left (median) edge line solid yellow 6 in.
- Cross slope 2% on lanes, 4% on shoulders; thermoplastic/tape thickness ~2-3 mm.
- Shoulder milled rumble strip: 16 in long x 7 in wide x 1/2 in deep, 12 in centres (MoDOT).
Texture world size: asphalt tile = 3.658 m square (one lane), 2048 px -> 1.8 mm/texel.
Run: python3 tools/photoreal/gen_i70_road.py   (then tools/photoreal/optimize.sh)
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pr_common import *

N = 2048
LANE = 3.658
TEX_M = LANE / N  # metres per texel
SEED = 70


def asphalt(n=N, seed=SEED):
    r = rng(seed)
    # --- aggregate: thousands of chipped stones 3-12 mm, wrapped so tile is seamless
    h = periodic_noise(n, 2.6, seed + 1) * 0.25
    col = np.zeros((n, n, 3), np.float32)
    binder = np.array([0.055, 0.053, 0.051])  # oxidised AC binder, linear
    col[:] = binder
    stones = np.zeros((n, n), np.float32)
    tone = np.zeros((n, n), np.float32)
    count = int(n * n / 9)
    xs = r.integers(0, n, count); ys = r.integers(0, n, count)
    rad = np.clip(r.gamma(2.2, 0.9, count), 0.8, 5.5)
    tones = r.choice([0.075, 0.095, 0.12, 0.15, 0.21], count, p=[.32, .30, .22, .12, .04]) * r.uniform(.85, 1.12, count)
    for x, y, rr, tt in zip(xs, ys, rad, tones):
        R = int(math.ceil(rr)) + 1
        yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
        # irregular stone: anisotropic ellipse with random rotation
        a = r.uniform(0, math.pi); e = r.uniform(.6, 1.0)
        u = xx * math.cos(a) + yy * math.sin(a); v = (-xx * math.sin(a) + yy * math.cos(a)) / e
        d = 1 - (u * u + v * v) / (rr * rr)
        m = d > 0
        iy = (y + yy[m]) % n; ix = (x + xx[m]) % n
        dome = np.sqrt(d[m])
        upd = dome > stones[iy, ix]
        stones[iy[upd], ix[upd]] = dome[upd]
        tone[iy[upd], ix[upd]] = tt
    h += stones * 0.6
    # binder pores / voids (dark pits)
    pores = periodic_noise(n, 0.5, seed + 2, lo=200)
    pit = (pores > 0.82) & (stones < 0.05)
    h[pit] -= 0.25
    # colour: stones lighter, worn tops polished & lighter, binder dark
    stone_col = tone[..., None] * np.array([1.0, 0.98, 0.94])
    col = np.where((stones > 0)[..., None], stone_col * (0.85 + 0.25 * stones[..., None] ** 3), col)
    # --- large scale: patch oxidation, tyre wheel paths (2 per lane at ~0.9 m from centre), oil drip line
    u = (np.arange(n) + 0.5) / n
    def band(c, w):
        d = np.minimum(np.abs(u - c), 1 - np.abs(u - c))
        return np.exp(-(d / w) ** 2)
    wheel = band(0.25, 0.07) + band(0.75, 0.07)
    oil = band(0.5, 0.05) * periodic_noise(n, 1.2, seed + 3, hi=90)[:, :] ** 3
    mottling = periodic_noise(n, 3.0, seed + 4)
    col *= (0.85 + 0.3 * mottling)[..., None]
    # wheel paths: binder worn off -> more exposed stone, polished = lighter + smoother
    col = col * (1 + 0.22 * wheel[None, :, None])
    col = col * (1 - 0.55 * np.clip(oil * 3, 0, 1))[..., None]
    # --- crack sealant 'tar snakes' as periodic curves (seamless) + faint hairline cracks
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    def periodic_curve(t, terms, amp):
        out = np.zeros_like(t)
        for f in range(1, terms + 1):
            out += r.normal(0, amp / f ** 1.3) * np.sin(2 * math.pi * f * t / n + r.uniform(0, 2 * math.pi))
        return out
    seal = np.zeros((n, n), np.float32)
    def band_mask(dist, w):
        return np.clip(1 - np.abs(dist) / w, 0, 1) ** 0.35
    # longitudinal construction-joint seal near u=0.02 (under the lane line), x = x0 + f(y)
    x0 = n * 0.03 + periodic_curve(yy[:, :1], 6, 10)
    wv = 15 + 6 * periodic_noise(n, 2, seed + 7)[:, :1]
    d = (xx - x0 + n / 2) % n - n / 2
    seal = np.maximum(seal, band_mask(d, wv))
    # one transverse thermal crack, sealed and over-banded, y = y0 + g(x)
    y0 = n * 0.62 + periodic_curve(xx[:1, :], 8, 55)
    wv = 12 + 7 * periodic_noise(n, 2, seed + 8)[:1, :]
    d = (yy - y0 + n / 2) % n - n / 2
    seal = np.maximum(seal, band_mask(d, wv))
    # sealant thins and breaks up: tyre-polished gaps, squeegee smears
    seal *= np.clip((periodic_noise(n, 2.2, seed + 5) - 0.2) * 2.2, 0, 1)
    seal = np.clip(wrap_blur(seal, 1.2) * 1.2, 0, 1)
    # hairline unsealed cracks: thresholded ridge noise, sparse
    ridge = 1 - np.abs(periodic_noise(n, 2.4, seed + 9) * 2 - 1)
    crack = np.clip((ridge - 0.985) * 70, 0, 1) * (periodic_noise(n, 2.0, seed + 10) > 0.62)
    h = h * (1 - seal) + 0.5 * seal  # sealant fills and smooths
    h -= crack * 0.3
    col = col * (1 - 0.85 * seal[..., None]) + np.array([0.02, 0.019, 0.018]) * 0.85 * seal[..., None]
    col *= (1 - 0.5 * crack)[..., None]
    # dust/dirt accumulation in low areas, desaturated brown
    low = np.clip(wrap_blur(h, 4) - h, 0, 1) * 6
    dirt = np.array([0.11, 0.095, 0.075])
    col = col * (1 - 0.35 * low[..., None]) + dirt * 0.35 * low[..., None]
    h = np.clip(h, 0, 1)
    # roughness: binder 0.92, stone 0.78, polished wheel path 0.6, sealant 0.35, oil 0.45
    rough = 0.92 - 0.14 * (stones > 0) - 0.22 * wheel[None, :] * (stones > 0.4)
    rough = rough * (1 - seal) + 0.38 * seal
    rough = rough * (1 - np.clip(oil * 2, 0, .5))
    rough += (periodic_noise(n, 1.0, seed + 6, lo=300) - .5) * 0.06
    ao = cavity_ao(h)
    base = to8(srgb_encode(col * ao[..., None] ** 0.5))
    normal = height_to_normal(h, strength=6.0)
    height16 = (h * 65535).astype(np.uint16)
    return base, normal, np.clip(rough, 0.25, 1), ao, height16


def markings_atlas(n=1024, seed=SEED + 10):
    """RGBA atlas, 4 vertical strips (each 256 px wide) covering 3.048 m (10 ft) of 6 in line:
    0 = white lane dash (worn), 1 = white edge line, 2 = yellow edge line, 3 = shoulder rumble strip mask.
    Line occupies the central 6 in of each 256 px strip (strip = 0.4 m wide) so wear can bleed out."""
    r = rng(seed)
    strip = n // 4
    rgba = np.zeros((n, n, 4), np.float32)
    rough = np.ones((n, n), np.float32)
    hgt = np.zeros((n, n), np.float32)
    px_per_m = strip / 0.4
    half = 0.152 / 2 * px_per_m
    y = np.arange(n)[:, None]
    for k, (colr, wear) in enumerate([((0.86, 0.86, 0.82), .35), ((0.88, 0.88, 0.84), .22), ((0.90, 0.62, 0.08), .25)]):
        x = np.arange(strip)[None, :] - strip / 2
        edge = np.abs(x) + (periodic_noise(n, 2.0, seed + k, lo=2)[:, :strip] - .5) * 2.0
        m = np.clip(half - edge + .5, 0, 1)
        # bead / tyre wear: holes where binder shows through, stronger toward the wheel side
        wn = periodic_noise(n, 1.6, seed + 20 + k)[:, :strip]
        holes = np.clip((wn - (1 - wear)) * 6, 0, 1)
        m = m * (1 - holes)
        # ends of dash: rounded abrasion (dash fills whole 10 ft strip; V = 0..1 along dash)
        if k == 0:
            end = np.minimum(y, n - 1 - y) / (n * 0.01)
            m *= np.clip(end, 0, 1)
        grime = 0.82 + 0.18 * periodic_noise(n, 2.4, seed + 30 + k)[:, :strip]
        c = np.array(colr) * grime[..., None]
        sl = slice(k * strip, (k + 1) * strip)
        rgba[:, sl, :3] = c
        rgba[:, sl, 3] = m
        # glass bead retroreflective sparkle = low roughness specks
        beads = (periodic_noise(n, 0.2, seed + 40 + k, lo=300)[:, :strip] > .8)
        rough[:, sl] = np.where(m > .5, np.where(beads, .3, .62), 1)
        hgt[:, sl] = m * 0.6 + beads * m * 0.2
    # strip 3: milled rumble strip (dark grooves, no paint) height mask: 16 in long ~ across, 7 in along, 12 in centres
    sl = slice(3 * strip, 4 * strip)
    per = n / (3.048 / 0.3048)  # 10 cycles over 10 ft
    yy = (np.arange(n) % per)[:, None] / per * 0.3048
    groove = np.clip(1 - np.abs(yy - 0.15) / 0.089, 0, 1) ** 0.5
    xx = np.abs(np.arange(strip)[None, :] - strip / 2) / px_per_m
    groove = groove * (xx < 0.203)
    rgba[:, sl, :3] = 0.03
    rgba[:, sl, 3] = groove * 0.85
    rough[:, sl] = np.where(groove > 0, .95, 1)
    hgt[:, sl] = 0.5 - groove * 0.5
    lin = rgba[..., :3]
    base = np.concatenate([to8(srgb_encode(lin)), to8(rgba[..., 3:4])], -1)
    normal = height_to_normal(hgt, 3.0)
    ao = np.ones_like(rough)
    return base, normal, rough, ao


def road_segment(length=12.192):
    """Single direction of I-70: inside shoulder | lane | lane | outside shoulder. +X = right, -Z = forward.
    Y = 0 at the crown (inside edge of lane 1). Cross slope 2% lanes, 4% shoulders, toward outside."""
    widths = [('inside_shoulder', 1.219, -0.04), ('lane_1', LANE, 0.02), ('lane_2', LANE, 0.02), ('outside_shoulder', 3.048, 0.04)]
    surf = Mesh(); paint = Mesh()
    x = -1.219; xs = []
    y = 1.219 * 0.04 * -1  # inside shoulder rises toward the crown? median side drains to median: crown at lane 1 inside edge
    y = -1.219 * 0.04
    edges = [(x, y)]
    for name, w, slope in widths:
        if name == 'inside_shoulder':
            nx, ny = 0.0, 0.0
        else:
            nx, ny = x + w, edges[-1][1] - w * slope
        x = nx if name != 'inside_shoulder' else 0.0
        edges.append((x, ny))
    # edges: (-1.219,-0.049) -> (0,0) -> (3.658,-0.073) -> (7.316,-0.146) -> (10.364,-0.268)
    segz = 8
    for k in range(len(edges) - 1):
        (xa, ya), (xb, yb) = edges[k], edges[k + 1]
        for j in range(segz):
            z0, z1 = -length * j / segz, -length * (j + 1) / segz
            # UV in lane units: u = x / LANE, v = -z / LANE  (asphalt tile = one lane square)
            surf.quad([xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1],
                      (xa / LANE, -z0 / LANE), (xb / LANE, -z0 / LANE), (xb / LANE, -z1 / LANE), (xa / LANE, -z1 / LANE))
    # side slopes down to grade (earth fill edge, 1:4), so the slab has no visible thin edge
    xa, ya = edges[0]; xb, yb = edges[-1]
    surf.quad([xa - 0.6, ya - 0.15, 0], [xa, ya, 0], [xa, ya, -length], [xa - 0.6, ya - 0.15, -length], (0, 0), (.16, 0), (.16, length / LANE), (0, length / LANE))
    surf.quad([xb, yb, 0], [xb + 0.6, yb - 0.15, 0], [xb + 0.6, yb - 0.15, -length], [xb, yb, -length], (0, 0), (.16, 0), (.16, length / LANE), (0, length / LANE))

    def y_at(xq):
        for k in range(len(edges) - 1):
            (xa, ya), (xb, yb) = edges[k], edges[k + 1]
            if xa <= xq <= xb: return ya + (yb - ya) * (xq - xa) / (xb - xa)
        return edges[-1][1]
    LIFT = 0.0025  # 2.5 mm thermoplastic
    def strip(xc, z0, z1, atlas_col, width=0.4):
        u0, u1 = atlas_col / 4 + 0.03, (atlas_col + 1) / 4 - 0.03  # gutter vs mip bleed between atlas strips
        width = width * (1 - 0.24)
        xa, xb = xc - width / 2, xc + width / 2
        paint.quad([xa, y_at(xa) + LIFT, z0], [xb, y_at(xb) + LIFT, z0], [xb, y_at(xb) + LIFT, z1], [xa, y_at(xa) + LIFT, z1],
                   (u0, 0), (u1, 0), (u1, (z0 - z1) / 3.048), (u0, (z0 - z1) / 3.048))
    # yellow left edge line (6 in inside lane edge), white right edge line, broken lane line (10 ft dash at start of cycle)
    strip(0.0 + 0.152 / 2 + 0.05, 0, -length, 2)
    strip(LANE * 2 - 0.152 / 2 - 0.05, 0, -length, 1)
    strip(LANE, 0, -3.048, 0)
    # outside shoulder rumble strip centred 0.6 m outboard of edge line; inside shoulder 0.3 m
    strip(LANE * 2 + 0.6, 0, -length, 3)
    strip(-0.5, 0, -length, 3)
    return surf, paint


def main():
    d = OUT / 'materials' / 'i70-asphalt-worn'
    base, normal, rough, ao, h16 = asphalt()
    save_png(base, d / 'basecolor.png'); save_png(normal, d / 'normal.png')
    save_png(orm(ao, rough, np.zeros_like(rough)), d / 'orm.png')
    Image.fromarray(h16).save(d / 'height16.png')
    m = OUT / 'materials' / 'i70-lane-markings'
    mb, mn, mr, mao = markings_atlas()
    save_png(mb, m / 'basecolor_alpha.png'); save_png(mn, m / 'normal.png'); save_png(orm(mao, mr, np.zeros_like(mr)), m / 'orm.png')
    surf, paint = road_segment()
    # embed downscaled (1K) maps; full 2K maps stay alongside for near-camera tiers
    def small(a, s=1024): return np.asarray(Image.fromarray(a).resize((s, s), Image.LANCZOS))
    tex = [png_bytes(small(base)), png_bytes(small(orm(ao, rough, np.zeros_like(rough)))), png_bytes(small(normal)),
           png_bytes(mb), png_bytes(orm(mao, mr, np.zeros_like(mr))), png_bytes(mn)]
    mats = [pbr('I-70 worn dense-graded asphalt', 0, 1, 2, metal=0, rough=1),
            pbr('MUTCD thermoplastic markings + rumble strips', 3, 4, 5, metal=0, rough=1, alpha='BLEND')]
    tri = write_glb(OUT / 'models' / 'i70-road-segment-40ft' / 'raw.glb', [(surf, 0, 'pavement'), (paint, 1, 'markings')], mats, tex,
                    'I70_RoadSegment_40ft', {'length_m': 12.192, 'lanes': 2, 'lane_width_m': LANE, 'forward': '-Z', 'tile_along': True})
    print('road triangles', tri)


if __name__ == '__main__':
    main()
