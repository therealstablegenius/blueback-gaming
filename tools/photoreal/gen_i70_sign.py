"""Ground-mounted freeway advance guide sign: [I-70 shield] EAST / Kansas City / 1 MILE.

Reference (FHWA MUTCD 2023 ch. 2E, Standard Highway Signs M1-1 Interstate route sign, FHWA color spec 23 CFR 655 App.):
- Panel 18 ft x 11 ft (5.486 x 3.353 m; sized so 36 in shield + two 20 in legend lines fit MUTCD spacing), 0.125 in (3.2 mm) aluminium, extruded Z-bar stiffeners on back.
- Green guide background, white retroreflective legend/border; border 2 in, inset 1 in; corner radius 12 in.
- Freeway legend: place-name upper case 20 in / lower case 15 in; cardinal direction 15 in; 'MILE' 15 in, digit 20 in.
- Interstate shield 36 in on guide signs (2-digit), blue field with red top band and white border.
- Bottom of sign 7 ft (2.134 m) above the edge of the travelled way; two W8x18 breakaway steel posts.
Font: Overpass Bold (SIL OFL 1.1, derived from Highway Gothic forms) rasterised into the texture at
build time; font file is fetched from Google Fonts (OFL) into tools/photoreal/fonts/ if missing.
Colours: approximate FHWA green PR (#006B54), blue (#003F87), red (#AF1E2D) in sRGB.
Origin: ground below sign centre, face toward +Z. Run: python3 tools/photoreal/gen_i70_sign.py
"""
import math, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pr_common import *
from gen_i70_guardrail import galvanized, ibeam

W_M, H_M = 5.486, 3.353
PX_PER_M = 2048 / W_M  # ~373 px/m, 9.5 px per inch
W, H = 2048, int(round(H_M * PX_PER_M))  # 2048 x 1252
IN = 0.0254 * PX_PER_M  # pixels per inch
FONT_DIR = Path(__file__).resolve().parent / 'fonts'
FONT_URL = 'https://github.com/google/fonts/raw/main/ofl/overpass/Overpass%5Bwght%5D.ttf'
GREEN, WHITE, BLUE, RED = (0, 107, 84), (240, 241, 236), (0, 63, 135), (175, 30, 45)


def font(px, weight=700):
    FONT_DIR.mkdir(exist_ok=True)
    f = FONT_DIR / 'Overpass-wght.ttf'
    if not f.exists():
        urllib.request.urlretrieve(FONT_URL, f)
    ft = ImageFont.truetype(str(f), int(px))
    try: ft.set_variation_by_axes([weight])
    except Exception: pass
    return ft


def cap_font(cap_in, weight=700):
    """Return a font whose capital-letter height equals cap_in inches."""
    probe = font(200, weight); b = probe.getbbox('H')
    return font(200 * cap_in * IN / (b[3] - b[1]), weight)


def interstate_shield(size, number='70'):
    """Original vector drawing of the M1-1 Interstate shield outline at `size` px (square box)."""
    s = size * 4  # supersample
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    def outline(inset):
        pts = []
        cx = s / 2; top = s * 0.06 + inset; side = s * 0.04 + inset; bottom = s * 0.97 - inset * 1.2
        # top edge: two shallow convex arcs meeting in a notch at centre
        for t in np.linspace(0, 1, 40):
            x = side + (cx - side) * t
            pts.append((x, top + s * 0.05 * math.sin(math.pi * t) * -1 + s * 0.045 * t))
        for t in np.linspace(0, 1, 40):
            x = cx + (s - side - cx) * t
            pts.append((x, top + s * 0.045 * (1 - t) - s * 0.05 * math.sin(math.pi * t)))
        # right side: straight then sweeping curve to bottom point
        for t in np.linspace(0, 1, 60):
            a = t * math.pi / 2
            pts.append((s - side - (cx - side) * (1 - math.cos(a)) ** 1.6, top + (bottom - top) * (0.28 + 0.72 * math.sin(a))))
        for t in np.linspace(1, 0, 60):
            a = t * math.pi / 2
            pts.append((side + (cx - side) * (1 - math.cos(a)) ** 1.6, top + (bottom - top) * (0.28 + 0.72 * math.sin(a))))
        return pts
    d.polygon(outline(0), fill=(20, 20, 20, 255))  # black outer edge
    d.polygon(outline(s * 0.018), fill=WHITE + (255,))
    inner = outline(s * 0.05)
    d.polygon(inner, fill=BLUE + (255,))
    # red band: clip by drawing red polygon then overlay
    band = Image.new('L', (s, s), 0); ImageDraw.Draw(band).rectangle([0, 0, s, s * 0.30], fill=255)
    inner_mask = Image.new('L', (s, s), 0); ImageDraw.Draw(inner_mask).polygon(inner, fill=255)
    red = Image.new('RGBA', (s, s), RED + (255,))
    img.paste(red, (0, 0), Image.fromarray(np.minimum(np.asarray(band), np.asarray(inner_mask))))
    sep = Image.new('L', (s, s), 0); ImageDraw.Draw(sep).rectangle([0, s * 0.30 - s * 0.009, s, s * 0.30 + s * 0.009], fill=255)
    img.paste(Image.new('RGBA', (s, s), WHITE + (255,)), (0, 0), Image.fromarray(np.minimum(np.asarray(sep), np.asarray(inner_mask))))
    f = font(s * 0.105, 800); tw = d.textlength('INTERSTATE', font=f)
    d.text((s / 2 - tw / 2, s * 0.155), 'INTERSTATE', font=f, fill=WHITE, anchor='lm')
    f2 = font(s * 0.52, 800)
    d.text((s / 2, s * 0.64), number, font=f2, fill=WHITE, anchor='mm')
    return img.resize((size, size), Image.LANCZOS)


