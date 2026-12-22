"""MGS W-beam guardrail module for I-70 (one 12 ft 6 in rail panel, two posts), LOD0 + LOD1.

Reference dimensions (AASHTO M180 Class A Type II W-beam; Midwest Guardrail System, MwRSF/FHWA):
- W-beam panel: 12 ft 6 in (3.810 m) laid length, 12 1/4 in (311 mm) tall, 3 1/4 in (83 mm) deep, 12 ga (2.67 mm).
- Post spacing 6 ft 3 in (1.905 m); W6x8.5 steel posts (d 148 mm, bf 100 mm), 72 in long, 40 in embedded -> 0.813 m exposed.
- 12 in deep blockouts (MGS) 6x12x14 in composite/wood -> 152 x 305 x 356 mm.
- Top of rail 31 in (787 mm) above grade; splice at mid-span between posts.
Origin: ground level, rail runs along +X from 0 to 3.81 m, traffic face toward +Z. Tiles end-to-end along X.
Run: python3 tools/photoreal/gen_i70_guardrail.py
"""
import math
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from pr_common import *

L = 3.810
SPACING = 1.905
RAIL_TOP = 0.787
RAIL_H = 0.311
DEPTH = 0.083
T = 0.00267
POST_EXPOSED = 0.813
BLOCK = (0.152, 0.356, 0.305)  # x, y, z


def galvanized(n=1024, seed=6):
    """Weathered hot-dip galvanized steel, 1 m tile. Spangle cells, zinc patina, white rust, road grime streaks."""
    r = rng(seed)
    pts = r.uniform(0, n, (int(n * n / 90), 2))
    tiled = np.concatenate([pts + [dx, dy] for dx in (-n, 0, n) for dy in (-n, 0, n)])
    tree = cKDTree(tiled)
    yy, xx = np.mgrid[0:n, 0:n]
    q = np.stack([xx.ravel() + .5, yy.ravel() + .5], -1)
    d, idx = tree.query(q, k=2)
    cell = (idx[:, 0] % len(pts)).reshape(n, n)
    edge = (d[:, 1] - d[:, 0]).reshape(n, n)
    cell_val = r.uniform(0, 1, len(pts))[cell]
    boundary = np.clip(1 - edge / 1.5, 0, 1)
    patina = periodic_noise(n, 2.6, seed + 1)
    white_rust = np.clip((periodic_noise(n, 1.4, seed + 2, lo=8) - 0.72) * 5, 0, 1) * (patina > .45)
    streak = wrap_blur(periodic_noise(n, 1.2, seed + 3), (18, 0.7))  # run-down streaks along V (vertical on the rail)
    streak = (streak - streak.min()) / (streak.max() - streak.min())
    grime = np.clip((streak - .45) * 2.5, 0, 1) * (0.6 + 0.4 * patina)
    rust = np.clip((periodic_noise(n, 1.8, seed + 4, lo=6) - .86) * 8, 0, 1)
    rust = wrap_blur(rust, (10, 1))
    base = np.array([0.52, 0.535, 0.545]) * (0.86 + 0.14 * cell_val[..., None]) * (0.78 + 0.22 * patina[..., None])
    base *= (1 - 0.18 * boundary)[..., None]
    base = base * (1 - white_rust[..., None]) + np.array([0.66, 0.66, 0.63]) * white_rust[..., None]
    base = base * (1 - 0.55 * grime[..., None]) + np.array([0.13, 0.115, 0.095]) * 0.55 * grime[..., None]
    base = base * (1 - 0.7 * rust[..., None]) + np.array([0.32, 0.12, 0.04]) * 0.7 * rust[..., None]
    rough = 0.42 + 0.18 * patina + 0.12 * cell_val + 0.25 * white_rust + 0.3 * grime + 0.3 * rust
    metal = np.clip(0.95 - 0.7 * white_rust - 0.6 * grime - 0.9 * rust, 0, 1)
    h = 0.5 + 0.08 * cell_val - 0.1 * boundary + 0.25 * white_rust + 0.2 * rust + 0.05 * periodic_noise(n, 1, seed + 5, lo=200)
    ao = cavity_ao(h, (2, 6))
    return to8(srgb_encode(base)), orm(ao, np.clip(rough, 0, 1), metal), height_to_normal(h, 2.0)


def weathered_block(n=512, seed=9):
    """Recycled-plastic composite blockout, black-grey with UV chalking and grime."""
    g = periodic_noise(n, 2.2, seed); f = periodic_noise(n, 0.8, seed + 1, lo=60)
    base = np.array([0.045, 0.045, 0.047]) * (0.8 + 0.4 * g[..., None]) + 0.04 * (f[..., None] > .7)
    rough = 0.75 + 0.2 * g
    h = 0.5 + 0.2 * f
    return to8(srgb_encode(base)), orm(cavity_ao(h, (2, 5)), rough, np.zeros_like(g)), height_to_normal(h, 1.5)


