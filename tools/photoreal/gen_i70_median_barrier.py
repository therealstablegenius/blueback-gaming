"""I-70 slip-formed concrete median barrier (double-faced New Jersey safety shape, 32 in), 20 ft module, LOD0/LOD1,
plus a generic seamless weathered highway concrete PBR material.

Reference (FHWA Roadside Design Guide 2011 ch. 6; MoDOT Standard Plan 617.10 concrete median barrier;
New Jersey safety-shape geometry):
- Height 32 in (813 mm); base width 24 in (610 mm) per double-faced section; top width 6 in (152 mm).
- Each face: 3 in (76 mm) vertical reveal, lower slope 55 deg from horizontal up to 13 in (330 mm)
  above grade, upper slope 84 deg to the top (New Jersey shape; an F-shape variant would break at 10 in).
- Slip-formed in 20 ft (6.096 m) panels with sawn 1/4 in contraction joints; light broom/drag finish.
Origin: grade at barrier centreline; module runs along +X 0..6.096 m; faces +Z / -Z. Tile along X.
Run: python3 tools/photoreal/gen_i70_median_barrier.py
"""
import math
import numpy as np
from PIL import Image
from pr_common import *

L = 6.096
H = 0.813
IN = 0.0254
BASE = 0.610


def profile():
    """Closed (y, z) loop traced so extrude_x normals face outward: -Z toe -> up the -Z face -> top -> down the +Z face.
    New Jersey safety shape per face: 3 in vertical reveal, 55 deg slope to 13 in, 84 deg slope to the 32 in top,
    giving 4.9 in + 2.0 in ~= 9 in run per face, 6 in top and 24 in base (closed exactly below)."""
    y1, y2 = 3 * IN, 13 * IN
    run1 = (y2 - y1) / math.tan(math.radians(55)); run2 = (H - y2) / math.tan(math.radians(84))
    top = 3 * IN
    half = top + run1 + run2                      # = 0.3048 m (12 in) per side -> 24 in base
    face = [(0.0, half), (y1, half), (y2, half - run1), (H, top)]   # +Z face, bottom -> top
    minus = [(y, -z) for (y, z) in face]                            # -Z face, bottom -> top
    return minus + list(reversed(face))


def concrete(n=2048, tile_m=2.0, seed=617):
    """Seamless weathered highway concrete: cement paste, faint exposed fines, bug holes, drag finish,
    efflorescence and grey-green atmospheric soiling. Returns lin colour, height, rough, ao (float arrays)."""
    r = rng(seed)
    big = periodic_noise(n, 3.0, seed)
    mid = periodic_noise(n, 2.2, seed + 1)
    fine = periodic_noise(n, 1.0, seed + 2, lo=250)
    drag = wrap_blur(periodic_noise(n, 0.6, seed + 3, lo=60), (0.4, 18))  # horizontal broom/drag lines
    drag = (drag - drag.min()) / (drag.max() - drag.min())
    pores = np.clip((periodic_noise(n, 0.4, seed + 4, lo=320) - 0.86) * 9, 0, 1)
    pores = np.maximum(pores, np.clip((periodic_noise(n, 0.8, seed + 5, lo=140) - 0.93) * 14, 0, 1))
    sand = (fine > 0.72) * 0.6
    h = 0.5 + 0.06 * mid + 0.05 * drag + 0.04 * fine - 0.35 * pores
    paste = np.array([0.40, 0.395, 0.375])
    col = paste[None, None] * (0.82 + 0.25 * big[..., None]) * (0.93 + 0.1 * mid[..., None])
    col = col * (1 + 0.12 * sand[..., None])
    soil = np.clip((big - 0.45) * 2.2, 0, 1) * (0.5 + 0.5 * mid)
    col = col * (1 - 0.35 * soil[..., None]) + np.array([0.16, 0.165, 0.14]) * 0.35 * soil[..., None]
    eff = np.clip((periodic_noise(n, 2.6, seed + 6) - 0.78) * 4, 0, 1)
    col = col * (1 - 0.3 * eff[..., None]) + np.array([0.6, 0.6, 0.58]) * 0.3 * eff[..., None]
    col *= (1 - 0.6 * pores)[..., None]
    rough = 0.86 + 0.08 * fine - 0.05 * eff + 0.05 * pores
    ao = cavity_ao(h, (2, 6, 14))
    return col, h, rough, ao