def sign_face(seed=170):
    img = Image.new('RGB', (W, H), GREEN); d = ImageDraw.Draw(img)
    r_corner = 12 * IN
    # white border 2 in, inset 1 in
    d.rounded_rectangle([1 * IN, 1 * IN, W - 1 * IN, H - 1 * IN], radius=r_corner - IN, outline=WHITE, width=int(2 * IN))
    shield = interstate_shield(int(36 * IN))
    top = 8 * IN
    card = cap_font(15)
    cw = d.textlength('EAST', font=card)
    gap = 8 * IN
    x0 = W / 2 - (shield.width + gap + cw) / 2
    img.paste(shield, (int(x0), int(top)), shield)
    d.text((x0 + shield.width + gap, top + shield.height * 0.5 + 7.5 * IN), 'EAST', font=card, fill=WHITE, anchor='ls')
    place = cap_font(20)
    base1 = top + shield.height + 12 * IN + 20 * IN
    d.text((W / 2, base1), 'Kansas City', font=place, fill=WHITE, anchor='ms')
    digit, word = cap_font(20), cap_font(15)
    y = base1 + 15 * IN + 20 * IN
    w1 = d.textlength('1', font=digit); w2 = d.textlength('MILE', font=word); sp = 7 * IN
    xs = W / 2 - (w1 + sp + w2) / 2
    d.text((xs, y), '1', font=digit, fill=WHITE, anchor='ls')
    d.text((xs + w1 + sp, y), 'MILE', font=word, fill=WHITE, anchor='ls')
    face = np.asarray(img, np.float32) / 255
    # corner mask (rounded panel), alpha used as MASK in glTF
    mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=r_corner, fill=255)
    mask = np.asarray(mask, np.float32) / 255
    # weathering: road-spray dirt from the bottom, rain streaks from the top edge, sheeting fade, bird/insect specks
    r = rng(seed)
    yy = np.linspace(0, 1, H)[:, None]
    n1 = np.asarray(Image.fromarray(to8(periodic_noise(2048, 2.4, seed))).resize((W, H)), np.float32) / 255
    n2 = np.asarray(Image.fromarray(to8(periodic_noise(2048, 1.0, seed + 1, lo=30))).resize((W, H)), np.float32) / 255
    streak = ndimage.gaussian_filter(np.asarray(Image.fromarray(to8(periodic_noise(2048, 1.4, seed + 2))).resize((W, H)), np.float32) / 255, (40, 1.2))
    streak = np.clip((streak - streak.mean()) * 6, 0, 1) * np.clip(1.2 - yy * 1.4, 0, 1)
    spray = np.clip((yy - 0.6) * 2.5, 0, 1) * (0.5 + 0.5 * n1)
    lin = np.power(face, 2.2)
    lin *= (1 - 0.10 * streak - 0.22 * spray)[..., None]
    lin = lin * (1 - 0.15 * spray[..., None]) + np.array([0.09, 0.08, 0.06]) * 0.15 * spray[..., None]
    lin *= (0.95 + 0.05 * n1)[..., None]
    specks = (n2 > 0.93)
    lin[specks] *= 0.6
    base = np.concatenate([to8(srgb_encode(lin)), to8(mask[..., None])], -1)
    # roughness: sheeting is fairly smooth acrylic over micro-prisms; dirt rougher
    rough = 0.5 + 0.3 * spray + 0.12 * streak + 0.05 * n1
    # micro-prism sheeting texture is sub-texel at this density (would alias into glare), so only broad
    # orange-peel undulation is baked; legend edges get a slight raised demountable-copy lip.
    h = 0.5 + 0.05 * n1 - 0.05 * spray
    # edge: legend has slight raised sheeting edge (demountable copy look)
    legend = (face.mean(-1) > 0.75).astype(np.float32)
    h += ndimage.gaussian_filter(legend, 1.0) * 0.12
    normal = height_to_normal(h, 3.0)
    return base, orm(np.ones_like(rough), np.clip(rough, 0, 1), np.zeros_like(rough)), normal


