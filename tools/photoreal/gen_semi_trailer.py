"""53 ft dry-van semi-trailer for I-70 traffic (also Truck It Up / Start Yo Diesel, Prospect warehouse docks).
Original "Blueback Freight" livery. LOD0 (near), LOD1 (traffic distance).

Reference dimensions (typical 2020s US 53 ft composite-plate dry van datasheets; FMCSA 49 CFR 393.11 conspicuity):
- Length 53 ft (16.154 m), width 102 in (2.591 m), overall height 13 ft 6 in (4.115 m), deck height ~48 in.
- Kingpin 36 in (0.914 m) behind the nose; landing gear ~ 7.5 ft behind kingpin; crank on the curb (right) side.
- Sliding tandem, 49 in (1.245 m) axle spread, rear axle ~ 5.5 ft ahead of the rear doors (slider mid-travel).
- 11R22.5 tyres (dia 1.054 m, section 279 mm), 8 tyres in duals, dual spacing ~ 13 in centre-to-centre.
- Rear impact guard (ICC bar) 22 in above grade; swing doors with 4 lock rods; LED tail/stop/turn.
- Conspicuity: alternating red/white DOT-C2 tape, 2 in wide, 6-18 in segments along >= 50% of each side
  near the bottom rail, plus full-width white upper corners and red/white along the rear sill.
- Aero side skirts 30 in tall between landing gear and slider.
Origin: grade at the trailer's footprint centre, nose toward -Z (the road kit's forward), curb side +X.
Texture atlas 2048 x 2048: rows 0-511 side panels (both sides read correctly), 512-1023 front + roof,
1024-2047 left = rear doors, right = chassis/underbody, tyres and skirts.
Run: python3 tools/photoreal/gen_semi_trailer.py
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pr_common import *
from gen_i70_sign import font

L, W, HT = 16.154, 2.591, 4.115
DECK = 1.22
BOX_Y0 = DECK + 0.05  # bottom rail underside
N = 2048
TIRE_R, TIRE_W = 0.527, 0.279


def side_texture():
    """Return RGB float lin atlas region 2048 x 512 for one side (u = nose->rear along the length)."""
    w, h = N, 512
    px_m = w / L
    img = Image.new('RGB', (w, h), (236, 238, 238)); d = ImageDraw.Draw(img)
    hpx = h / (HT - BOX_Y0)  # px per metre vertically
    # composite plate panels: vertical seams + rivet strips every 1.22 m (48 in)
    for k in range(1, int(L / 1.22) + 1):
        x = k * 1.22 * px_m
        d.rectangle([x - 2, 0, x + 2, h], fill=(214, 216, 216))
        for yy in range(6, h, 11):
            d.ellipse([x - 1.5, yy - 1.5, x + 1.5, yy + 1.5], fill=(190, 192, 192))
    # top & bottom aluminium rails
    d.rectangle([0, 0, w, 0.09 * hpx], fill=(198, 200, 202))
    d.rectangle([0, h - 0.18 * hpx, w, h], fill=(190, 192, 194))
    # conspicuity tape: alternating 12 in red / 12 in white (2 in tall) just above the bottom rail
    ty = h - 0.18 * hpx - 0.06 * hpx
    seg = 0.3048 * px_m
    x = 0.4 * px_m; k = 0
    while x < w - 0.4 * px_m:
        d.rectangle([x, ty, x + seg, ty + 0.0508 * hpx], fill=(200, 20, 28) if k % 2 == 0 else (250, 250, 246)); x += seg; k += 1
    # livery: original Blueback Freight wordmark and wave stripe
    navy, blue = (16, 40, 82), (28, 110, 190)
    for i, (off, col_) in enumerate(((0.0, navy), (0.12, blue))):
        pts = []
        for t in np.linspace(0, 1, 200):
            xx = (0.35 + 0.65 * t) * w
            yy = h * (0.70 - off * 0.6) - math.sin(t * math.pi * 1.1) * h * 0.18
            pts.append((xx, yy))
        d.line(pts, fill=col_, width=int(0.16 * hpx) if i == 0 else int(0.07 * hpx))
    f = font(0.55 * hpx, 800)
    d.text((0.06 * w, h * 0.42), 'BLUEBACK', font=f, fill=navy, anchor='lm')
    f2 = font(0.2 * hpx, 600)
    bw = d.textlength('BLUEBACK', font=f)
    d.text((0.06 * w + 4, h * 0.42 + 0.42 * hpx), 'FREIGHT  ·  KANSAS CITY, MO', font=f2, fill=blue, anchor='lm')
    d.text((0.06 * w, h * 0.15), 'USDOT 0000000', font=font(0.08 * hpx, 600), fill=(90, 90, 96), anchor='lm')
    lin = (np.asarray(img, np.float32) / 255) ** 2.2
    # weathering: road film from the bottom, rear spray, top streaks, faint rail oxidation
    yy = np.linspace(0, 1, h)[:, None]; xx = np.linspace(0, 1, w)[None, :]
    nA = np.asarray(Image.fromarray(to8(periodic_noise(1024, 2.0, 41))).resize((w, h)), np.float32) / 255
    nS = ndimage.gaussian_filter(np.asarray(Image.fromarray(to8(periodic_noise(1024, 1.2, 42))).resize((w, h)), np.float32) / 255, (26, 1.5))
    film = np.clip((yy - 0.55) * 2.0, 0, 1) * (0.6 + 0.4 * nA) * (0.7 + 0.5 * xx)
    streak = np.clip((nS - nS.mean()) * 7, 0, 1) * np.clip(1.1 - yy * 1.3, 0, 1)
    dirt = np.array([0.20, 0.17, 0.13])
    lin = lin * (1 - 0.45 * film[..., None]) + dirt * 0.45 * film[..., None]
    lin = lin * (1 - 0.12 * streak[..., None]) + np.array([0.3, 0.28, 0.25]) * 0.12 * streak[..., None]
    rough = 0.38 + 0.4 * film + 0.1 * streak + 0.05 * nA
    metal = np.zeros_like(rough)
    # rails are aluminium
    rail = ((yy < 0.09 / (HT - BOX_Y0)) | (yy > 1 - 0.18 / (HT - BOX_Y0))) & np.ones_like(xx, bool)
    metal = np.where(rail, 0.85, metal); rough = np.where(rail, 0.45 + 0.3 * film, rough)
    tape = np.zeros((h, w), bool); tape[int(ty):int(ty + 0.0508 * hpx) + 1, int(0.4 * px_m):int(w - 0.4 * px_m)] = True
    rough = np.where(tape, 0.25, rough)
    hgt = 0.5 + 0.03 * nA
    seams = np.asarray(img, np.float32).mean(-1) < 220
    hgt = hgt - 0.1 * ndimage.gaussian_filter(seams.astype(np.float32), 1)
    return lin, rough, metal, hgt


def rear_texture(s=1024):
    img = Image.new('RGB', (s, s), (226, 228, 228)); d = ImageDraw.Draw(img)
    px = s / W  # door region 2.591 wide, height maps 0..(HT-DECK)
    hp = s / (HT - DECK)
    d.rectangle([0, 0, s, 0.12 * hp], fill=(180, 182, 184))                      # header
    d.rectangle([0, 0, 0.1 * px, s], fill=(170, 172, 174)); d.rectangle([s - 0.1 * px, 0, s, s], fill=(170, 172, 174))  # corner posts
    d.line([(s / 2, 0.12 * hp), (s / 2, s)], fill=(120, 120, 122), width=4)        # door split
    for k, xm in enumerate((0.42, 0.98, 1.61, 2.17)):                              # lock rods
        x = xm * px
        d.rectangle([x - 6, 0.12 * hp, x + 6, s - 0.05 * hp], fill=(150, 152, 156))
        d.rectangle([x - 18, s * 0.62, x + 18, s * 0.66], fill=(110, 112, 116))  # handle
    for hy in (0.3, 1.1, 1.9, 2.6):                                                  # hinges
        for x in (0.1 * px, s - 0.1 * px):
            d.rectangle([x - 22, hy * hp, x + 22, hy * hp + 26], fill=(120, 122, 126))
    # rear conspicuity: upper corner L's (white) and sill red/white
    for x0 in (0.12 * px, s - 0.12 * px - 0.3048 * px):
        d.rectangle([x0, 0.14 * hp, x0 + 0.3048 * px, 0.14 * hp + 0.0508 * hp], fill=(252, 252, 248))
    seg = 0.3048 * px; x = 0; k = 0
    while x < s:
        d.rectangle([x, s - 0.07 * hp, x + seg, s - 0.02 * hp], fill=(200, 20, 28) if k % 2 == 0 else (250, 250, 246)); x += seg; k += 1
    d.text((s / 2, 0.5 * hp), 'BLUEBACK', font=font(0.16 * hp, 800), fill=(16, 40, 82), anchor='mm')
    d.text((s / 2, 0.72 * hp), 'HOW\'S MY DRIVING?  KC 816', font=font(0.06 * hp, 600), fill=(60, 60, 66), anchor='mm')
    lin = (np.asarray(img, np.float32) / 255) ** 2.2
    yy = np.linspace(0, 1, s)[:, None]
    nA = periodic_noise(s, 2.0, 43)
    spray = np.clip((yy - 0.3) * 1.5, 0, 1) * (0.6 + 0.4 * nA)   # rear doors catch the most road spray
    lin = lin * (1 - 0.5 * spray[..., None]) + np.array([0.18, 0.15, 0.11]) * 0.5 * spray[..., None]
    rough = 0.4 + 0.45 * spray
    gray = np.asarray(img, np.float32).mean(-1)
    metal = np.where(gray < 190, 0.8, 0.0)
    hgt = 0.5 + 0.15 * ndimage.gaussian_filter((gray < 190).astype(np.float32), 2) + 0.02 * nA
    return lin, rough, metal, hgt


def chassis_texture(s=1024):
    """Underbody steel (black chassis paint, road grime), skirt panel grey, tyre rubber + sidewall, aluminium rim."""
    n1 = periodic_noise(s, 2.0, 44); n2 = periodic_noise(s, 0.8, 45, lo=80)
    lin = np.zeros((s, s, 3), np.float32); rough = np.zeros((s, s)); metal = np.zeros((s, s)); hgt = np.full((s, s), 0.5)
    q = s // 2
    # TL chassis black paint + grime
    lin[:q, :q] = np.array([0.025, 0.025, 0.027]) * (0.8 + 0.5 * n1[:q, :q, None]) + np.array([0.08, 0.065, 0.05]) * np.clip(n1[:q, :q, None] - 0.4, 0, 1)
    rough[:q, :q] = 0.6 + 0.3 * n1[:q, :q]; metal[:q, :q] = 0.2
    # TR skirt panel: light grey thermoplastic, splash dirt
    lin[:q, q:] = np.array([0.42, 0.43, 0.44]) * (0.9 + 0.1 * n1[:q, q:, None]) * (1 - 0.35 * np.linspace(0, 1, q)[:, None, None])
    rough[:q, q:] = 0.55 + 0.3 * n1[:q, q:]
    # BL tyre: tread (u around, v across) + sidewall lettering-free texture
    yy, xx = np.mgrid[0:q, 0:q] / q
    groove = (np.abs(((xx * 4) % 1) - 0.5) < 0.06) | (np.abs(((yy * 40) % 1) - 0.5) < 0.05) * (np.abs(xx - 0.5) < 0.35)
    lin[q:, :q] = np.array([0.018, 0.018, 0.019]) * (0.8 + 0.4 * n2[q:, :q, None]) + np.array([0.06, 0.05, 0.04]) * np.clip(n1[q:, :q, None] - 0.6, 0, 1)
    rough[q:, :q] = 0.88; hgt[q:, :q] = 0.6 - 0.3 * groove
    # BR polished aluminium rim with brake-dust
    lin[q:, q:] = np.array([0.75, 0.76, 0.77]) * (0.85 + 0.15 * n2[q:, q:, None]) * (1 - 0.4 * np.clip(n1[q:, q:, None] - 0.45, 0, 1))
    rough[q:, q:] = 0.22 + 0.3 * np.clip(n1[q:, q:] - 0.45, 0, 1); metal[q:, q:] = 1
    return lin, rough, metal, hgt


def atlas():
    sl, sr, sm, sh = side_texture()
    rl, rr, rm, rh = rear_texture()
    cl, cr, cm, ch = chassis_texture()
    lin = np.zeros((N, N, 3), np.float32); rough = np.ones((N, N)); metal = np.zeros((N, N)); hgt = np.full((N, N), 0.5)
    lin[0:512] = sl; rough[0:512] = sr; metal[0:512] = sm; hgt[0:512] = sh
    # front + roof: plain white composite / aluminium roof sheet with dirt
    nf = periodic_noise(512, 2.0, 46)
    lin[512:1024] = np.array([0.80, 0.81, 0.81])[None, None] * (0.85 + 0.15 * np.tile(nf, (1, 4))[..., None])
    rough[512:1024] = 0.45 + 0.2 * np.tile(nf, (1, 4))
    lin[1024:, :1024] = rl; rough[1024:, :1024] = rr; metal[1024:, :1024] = rm; hgt[1024:, :1024] = rh
    lin[1024:, 1024:] = cl; rough[1024:, 1024:] = cr; metal[1024:, 1024:] = cm; hgt[1024:, 1024:] = ch
    ao = np.clip(cavity_ao(hgt, (2, 5)), 0.6, 1)
    return to8(srgb_encode(lin)), orm(ao, np.clip(rough, 0, 1), np.clip(metal, 0, 1)), height_to_normal(hgt, 2.0)


# atlas UV rects (u0, v0, u1, v1) in 0..1 with v down (glTF)
R_SIDE = (0, 0, 1, 0.25); R_FRONT = (0, 0.25, 0.5, 0.5); R_ROOF = (0.5, 0.25, 1, 0.5)
R_REAR = (0, 0.5, 0.5, 1); R_CHASSIS = (0.5, 0.5, 0.75, 0.75); R_SKIRT = (0.75, 0.5, 1, 0.75)
R_TYRE = (0.5, 0.75, 0.75, 1); R_RIM = (0.75, 0.75, 1, 1)


def rect_uv(m, start, rect):
    """Remap UVs of vertices added since `start` (assumed in 0..1 locally, or tiled) into an atlas rect."""
    u0, v0, u1, v1 = rect
    for k in range(start, len(m.uv)):
        u, v = m.uv[k]
        u = u - math.floor(u) if (u < 0 or u > 1) else u
        v = v - math.floor(v) if (v < 0 or v > 1) else v
        m.uv[k] = (u0 + (u1 - u0) * u, v0 + (v1 - v0) * v)


def box_rect(m, center, size, rect):
    s = len(m.uv); m.box(center, size, uv_scale=0.5); rect_uv(m, s, rect)


def tyre(m, cx, cy, cz, seg):
    s = len(m.uv)
    r, w = TIRE_R, TIRE_W
    prof = [(0.29, -w / 2), (r - 0.06, -w / 2), (r - 0.015, -w / 2 + 0.02), (r, -w / 2 + 0.06), (r, w / 2 - 0.06), (r - 0.015, w / 2 - 0.02), (r - 0.06, w / 2), (0.29, w / 2)]
    # lathe offsets run along +x
    lathe(m, [(a, b) for a, b in prof], (cx, cy, cz), 'x', seg, uv_v=1 / 0.9)
    rect_uv(m, s, R_TYRE)
    s = len(m.uv)
    lathe(m, [(0.29, w / 2), (0.2, w / 2 - 0.02), (0.11, w / 2 - 0.05), (0.0, w / 2 - 0.05)], (cx, cy, cz), 'x', max(8, seg // 2), uv_v=2)
    lathe(m, [(0.0, -w / 2 + 0.05), (0.11, -w / 2 + 0.05), (0.2, -w / 2 + 0.02), (0.29, -w / 2)], (cx, cy, cz), 'x', max(8, seg // 2), uv_v=2)
    rect_uv(m, s, R_RIM)


def build(lod):
    body, chassis, wheels, glow = Mesh(), Mesh(), Mesh(), Mesh()
    z0, z1 = -L / 2, L / 2  # nose at -Z
    y0, y1 = BOX_Y0, HT
    x0, x1 = -W / 2, W / 2
    # sides: right side (+X) viewer's right = -Z.. u increases toward the viewer's right. For +X face, right = up x n = (0,1,0)x(1,0,0) = -Z
    s = len(body.uv)
    body.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], (0, 1), (1, 1), (1, 0), (0, 0))  # u: rear->nose on curb side so text reads L->R
    rect_uv(body, s, R_SIDE)
    s = len(body.uv)
    body.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], (0, 1), (1, 1), (1, 0), (0, 0))  # left side: nose->rear
    rect_uv(body, s, R_SIDE)
    s = len(body.uv)
    body.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], (0, 1), (1, 1), (1, 0), (0, 0)); rect_uv(body, s, R_FRONT)
    s = len(body.uv)
    body.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], (0, 0), (1, 0), (1, 1), (0, 1)); rect_uv(body, s, R_ROOF)
    s = len(body.uv)
    body.quad([x0, DECK - 0.03, z1 + 0.005], [x1, DECK - 0.03, z1 + 0.005], [x1, y1, z1 + 0.005], [x0, y1, z1 + 0.005], (0, 1), (1, 1), (1, 0), (0, 0)); rect_uv(body, s, R_REAR)
    # floor underside
    s = len(chassis.uv)
    chassis.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], (0, 0), (1, 0), (1, 4), (0, 4), nrm=(0, -1, 0))
    chassis.i[-6:] = [chassis.i[-6 + k] for k in (0, 2, 1, 3, 5, 4)]
    rect_uv(chassis, s, R_CHASSIS)
    # main beams + crossmember suggestion
    for bx in (-0.48, 0.48):
        box_rect(chassis, (bx, DECK - 0.15, 0.6), (0.12, 0.26, L - 2.4), R_CHASSIS)
    if lod == 0:
        for k in range(14):
            box_rect(chassis, (0, DECK - 0.05, z0 + 1.6 + k * 0.95), (W - 0.3, 0.08, 0.08), R_CHASSIS)
    # landing gear (2 legs + sand shoes + crank)
    lgz = z0 + 0.914 + 2.29
    for bx in (-0.55, 0.55):
        box_rect(chassis, (bx, DECK * 0.5, lgz), (0.11, DECK - 0.1, 0.11), R_CHASSIS)
        box_rect(chassis, (bx, 0.03, lgz), (0.28, 0.05, 0.28), R_CHASSIS)
    if lod == 0:
        box_rect(chassis, (0, DECK * 0.55, lgz), (1.1, 0.05, 0.05), R_CHASSIS)
        box_rect(chassis, (x1 - 0.1, DECK * 0.62, lgz), (0.2, 0.04, 0.04), R_CHASSIS)
        # kingpin plate
        box_rect(chassis, (0, DECK - 0.07, z0 + 0.9), (1.6, 0.04, 1.6), R_CHASSIS)
    # slider + axles + wheels
    rear_axle = z1 - 1.68
    axles = (rear_axle - 1.245, rear_axle)
    box_rect(chassis, (0, DECK - 0.33, (axles[0] + axles[1]) / 2), (1.0, 0.16, 3.4), R_CHASSIS)
    seg = 24 if lod == 0 else 10
    for az in axles:
        chassis.cylinder((x0 + 0.25, TIRE_R, az), (1, 0, 0), 0.065, W - 0.5, seg=8, cap=False); rect_uv(chassis, len(chassis.uv) - 8 * 4, R_CHASSIS)
        for side in (-1, 1):
            outer = side * (W / 2 - TIRE_W / 2 - 0.005); inner = outer - side * 0.33
            for cx in (outer, inner) if lod == 0 else (outer - side * 0.165,):
                if lod == 1:
                    s = len(wheels.uv)
                    lathe(wheels, [(0.0, -0.3), (TIRE_R, -0.3), (TIRE_R, 0.3), (0.0, 0.3)], (cx, TIRE_R, az), 'x', seg); rect_uv(wheels, s, R_TYRE)
                else:
                    tyre(wheels, cx, TIRE_R, az, seg)
            if lod == 0:  # suspension air bag + hanger
                box_rect(chassis, (side * 0.48, TIRE_R + 0.3, az + 0.35), (0.25, 0.3, 0.25), R_CHASSIS)
    # side skirts between landing gear and slider
    sk0, sk1 = lgz + 0.5, axles[0] - 0.9
    for sx in (x0 + 0.03, x1 - 0.03):
        box_rect(chassis, (sx, DECK - 0.42, (sk0 + sk1) / 2), (0.012, 0.72, sk1 - sk0), R_SKIRT)
    # rear impact guard (ICC) at 22 in, uprights, mud flaps, bumper
    box_rect(chassis, (0, 0.56, z1 - 0.25), (W - 0.25, 0.1, 0.1), R_CHASSIS)
    for bx in (-0.7, 0.7):
        box_rect(chassis, (bx, 0.85, z1 - 0.3), (0.08, 0.6, 0.08), R_CHASSIS)
    for side in (-1, 1):
        box_rect(chassis, (side * (W / 2 - 0.3), 0.55, rear_axle + 0.7), (0.6, 0.62, 0.01), R_CHASSIS)
    # lights: tail/stop pairs + amber side markers (emissive)
    for side in (-1, 1):
        for k in range(2):
            glow.box((side * (W / 2 - 0.35 - k * 0.2), DECK - 0.1, z1 + 0.01), (0.1, 0.1, 0.015))
        if lod == 0:
            for zz in (z0 + 0.15, 0.0, z1 - 0.15):
                glow.box((side * (W / 2 + 0.006), DECK + 0.12, zz), (0.012, 0.05, 0.1))
    for v in range(len(glow.uv)): glow.uv[v] = (0.5, 0.5)
    return body, chassis, wheels, glow


def main():
    b, o, n = atlas()
    Image.fromarray(b).resize((1024, 1024)).save('/tmp/trailer_atlas.png')
    out = OUT / 'models' / 'semi-trailer-53ft-blueback'
    small = lambda a: np.asarray(Image.fromarray(a).resize((1024, 1024), Image.LANCZOS))
    for lod in (0, 1):
        body, chassis, wheels, glow = build(lod)
        tex = [png_bytes(b if lod == 0 else small(b)), png_bytes(o if lod == 0 else small(o)), png_bytes(n if lod == 0 else small(n))]
        lamp = pbr('Tail / marker lamps (emissive)', color=(0.6, 0.05, 0.04, 1), metal=0, rough=0.2)
        lamp['emissiveFactor'] = [1.0, 0.08, 0.05]
        mats = [pbr('Trailer body (composite plate, aluminium rails, livery)', 0, 1, 2, metal=1, rough=1),
                pbr('Trailer chassis, skirts, tyres, rims', 0, 1, 2, metal=1, rough=1), lamp]
        t = write_glb(out / f'raw_lod{lod}.glb', [(body, 0, 'body'), (merge(chassis, wheels), 1, 'running_gear'), (glow, 2, 'lamps')], mats, tex,
                      f'SemiTrailer53_Blueback_LOD{lod}', {'length_m': L, 'width_m': W, 'height_m': HT, 'nose': '-Z', 'kingpin_z_m': -L / 2 + 0.914, 'lod': lod,
                                                           'note': 'amber side markers share the red lamp material; tint per instance if needed'})
        print('trailer lod', lod, 'tri', t)


if __name__ == '__main__':
    main()
