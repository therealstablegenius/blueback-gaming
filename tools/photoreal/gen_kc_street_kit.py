#!/usr/bin/env python3
"""Maps for the Kansas City street kit (She Devil storefronts, street furniture, trees, sidewalk).

Everything is drawn by code; no photographs or downloads. The shapes are built by
axiom0-casino/floor/she-devil-street-kit.js (nothing is modelled in a file).

Reference sizes: 1 atlas cell = 2 m of stone, brick, wood or metal (128 px/m at 1K); brick 203 x 57 mm
faces on a 67 mm course; slab joints 1.5 m apart (5 ft); shutter slats 76 mm; sign boards 5.2 x 0.65 m.

Atlas, 4 x 4 cells, row 0 at the top:
  0 limestone      1 pressed brick   2 painted wood   3 painted iron
  4 canvas         5 striped canvas  6 roll-up slats  7 bark
  8 bare twigs     9 summer leaves  10 bench slats   11 pit soil
  row 3: eight 512 x 64 sign boards, invented generic trades, no real businesses
Lettering: Lato Black and Linux Libertine Bold (both SIL OFL 1.1), rasterised.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pr_common import rng, periodic_noise as noise, wrap_blur, height_to_normal as normal8, cavity_ao, to8

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../assets/photoreal/models/kc-street-kit')
C = 512  # work at twice the shipped size, then reduce
FONTS = ['/usr/share/fonts/truetype/lato/Lato-Black.ttf', '/usr/share/fonts/opentype/linux-libertine/LinLibertine_RB.otf']


def n01(n, beta, seed, **k):
    a = noise(n, beta, seed, **k); a = a - a.min(); return a / a.max()


def height_to_normal(h, strength): return normal8(h, strength) / 255


def rgb(*c): return np.array(c, float) / 255


def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]


def speck(n, seed, amt, sigma=0.7): return wrap_blur(rng(seed).random((n, n)), sigma) * amt - amt / 2


yy, xx = np.mgrid[0:C, 0:C]
yn = yy / C


def surface(col, h, rough, metal=0.0, strength=3.0, alpha=None):
    """One finished cell: colour, height, roughness -> colour, normal, occlusion/roughness/metal."""
    ao = np.clip(cavity_ao(h), 0, 1)
    m = np.full((C, C), metal) if np.isscalar(metal) else metal
    return dict(c=np.clip(col, 0, 1), n=height_to_normal(h, strength), o=np.dstack([ao, np.clip(rough, 0.05, 1), m]), a=np.ones((C, C)) if alpha is None else alpha)


def limestone():
    big, fine = n01(C, 2.2, 1), n01(C, 1.0, 2)
    col = mix(np.ones((C, C, 3)) * rgb(196, 184, 160), rgb(158, 146, 124), big * .8) + speck(C, 3, .22)[..., None]
    pits = (n01(C, 1.2, 4) > .74) * .5
    streak = np.clip(n01(C, 1.6, 5) * 1.4 - .6, 0, 1); streak = wrap_blur(np.repeat(streak[:1], C, 0), 1.2)
    col = mix(col, rgb(92, 84, 74), np.clip(streak * .35 + pits * .5, 0, .6))
    return surface(col, fine * .6 - wrap_blur(pits, 1) * 1.4 + big * .5, .82 + fine * .12, strength=2.2)


def brick():
    rows, cols = 30, 10; ph, pw = C / rows, C / cols
    r = (yy // ph).astype(int); xo = (xx + (r % 2) * pw / 2) % C; c = (xo // pw).astype(int)
    fy, fx = yy % ph, xo % pw; edge = np.minimum(np.minimum(fy, ph - fy), np.minimum(fx, pw - fx) * 1.0)
    face = np.clip((edge - 1.0) / 1.4, 0, 1); pick = rng(7).random((rows, cols))[r % rows, c % cols]; dark = rng(8).random((rows, cols))[r % rows, c % cols] > .86
    base = mix(np.ones((C, C, 3)) * rgb(164, 92, 66), rgb(126, 64, 48), pick); base[dark] *= .66
    base = base * (1 + speck(C, 9, .5)[..., None]); mortar = np.ones((C, C, 3)) * rgb(150, 138, 122) * (1 + speck(C, 10, .3)[..., None])
    col = mix(mortar, base, face); soot = n01(C, 2.4, 11); col = col * (1 - .28 * soot[..., None])
    return surface(col, face * 2.2 + n01(C, 1, 12) * .5, .86 - face * .06 + n01(C, 1, 13) * .1, strength=2.4)


def painted_wood():
    g = n01(C, 1.2, 15)
    lines = wrap_blur(rng(16).random((1, C)).repeat(C, 0), .8) * .6 + g * .3
    chips = (n01(C, 1.7, 17) > .80); chips = wrap_blur(chips.astype(float), .8)
    col = np.ones((C, C, 3)) * rgb(226, 224, 216) * (1 + (lines - .5)[..., None] * .10); col = mix(col, rgb(120, 100, 78), chips * .8)
    dirt = np.clip(yn * 1.6 - 1.0, 0, 1) * n01(C, 1.8, 18); col = mix(col, rgb(96, 86, 74), dirt * .7 + n01(C, 2.2, 19) * .10)
    return surface(col, lines * .7 - chips * 1.2, .46 + g * .16 + chips * .3, strength=2.0)


def painted_iron():
    g = n01(C, 1.4, 20); chips = wrap_blur((n01(C, 1.6, 21) > .83).astype(float), .9)
    col = np.ones((C, C, 3)) * rgb(214, 214, 210) * (.94 + g[..., None] * .08); rust = mix(np.ones((C, C, 3)) * rgb(112, 58, 30), rgb(66, 38, 26), n01(C, 1, 22))
    halo = np.clip(wrap_blur(chips, 6) * 1.6, 0, 1) * .35
    col = mix(mix(col, rgb(128, 84, 54), halo), np.ones((C, C, 3)), np.zeros((C, C))); col = col * (1 - chips[..., None]) + rust * chips[..., None]
    return surface(col, g * .5 - chips * 1.0, .38 + g * .14 + chips * .45, strength=1.8)


def canvas(stripe):
    weave = (np.sin(xx * np.pi / 2) * .5 + np.sin(yy * np.pi / 2) * .5) * .10
    wrink = n01(C, 2.6, 23 + stripe); fade = n01(C, 2.0, 25 + stripe)
    col = np.ones((C, C, 3)) * rgb(226, 222, 210)
    if stripe: s = np.clip(np.sin(xx / C * np.pi * 2 * 5) * 9 + .5, 0, 1); col = mix(np.ones((C, C, 3)) * rgb(232, 226, 210), rgb(96, 92, 88), s)
    col = col * (1 + weave[..., None]) * (.86 + .16 * fade[..., None])
    run = wrap_blur(np.repeat(n01(C, 1.4, 27 + stripe)[:1], C, 0), 1.5); col = mix(col, rgb(88, 80, 68), np.clip(yn * .9, 0, 1) * np.clip(run * 1.5 - .6, 0, 1) * .5)
    return surface(col, wrink * 7 + weave * 2, .88 + fade * .08, strength=1.6)


def shutter():
    n = 26; f = (yy / C * n) % 1; prof = np.sin(np.clip(f, 0, 1) * np.pi) ** .55
    g = n01(C, 1.6, 30); run = wrap_blur(np.repeat(n01(C, 1.3, 31)[:1], C, 0), 1.2)
    col = np.ones((C, C, 3)) * rgb(176, 178, 176) * (.86 + .2 * prof[..., None]); rust = np.clip((1 - prof) * 1.3 - .5, 0, 1) * np.clip(g * 2 - .8, 0, 1)
    col = mix(col, rgb(116, 66, 36), rust * .8); col = mix(col, rgb(84, 78, 72), np.clip(run * 1.6 - .7, 0, 1) * .35 + np.clip(yn - .7, 0, 1) * g)
    return surface(col, prof * 9 + g * .4, .50 + g * .2 + rust * .3, metal=.25, strength=2.4)


def bark():
    a = noise(C, 1.7, 33); b = np.repeat(noise(C, 1.2, 34)[::16], 16, 0)[:C]; b = wrap_blur(b, 1.0) * 1.6; v = a * .4 + b; v = (v - v.min()) / (v.max() - v.min()); ridge = 1 - np.abs(v * 2 - 1); ridge = np.clip((ridge - .35) * 1.7, 0, 1)
    col = mix(np.ones((C, C, 3)) * rgb(58, 50, 43), rgb(122, 110, 96), ridge) * (.86 + .28 * n01(C, 1, 35)[..., None]); col = mix(col, rgb(104, 112, 84), np.clip(n01(C, 2, 36) * 2 - 1.35, 0, .4))
    return surface(col, ridge * 6 + n01(C, 1, 37), np.full((C, C), .93), strength=2.2)


def twigs():
    """A branch end, growing from the middle of the bottom edge."""
    S = 2; im = Image.new('L', (C * S, C * S), 0); sh = Image.new('L', im.size, 120); d, e = ImageDraw.Draw(im), ImageDraw.Draw(sh); r = rng(40)
    def grow(x, y, a, L, w, k):
        for i in range(6):
            a += r.normal(0, .10); nx, ny = x + np.sin(a) * L / 6, y - np.cos(a) * L / 6; ww = max(1, int(w * (1 - i / 9)))
            if not (8 < nx < C * S - 8 and 8 < ny < C * S - 4): return
            d.line([x, y, nx, ny], fill=255, width=ww); e.line([x, y, nx, ny], fill=int(120 + r.random() * 90), width=ww); x, y = nx, ny
            if k and i > 0 and r.random() < .85: s = 1 if r.random() < .5 else -1; grow(x, y, a + s * r.uniform(.4, .95), L * r.uniform(.45, .7), ww * .62, k - 1)
        if k: grow(x, y, a + r.normal(0, .3), L * .6, w * .5, k - 1)
    for a, L in ((-.62, 560), (-.2, 640), (.24, 640), (.66, 540), (-1.05, 430), (1.05, 430)): grow(C * S / 2, C * S - 6, a, L, 13, 4)
    al = np.asarray(im.resize((C, C), Image.BOX), float) / 255; al = np.clip(al * 1.9, 0, 1); v = np.asarray(sh.resize((C, C), Image.BOX), float) / 255
    col = mix(np.ones((C, C, 3)) * rgb(62, 53, 46), rgb(112, 101, 89), v)
    return surface(col, al * 2, np.full((C, C), .92), strength=1.2, alpha=al)


def leaves():
    im = Image.new('RGBA', (C * 2, C * 2), (60, 84, 38, 0)); d = ImageDraw.Draw(im); r = rng(44); H = np.zeros((C, C))
    for k in range(1500):
        a, q = r.random() * 6.283, r.random() ** .55 * C * .93; x, y = C + np.cos(a) * q, C + np.sin(a) * q * .95; t = r.random() * 6.283; L, w = r.uniform(22, 36), r.uniform(10, 17); b = .55 + .45 * k / 1500 + r.normal(0, .07); g = np.array([88, 122, 52]) * b + r.normal(0, 6, 3)
        u, v = np.array([np.cos(t), np.sin(t)]), np.array([-np.sin(t), np.cos(t)]); p = [tuple(np.array([x, y]) + u * L * a1 + v * w * b1) for a1, b1 in ((-1, 0), (-.4, .8), (.3, .75), (1, 0), (.3, -.75), (-.4, -.8))]
        d.polygon(p, fill=tuple(int(np.clip(z, 0, 255)) for z in g) + (255,)); d.line([p[0], p[3]], fill=tuple(int(np.clip(z * 1.22, 0, 255)) for z in g) + (255,), width=2)
    a = np.asarray(im.resize((C, C), Image.LANCZOS), float) / 255; al = np.clip(a[..., 3] * 1.3, 0, 1); lum = a[..., :3].mean(2)
    return surface(np.where(al[..., None] > .05, a[..., :3], rgb(60, 84, 38)), lum * 8, np.full((C, C), .72), strength=1.4, alpha=al)


def slats():
    n = 6; f = (yy / C * n) % 1; body = np.clip(np.minimum(f, 1 - f) * 22 - .6, 0, 1); k = (yy / C * n).astype(int)
    g = noise(C, 1.3, 50); g = wrap_blur(np.repeat(g[:, ::12], 12, 1)[:, :C], 1); g = (g - g.min()) / (g.max() - g.min()); tone = rng(51).random(n)[k]
    col = mix(np.ones((C, C, 3)) * rgb(134, 92, 58), rgb(92, 60, 38), g) * (.82 + .3 * tone[..., None]); col = mix(col, rgb(130, 122, 112), n01(C, 2, 52) * .35); col *= (.18 + .82 * body)[..., None]
    return surface(col, body * 5 + g * 1.2, .62 + g * .2, strength=2.0)


def soil():
    g, f = n01(C, 1.4, 55), n01(C, .6, 56); col = mix(np.ones((C, C, 3)) * rgb(66, 50, 38), rgb(38, 28, 22), g) * (.7 + .6 * f[..., None]); chip = n01(C, 1.0, 57) > .72; col[chip] = col[chip] * .5 + rgb(128, 100, 72) * .5
    return surface(col, f * 4 + g * 4, np.full((C, C), .95), strength=2.4)


SIGNS = [('BARBER SHOP', 0, (24, 44, 78), (240, 232, 208)), ('RECORDS & TAPES', 0, (120, 28, 26), (250, 224, 150)), ('SHOE REPAIR', 1, (30, 66, 48), (238, 226, 190)), ('HARDWARE', 0, (196, 150, 40), (32, 26, 22)),
         ('LAUNDRY', 0, (226, 224, 214), (22, 76, 116)), ('TAILOR', 1, (34, 30, 30), (220, 184, 104)), ('CAFE', 1, (92, 42, 30), (246, 232, 204)), ('FLOWERS', 1, (232, 222, 200), (112, 32, 66))]


def signs():
    """Hand-lettered boards: painted ground, inset line, faded and chipped."""
    W, Hh = 1024, 128; sheet = np.zeros((C, C * 4, 3)); hs = np.zeros((C, C * 4)); r = np.full((C, C * 4), .5)
    for k, (t, f, bg, fg) in enumerate(SIGNS):
        im = Image.new('RGB', (W, Hh), bg); d = ImageDraw.Draw(im); d.rectangle([12, 12, W - 13, Hh - 13], outline=fg, width=3); size = 88 if f == 0 else 98; font = ImageFont.truetype(FONTS[f], size); gap = 10 if f == 0 else 8
        w = sum(d.textlength(c, font=font) + gap for c in t) - gap; x = (W - w) / 2
        for pas in (0, 1):
            q = x
            for c in t: d.text((q + (3 if not pas else 0), Hh / 2 + (3 if not pas else 0)), c, font=font, fill=tuple(int(v * .5) for v in bg) if not pas else fg, anchor='lm'); q += d.textlength(c, font=font) + gap
        a = np.asarray(im, float) / 255; m = C * 2; wear = n01(m, 1.7, 60 + k)[:Hh, :W]; fade = n01(m, 2.2, 80 + k)[:Hh, :W]; chips = wrap_blur((wear > .86).astype(float), .8)[..., None]
        a = a * (.86 + .14 * fade[..., None]) * (1 - chips) + rgb(120, 108, 92) * chips; run = np.linspace(0, 1, Hh)[:, None, None]; a = a * (1 - .12 * run)
        y, x0 = (k // 2) * Hh, (k % 2) * W; sheet[y:y + Hh, x0:x0 + W] = a; edge = np.zeros((Hh, W)); edge[8:-8, 8:-8] = 1; hs[y:y + Hh, x0:x0 + W] = wrap_blur(edge, 2) * 3 - chips[..., 0]; r[y:y + Hh, x0:x0 + W] = .42 + .3 * chips[..., 0] + .1 * fade
    nrm = height_to_normal(hs, 1.6); return dict(c=sheet, n=nrm, o=np.dstack([np.ones_like(r), r, np.zeros_like(r)]), a=np.ones_like(r))


def rooms():
    """Four back walls seen through the glass: barber chairs, record bins, tool shelves, cafe counter. 256 px each."""
    N = 512; sheet = Image.new('RGB', (N * 2, N * 2)); r = rng(90); R = lambda a, b: r.uniform(a, b)
    def base(wall, low): im = Image.new('RGB', (N, N), wall); d = ImageDraw.Draw(im); d.rectangle([0, 330, N, N], fill=low); d.rectangle([0, 324, N, 332], fill=tuple(int(v * .6) for v in low)); return im, d
    pal = [(178, 62, 44), (214, 158, 60), (70, 108, 132), (84, 120, 82), (206, 196, 170), (120, 76, 110), (52, 52, 60), (190, 110, 70)]
    im, d = base((196, 206, 190), (112, 128, 118))  # barber: mirrors, shelf, two chairs
    for x in (40, 196, 352): d.rectangle([x - 6, 84, x + 126, 246], fill=(92, 68, 46)); d.rectangle([x, 90, x + 120, 240], fill=(150, 168, 172)); d.polygon([(x + 10, 230), (x + 70, 96), (x + 100, 96), (x + 40, 230)], fill=(186, 202, 204)); [d.rectangle([x + i * 13, 262 - h, x + i * 13 + 7, 262], fill=pal[int(R(0, 8))]) for i in range(9) for h in [int(R(10, 26))]]
    d.rectangle([20, 262, 492, 274], fill=(96, 72, 50))
    for x in (110, 330): d.rounded_rectangle([x, 250, x + 84, 372], 14, fill=(120, 28, 26)); d.rounded_rectangle([x - 10, 356, x + 94, 402], 12, fill=(142, 36, 32)); d.rectangle([x + 34, 402, x + 50, 474], fill=(168, 170, 170)); d.rectangle([x + 4, 470, x + 80, 484], fill=(120, 122, 122))
    sheet.paste(im, (0, 0))
    im, d = base((146, 92, 62), (84, 56, 42))  # records: sleeves on the wall, bins below
    for j in range(3):
        for i in range(7): c = pal[int(R(0, 8))]; x, y = 22 + i * 68, 60 + j * 76; d.rectangle([x, y, x + 58, y + 58], fill=c); q = pal[int(R(0, 8))]; d.ellipse([x + 14, y + 14, x + 44, y + 44], fill=q); d.rectangle([x, y, x + 58, y + 8], fill=tuple(int(v * .7) for v in c))
    for i in range(3): x = 14 + i * 166; d.rectangle([x, 366, x + 152, 480], fill=(120, 82, 52)); [d.polygon([(x + 6 + k * 9, 370), (x + 12 + k * 9, 336), (x + 20 + k * 9, 336), (x + 14 + k * 9, 370)], fill=pal[int(R(0, 8))]) for k in range(15)]
    sheet.paste(im, (N, 0))
    im, d = base((170, 160, 138), (130, 118, 98))  # shelves of goods
    for j in range(5):
        y = 120 + j * 76; d.rectangle([14, y, 498, y + 9], fill=(84, 66, 48)); x = 18
        while x < 480: w, h = int(R(12, 34)), int(R(22, 58)); d.rectangle([x, y - h, min(x + w, 494), y], fill=pal[int(R(0, 8))]); d.rectangle([x, y - h // 2, min(x + w, 494), y - h // 2 + 6], fill=(226, 218, 196)); x += w + int(R(2, 9))
    for x in (12, 172, 336, 494): d.rectangle([x, 50, x + 7, N], fill=(74, 58, 44))
    sheet.paste(im, (0, N))
    im, d = base((120, 60, 48), (70, 44, 36))  # cafe: menu board, counter, stools, pendant shades
    d.rectangle([60, 74, 452, 206], fill=(30, 36, 34)); d.rectangle([54, 68, 458, 212], outline=(150, 112, 70), width=7)
    for j in range(5):
        for x0 in (82, 270): d.line([x0, 96 + j * 22, x0 + int(R(70, 120)), 96 + j * 22], fill=(206, 206, 190), width=5); d.line([x0 + 138, 96 + j * 22, x0 + 160, 96 + j * 22], fill=(222, 186, 96), width=5)
    [d.rectangle([80 + i * 26, 262 - h, 96 + i * 26, 262], fill=pal[int(R(0, 8))]) for i in range(14) for h in [int(R(16, 40))]]
    d.rectangle([10, 330, 502, 350], fill=(196, 178, 146)); d.rectangle([20, 350, 492, 486], fill=(104, 66, 44))
    for x in range(56, 480, 92): d.ellipse([x, 388, x + 54, 408], fill=(166, 40, 34)); d.rectangle([x + 23, 408, x + 31, 494], fill=(176, 176, 172))
    sheet.paste(im, (N, N))
    sheet = sheet.filter(ImageFilter.GaussianBlur(1.6)); a = np.asarray(sheet, float) / 255
    g = np.linspace(1.0, .62, N)[:, None, None]; a[:N] *= g; a[N:] *= g; a *= (1 + speck(N * 2, 91, .10, 1)[..., None]); return a


def sidewalk():
    """3 m of broom-finished slab, joints each 1.5 m, gum, cracks, stains."""
    n = 1024; x, y = np.meshgrid(np.arange(n), np.arange(n)); big, mid, fine = n01(n, 2.3, 100), n01(n, 1.5, 101), n01(n, .7, 102)
    broom = wrap_blur(rng(103).random((n, 1)).repeat(n, 1), .7); half = n // 2; j = np.minimum(np.minimum(x % half, half - x % half), np.minimum(y % half, half - y % half)); joint = 1 - np.clip((j - 2.2) / 2.2, 0, 1); lip = np.exp(-((j - 9) / 6.0) ** 2)
    slab = np.array([[.985, 1.012], [1.018, .99]])[(y // half), (x // half)]
    v = .90 * slab * (.86 + .22 * mid) * (.95 + .10 * fine) * (.97 + .06 * broom) * (1 - .16 * np.clip(big * 2 - 1, 0, 1)); v = v * (1 - .62 * joint) + .03 * lip
    im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im); r = rng(104)
    for _ in range(34): px, py, q = r.random() * n, r.random() * n, r.uniform(3, 8); d.ellipse([px, py, px + q * 1.3, py + q], fill=int(r.uniform(90, 200)))
    for px, py, a in ((90, 620, .7),):
        for i in range(120): a += r.normal(0, .22); nx, ny = px + np.cos(a) * 5, py + np.sin(a) * 5; d.line([px, py, nx, ny], fill=120, width=2 if i % 3 else 3); px, py = nx, ny; a = a * .93 + (1.9 if py < 520 else .7) * .07
    spots = np.asarray(im.filter(ImageFilter.GaussianBlur(.8)), float) / 255; v = v * (1 - .62 * spots); warm = np.array([1.0, .985, .955]); c = v[..., None] * warm; st = np.clip(n01(n, 2.0, 105) * 2.2 - 1.5, 0, 1)[..., None]; return np.clip(c * (1 - st * [.10, .16, .24]), 0, 1)


def down(a, n):
    q = [np.asarray(Image.fromarray((np.clip(a[..., k], 0, 1) * 65535).astype(np.uint16)).resize(n, Image.BOX), float) / 65535 for k in range(a.shape[2])]; return np.dstack(q)


def main():
    os.makedirs(OUT, exist_ok=True); A = {k: np.zeros((C * 4, C * 4, m)) for k, m in (('c', 3), ('n', 3), ('o', 3), ('a', 1))}
    cells = [limestone(), brick(), painted_wood(), painted_iron(), canvas(0), canvas(1), shutter(), bark(), twigs(), leaves(), slats(), soil()]
    def put(s, y, x):
        for k in A: v = s[k]; v = v[..., None] if v.ndim == 2 else v; A[k][y:y + v.shape[0], x:x + v.shape[1]] = v
    for i, s in enumerate(cells): put(s, i // 4 * C, i % 4 * C)
    put(signs(), 3 * C, 0)
    room, walk = rooms(), sidewalk()
    for tag, size, q in (('', 1024, 86), ('-512', 512, 84)):
        wh = (size, size); al = down(A['a'], wh); col = down(A['c'] * A['a'], wh) / np.maximum(al, .02); col = np.where(al > .02, col, down(A['c'], wh))
        Image.fromarray(to8(np.dstack([col, al]))).save(f'{OUT}/atlas-color{tag}.webp', quality=q, alpha_quality=80, method=6, exact=True)
        Image.fromarray(to8(down(A['n'], wh))).save(f'{OUT}/atlas-normal{tag}.webp', quality=q, method=6); Image.fromarray(to8(down(A['o'], wh))).save(f'{OUT}/atlas-orm{tag}.webp', quality=q - 8, method=6)
        half = (size // 2, size // 2); Image.fromarray(to8(down(room, half))).save(f'{OUT}/rooms{tag}.webp', quality=q, method=6); Image.fromarray(to8(down(walk, (512, 512) if tag else (1024, 1024)))).save(f'{OUT}/sidewalk{tag}.webp', quality=q - 6, method=6)
    for f in sorted(os.listdir(OUT)):
        if f.endswith('.webp'): print(f, os.path.getsize(f'{OUT}/{f}'))


if __name__ == '__main__': main()