def aluminium_back(n=512, seed=171):
    g = periodic_noise(n, 2.0, seed); brush = wrap_blur(periodic_noise(n, 0.3, seed + 1, lo=80), (0.5, 30))
    base = np.array([0.6, 0.61, 0.62]) * (0.85 + 0.15 * g[..., None])
    rough = 0.38 + 0.2 * g + 0.1 * brush
    h = 0.5 + 0.1 * brush
    return to8(srgb_encode(base)), orm(np.ones_like(g), rough, np.full_like(g, 0.95)), height_to_normal(h, 1.0)


def build(lod):
    face, back, post = Mesh(), Mesh(), Mesh()
    y0 = 2.134; y1 = y0 + H_M; t = 0.0032
    zf = 0.0
    # face sheet sits 10 mm in front of the back plate's front face so 24-bit depth at ~100 m (near 0.1) can't z-fight
    # face quad (UV 0..1), alpha MASK trims rounded corners; back plate box slightly inset
    face.quad([-W_M / 2, y0, zf + 0.005], [W_M / 2, y0, zf + 0.005], [W_M / 2, y1, zf + 0.005], [-W_M / 2, y1, zf + 0.005], (0, 1), (1, 1), (1, 0), (0, 0))
    inset = 0.08
    back.box((0, (y0 + y1) / 2, zf - 0.005 - t / 2), (W_M - inset, H_M - inset, t))
    if lod == 0:  # 4 horizontal extruded stiffeners, 2 in deep
        for k in range(4):
            yc = y0 + 0.25 + k * (H_M - 0.5) / 3
            back.box((0, yc, zf - t - 0.025), (W_M - 0.12, 0.05, 0.05))
    for px in (-W_M * 0.27, W_M * 0.27):
        if lod == 0:
            ibeam(post, px, zf - t - 0.05 - 0.207 / 2, -0.15, y1 - 0.05, d=0.207, bf=0.133, tf=0.0084, tw=0.0058)
            # breakaway slip base plates at grade
            post.box((px, 0.07, zf - t - 0.05 - 0.207 / 2), (0.28, 0.03, 0.32))
        else:
            post.box((px, (y1 - 0.2) / 2, zf - t - 0.05 - 0.207 / 2), (0.133, y1 - 0.1, 0.207))
    return face, back, post


def main():
    d = OUT / 'models' / 'i70-guide-sign-kansas-city'
    fb, fo, fn = sign_face()
    ab, ao_, an = aluminium_back()
    gb, go, gn = galvanized(seed=17)
    for lod in (0, 1):
        fbl = fb if lod == 0 else np.asarray(Image.fromarray(fb).resize((1024, 626), Image.LANCZOS))
        tex = [png_bytes(fbl), png_bytes(fo if lod == 0 else np.asarray(Image.fromarray(fo).resize((1024, 626)))),
               png_bytes(fn if lod == 0 else np.asarray(Image.fromarray(fn).resize((1024, 626)))),
               png_bytes(ab), png_bytes(ao_), png_bytes(an), png_bytes(gb), png_bytes(go), png_bytes(gn)]
        mats = [pbr('Retroreflective guide sheeting (green/white)', 0, 1, 2, metal=0, rough=1, alpha='MASK'),
                pbr('Mill aluminium sign back', 3, 4, 5, metal=1, rough=1),
                pbr('Galvanized steel post', 6, 7, 8, metal=1, rough=1)]
        face, back, post = build(lod)
        tri = write_glb(d / f'raw_lod{lod}.glb', [(face, 0, 'face'), (back, 1, 'back'), (post, 2, 'posts')], mats, tex,
                        f'I70_GuideSign_KansasCity_LOD{lod}', {'panel_m': [W_M, H_M], 'bottom_height_m': 2.134, 'face': '+Z', 'lod': lod,
                                                               'retroreflective_hint': 'drive emissiveIntensity from headlight angle'})
        print('sign lod', lod, 'tri', tri)
    Image.fromarray(fb).convert('RGB').resize((1024, 626)).save('/tmp/sign_face.png')


if __name__ == '__main__':
    main()