def wbeam_profile(samples):
    """Closed (y, z) loop of the W section with thickness. Centreline z = -D/2 cos(2*pi*y/162mm)."""
    ys = np.linspace(-RAIL_H / 2, RAIL_H / 2, samples)
    zc = -DEPTH / 2 * np.cos(2 * math.pi * ys / 0.162)
    dz = np.gradient(zc, ys)
    nrm = np.stack([-dz, np.ones_like(dz)], -1); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    front = np.stack([ys, zc], -1) + nrm * T / 2
    back = np.stack([ys, zc], -1) - nrm * T / 2
    # traced back(-Z) ascending then front(+Z) descending so extrude_x normals face outward
    return [tuple(p) for p in back] + [tuple(p) for p in front[::-1]], zc


def ibeam(m, x, z, y0, y1, d=0.148, bf=0.100, tf=0.0049, tw=0.0058):
    h = y1 - y0; yc = (y0 + y1) / 2
    m.box((x, yc, z + d / 2 - tf / 2), (bf, h, tf))
    m.box((x, yc, z - d / 2 + tf / 2), (bf, h, tf))
    m.box((x, yc, z), (tw, h, d - 2 * tf))


def build(lod):
    rail, post, block, bolt = Mesh(), Mesh(), Mesh(), Mesh()
    rail_c = RAIL_TOP - RAIL_H / 2
    post_z = 0.0
    block_front = post_z + 0.148 / 2 + BLOCK[2]
    rail_z = block_front + DEPTH / 2 + T
    prof, zc = wbeam_profile(48 if lod == 0 else 12)
    prof = [(y + rail_c, z + rail_z) for y, z in prof]
    # extrude: profile coords are (y, z); winding gives outward normals for the front (+Z traffic) face
    rail.extrude_x(prof, 0.0, L, uv_len=1.0, closed=True, smooth=True)
    # end caps (thin) omitted: panels tile end-to-end with 0 gap; terminal sections are a separate future asset
    for k, px in enumerate((SPACING / 2, SPACING / 2 + SPACING)):
        if lod == 0:
            ibeam(post, px, post_z, -0.10, POST_EXPOSED)
        else:
            post.box((px, (POST_EXPOSED - 0.1) / 2, post_z), (0.100, POST_EXPOSED + 0.1, 0.148))
        block.box((px, rail_c, post_z + 0.148 / 2 + BLOCK[2] / 2), BLOCK)
        if lod == 0:  # 5/8 in button-head post bolt in the rail valley + nut behind post flange
            bolt.cylinder((px, rail_c, rail_z + zc[len(zc) // 2] + T / 2), (0, 0, 1), 0.016, 0.007, seg=14)
            bolt.cylinder((px, rail_c, post_z - 0.148 / 2), (0, 0, -1), 0.014, 0.02, seg=6)
    if lod == 0:  # 8-bolt splice at x = 0 (panel start), bolts through the two valleys' flanks
        for bx in (0.05, 0.27):
            for by in (-0.120, -0.040, 0.040, 0.120):
                zf = -DEPTH / 2 * math.cos(2 * math.pi * by / 0.162) + T / 2
                bolt.cylinder((bx, rail_c + by, rail_z + zf), (0, 0, 1), 0.016, 0.007, seg=14)
    return rail, post, block, bolt


def main():
    d = OUT / 'models' / 'i70-guardrail-mgs'
    gb, go, gn = galvanized()
    bb, bo, bn = weathered_block()
    mats_dir = OUT / 'materials' / 'galvanized-steel-weathered'
    save_png(gb, mats_dir / 'basecolor.png'); save_png(go, mats_dir / 'orm.png'); save_png(gn, mats_dir / 'normal.png')
    tex = [png_bytes(gb), png_bytes(go), png_bytes(gn), png_bytes(bb), png_bytes(bo), png_bytes(bn)]
    mats = [pbr('Weathered hot-dip galvanized steel', 0, 1, 2, metal=1, rough=1),
            pbr('Composite blockout', 3, 4, 5, metal=0, rough=1)]
    for lod in (0, 1):
        rail, post, block, bolt = build(lod)
        parts = [(rail, 0, 'rail'), (post, 0, 'posts'), (block, 1, 'blockouts'), (bolt, 0, 'bolts')]
        t = write_glb(d / f'raw_lod{lod}.glb', parts, mats, tex, f'I70_Guardrail_MGS_LOD{lod}',
                      {'length_m': L, 'tile_axis': '+X', 'traffic_face': '+Z', 'rail_top_m': RAIL_TOP, 'lod': lod})
        print('guardrail lod', lod, 'triangles', t)


if __name__ == '__main__':
    main()
