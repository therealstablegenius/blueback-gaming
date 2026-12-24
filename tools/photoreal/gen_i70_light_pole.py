"""I-70 roadway lighting: 40 ft galvanized steel round-tapered pole, 8 ft upswept davit arm and a modern
LED cobra-head luminaire, on a concrete foundation with anchor bolts. LOD0/LOD1.

Reference (MoDOT Standard Plan 901 lighting poles; AASHTO LTS-6; typical LED roadway luminaire datasheets,
e.g. ~0.70 x 0.33 x 0.12 m housing, 3000-4000 K):
- Mounting height 40 ft (12.19 m); shaft OD 8 in (203 mm) at base tapering 0.14 in/ft to ~4.5 in at top.
- Single 8 ft (2.44 m) davit arm with a 3 ft rise; luminaire tilt 0 deg (full cutoff).
- 18 in base plate on four 1 in anchor bolts; drilled-shaft concrete foundation 24 in dia, 3 in reveal.
Origin: grade at pole centre; arm reaches toward +Z (the road). The LED lens is an emissive material
('LED lens') so night scenes can switch it on with emissiveIntensity; place a SpotLight at
`extras.light_origin_m` aimed straight down.
Run: python3 tools/photoreal/gen_i70_light_pole.py
"""
import math
import numpy as np
from pr_common import *
from gen_i70_guardrail import galvanized
from gen_i70_median_barrier import concrete

H = 12.19
R0, R1 = 0.1016, 0.0572
ARM = 2.44
RISE = 0.91


def painted_housing(n=512, seed=901):
    g = periodic_noise(n, 2.2, seed); f = periodic_noise(n, 0.6, seed + 1, lo=120)
    base = np.array([0.30, 0.31, 0.32]) * (0.9 + 0.15 * g[..., None])  # RAL 7004-ish signal grey powder coat
    dust = np.clip((g - 0.55) * 2, 0, 1)
    base = base * (1 - 0.2 * dust[..., None]) + np.array([0.25, 0.23, 0.2]) * 0.2 * dust[..., None]
    rough = 0.45 + 0.15 * f + 0.2 * dust
    h = 0.5 + 0.08 * f
    return to8(srgb_encode(base)), orm(cavity_ao(h, (2, 5)), rough, np.zeros_like(g)), height_to_normal(h, 1.2)


def build(lod):
    pole, head, lens, found = Mesh(), Mesh(), Mesh(), Mesh()
    seg = 20 if lod == 0 else 8
    # shaft: tapered lathe from base plate to top cap
    prof = [(R0, 0.08), (R0 - (R0 - R1) * 0.33, H * 0.33), (R0 - (R0 - R1) * 0.66, H * 0.66), (R1, H - 0.05), (R1 * 0.7, H), (0.001, H + 0.02)]
    lathe(pole, prof if lod == 0 else [prof[0], prof[3], prof[5]], (0, 0, 0), 'y', seg, uv_v=1.0)
    # base plate + anchor nuts
    pole.box((0, 0.065, 0), (0.457, 0.032, 0.457))
    if lod == 0:
        for sx in (-1, 1):
            for sz in (-1, 1):
                pole.cylinder((sx * 0.17, 0.081, sz * 0.17), (0, 1, 0), 0.025, 0.04, seg=6)
                pole.cylinder((sx * 0.17, 0.081, sz * 0.17), (0, 1, 0), 0.0127, 0.075, seg=8)
        # hand hole cover
        pole.box((0, 0.55, R0 * 0.96), (0.09, 0.2, 0.012))
    # davit arm: quarter-ish curve from pole top area to luminaire, built as a swept tube of short cylinders
    pts = []
    steps = 10 if lod == 0 else 4
    for k in range(steps + 1):
        t = k / steps
        z = ARM * t; y = H - RISE + RISE * math.sin(t * math.pi / 2) ** 0.8
        pts.append(np.array([0.0, y, z]))
    pts[0] = np.array([0.0, H - RISE, 0.0])
    for a, b in zip(pts[:-1], pts[1:]):
        d = b - a
        pole.cylinder(a, d, 0.038, np.linalg.norm(d) + 0.01, seg=10 if lod == 0 else 6, cap=False)
    tip = pts[-1]
    # luminaire: tapered housing (box + chamfer approximation) 0.70 x 0.12 x 0.33
    hx, hy, hz = 0.33, 0.12, 0.70
    cz = tip[2] + hz / 2 - 0.05
    head.box((0, tip[1] - 0.02, cz), (hx, hy, hz))
    if lod == 0:
        head.box((0, tip[1] + 0.05, cz - 0.05), (hx * 0.8, 0.03, hz * 0.7))       # heat-sink fins block
        for k in range(7):
            head.box((-0.12 + k * 0.04, tip[1] + 0.075, cz - 0.05), (0.008, 0.025, hz * 0.6))
        head.box((0, tip[1] - 0.02, tip[2] - 0.03), (0.11, 0.09, 0.08))           # slip-fitter
    # lens underneath (emissive)
    ly = tip[1] - 0.02 - hy / 2 - 0.002
    lens.quad([-hx * 0.42, ly, cz + hz * 0.42], [hx * 0.42, ly, cz + hz * 0.42], [hx * 0.42, ly, cz - hz * 0.38], [-hx * 0.42, ly, cz - hz * 0.38], nrm=(0, -1, 0))
    # foundation reveal
    lathe(found, [(0.305, -0.05), (0.305, 0.076), (0.0, 0.0762)], (0, 0, 0), 'y', 16 if lod == 0 else 8, uv_v=1.0)
    return pole, head, lens, found, [0.0, float(ly - 0.01), float(cz)]


def main():
    gb, go, gn = galvanized(seed=902)
    hb, ho, hn = painted_housing()
    cc, ch, cr, cao = concrete(512, seed=903)
    cb = to8(srgb_encode(cc * cao[..., None] ** 0.4)); co = orm(cao, np.clip(cr, 0, 1), np.zeros_like(cr)); cn = height_to_normal(ch, 2.0)
    tex = [png_bytes(x) for x in (gb, go, gn, hb, ho, hn, cb, co, cn)]
    lens = pbr('LED lens (emissive)', color=(0.85, 0.86, 0.88, 1), metal=0, rough=0.15)
    lens['emissiveFactor'] = [1.0, 0.93, 0.82]  # 3500 K; scale with emissiveIntensity at night, 0 by day
    mats = [pbr('Galvanized steel pole', 0, 1, 2, metal=1, rough=1), pbr('Powder-coated luminaire housing', 3, 4, 5, metal=0, rough=1),
            lens, pbr('Foundation concrete', 6, 7, 8, metal=0, rough=1)]
    out = OUT / 'models' / 'i70-light-pole-led'
    for lod in (0, 1):
        pole, head, lz, found, lo = build(lod)
        t = write_glb(out / f'raw_lod{lod}.glb', [(pole, 0, 'pole'), (head, 1, 'housing'), (lz, 2, 'lens'), (found, 3, 'foundation')], mats, tex,
                      f'I70_LightPole_LED_LOD{lod}', {'mount_height_m': H, 'arm_m': ARM, 'arm_dir': '+Z', 'light_origin_m': lo, 'cct_k': 3500, 'lod': lod})
        print('pole lod', lod, 'tri', t)


if __name__ == '__main__':
    main()