def barrier_atlas(loop_len, n=2048, seed=618):
    """Barrier-specific atlas: U = 2 m along the barrier, V = whole profile loop (both faces + top).
    Adds height-aware weathering: road-spray grime at the toe, black tyre scuffs on the lower slope,
    rust-brown water staining run-down from the top edge."""
    col, h, rough, ao = concrete(n, seed=seed)
    v = (np.arange(n) + 0.5) / n * loop_len           # arc length along loop (-Z toe -> top -> +Z toe)
    up = np.minimum(v, loop_len - v)                   # ~height above grade on either face
    up = np.clip(up, 0, 1.0)[:, None]
    spray = np.clip(1 - up / 0.35, 0, 1) ** 1.6
    noise = periodic_noise(n, 2.0, seed + 10)
    grime = spray * (0.6 + 0.4 * noise)
    col = col * (1 - 0.55 * grime[..., None]) + np.array([0.09, 0.08, 0.065]) * 0.55 * grime[..., None]
    # tyre scuffs: long horizontal black rubber smears between 0.08 and 0.30 m up
    sc = wrap_blur(periodic_noise(n, 1.0, seed + 11, lo=4), (2, 120))
    sc = (sc - sc.min()) / (sc.max() - sc.min())
    scuff = np.clip((sc - 0.7) * 6, 0, 1) * np.exp(-((up - 0.18) / 0.07) ** 2)
    col = col * (1 - 0.8 * scuff[..., None]) + np.array([0.02, 0.02, 0.02]) * 0.8 * scuff[..., None]
    rough = rough - 0.25 * scuff
    # top-edge run-down staining
    top = np.clip((up - 0.45) / 0.37, 0, 1)
    streak = wrap_blur(periodic_noise(n, 1.0, seed + 12, lo=6), (60, 1.5))
    streak = np.clip((streak - streak.mean()) * 8, 0, 1) * top
    col = col * (1 - 0.2 * streak[..., None]) + np.array([0.2, 0.15, 0.1]) * 0.2 * streak[..., None]
    ao = ao * (1 - 0.25 * np.clip(1 - up / 0.1, 0, 1))  # contact darkening at the toe
    return col, h, rough, ao


def build(lod):
    m = Mesh()
    prof = profile()
    if lod == 1:
        prof = [prof[0], prof[2], prof[3], prof[4], prof[5], prof[7]]  # drop the 3 in reveals
    # loop in (y, z) — extrude_x expects (a, b) pairs as (y, z)
    loop = m.extrude_x(prof, 0.0, L, uv_len=1.0, closed=False, smooth=False)
    # end caps (visible only at barrier terminals): triangulate the convex profile
    for x, flip in ((0.0, True), (L, False)):
        pts = [np.array([x, y, z]) for (y, z) in prof]
        c = np.mean(pts, 0)
        for k in range(len(pts)):
            a, b = pts[k], pts[(k + 1) % len(pts)]
            nrm = np.array([-1.0 if flip else 1.0, 0, 0])
            tri = [c, b, a] if flip else [c, a, b]
            m.add(tri, [nrm] * 3, [(t[2] * .5 + .5, t[1]) for t in tri], [0, 1, 2])
    return m, loop


def main():
    # generic concrete material
    col, h, rough, ao = concrete()
    d = OUT / 'materials' / 'highway-concrete-weathered'
    save_png(to8(srgb_encode(col * ao[..., None] ** 0.4)), d / 'basecolor.png')
    save_png(height_to_normal(h, 3.0), d / 'normal.png')
    save_png(orm(ao, np.clip(rough, 0, 1), np.zeros_like(rough)), d / 'orm.png')
    # barrier
    _, loop = build(0)
    ac, ah, ar, aao = barrier_atlas(loop)
    base = to8(srgb_encode(ac * aao[..., None] ** 0.4)); nm = height_to_normal(ah, 3.0); om = orm(aao, np.clip(ar, 0, 1), np.zeros_like(ar))
    # UV: u = x / 2 m, v = arc / loop  -> rescale mesh UVs
    out = OUT / 'models' / 'i70-median-barrier-jersey'
    small = lambda a: np.asarray(Image.fromarray(a).resize((1024, 1024), Image.LANCZOS))
    for lod in (0, 1):
        m, lp = build(lod)
        m.uv = [(u / 2.0, v / lp) if k < len(m.uv) else (u, v) for k, (u, v) in enumerate(m.uv)]
        tex = [png_bytes(base if lod == 0 else small(base)), png_bytes(om if lod == 0 else small(om)), png_bytes(nm if lod == 0 else small(nm))]
        mats = [pbr('Weathered slip-formed concrete barrier', 0, 1, 2, metal=0, rough=1)]
        t = write_glb(out / f'raw_lod{lod}.glb', [(m, 0, 'barrier')], mats, tex, f'I70_MedianBarrier_Jersey_LOD{lod}',
                      {'length_m': L, 'height_m': H, 'base_m': BASE, 'tile_axis': '+X', 'lod': lod})
        print('barrier lod', lod, 'tri', t)


if __name__ == '__main__':
    main()
