"""I-70 freeway reference location sign (mile marker), MUTCD D10-2 (2 digits), on a U-channel post.

Reference (FHWA MUTCD 11th ed. Table 2H-1 and Section 2H.11):
- Freeway D10-2: 12 in x 36 in; 10 in white numerals stacked vertically on green, white border,
  word MILE in 4 in white letters. (1 digit D10-1 12 x 24; 3 digits D10-3 12 x 48.)
- Mounted on a 3 lb/ft galvanized flanged U-channel post, bottom of sign ~4 ft (1.22 m) above the edge of
  shoulder, per typical state standard (MoDOT EPG 903). Two 5/16 in bolts.
Origin: grade at post; face toward +Z.  Usage: python3 gen_i70_mile_marker.py [--mile 12] (default 12;
2-digit layout; 1 and 3 digit sizes follow the table above automatically).
"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from pr_common import *
from gen_i70_sign import cap_font, GREEN, WHITE
import gen_i70_sign as S
from gen_i70_guardrail import galvanized

IN = 0.0254


def face(mile, ppi=24):
    digits = str(mile)
    h_in = {1: 24, 2: 36, 3: 48}[len(digits)]
    W, H = 12 * ppi, h_in * ppi
    S.IN = ppi  # cap_font measures in this module's pixels-per-inch
    img = Image.new('RGB', (W, H), GREEN); d = ImageDraw.Draw(img)
    d.rounded_rectangle([0.375 * ppi, 0.375 * ppi, W - 0.375 * ppi, H - 0.375 * ppi], radius=1.125 * ppi, outline=WHITE, width=int(0.625 * ppi))
    # 4 in MILE in a condensed (Series C-like) width: render, then squeeze horizontally to 9 in
    word = cap_font(4)
    tw = int(d.textlength('MILE', font=word)) + 4
    t = Image.new('L', (tw, int(5 * ppi)), 0); ImageDraw.Draw(t).text((2, 4.5 * ppi), 'MILE', font=word, fill=255, anchor='ls')
    t = t.resize((int(min(tw, 9 * ppi)), t.height), Image.LANCZOS)
    img.paste(Image.new('RGB', t.size, WHITE), (int(W / 2 - t.width / 2), int(1.5 * ppi + 4 * ppi - 4.5 * ppi)), t)
    num = cap_font(10)
    y = 1.5 * ppi + 4 * ppi + 2.5 * ppi
    for ch in digits:
        y += 10 * ppi
        d.text((W / 2, y), ch, font=num, fill=WHITE, anchor='ms')
        y += 1.0 * ppi
    a = np.asarray(img, np.float32) / 255
    n1 = np.asarray(Image.fromarray(to8(periodic_noise(512, 2.2, mile))).resize((W, H)), np.float32) / 255
    yy = np.linspace(0, 1, H)[:, None]
    lin = np.power(a, 2.2) * (0.92 + 0.08 * n1[..., None]) * (1 - 0.18 * np.clip((yy - 0.55) * 2.2, 0, 1))[..., None]
    mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=1.5 * ppi, fill=255)
    base = np.concatenate([to8(srgb_encode(lin)), np.asarray(mask)[..., None]], -1)
    rough = 0.5 + 0.2 * n1
    return base, orm(np.ones_like(rough), rough, np.zeros_like(rough)), height_to_normal(0.5 + 0.05 * n1, 2.0), W / ppi * IN, H / ppi * IN


def build(w, h, lod):
    f, post = Mesh(), Mesh()
    y0 = 1.22
    f.quad([-w / 2, y0, 0.01], [w / 2, y0, 0.01], [w / 2, y0 + h, 0.01], [-w / 2, y0 + h, 0.01], (0, 1), (1, 1), (1, 0), (0, 0))
    f.quad([w / 2, y0, 0.006], [-w / 2, y0, 0.006], [-w / 2, y0 + h, 0.006], [w / 2, y0 + h, 0.006], (0, 0), (0, 0), (0, 0), (0, 0))  # back (galv)
    top = y0 + h - 0.05
    if lod == 0:  # U-channel: web 2.5 in + two 1 in flanges + 0.6 in lips
        post.box((0, (top - 0.05) / 2, -0.012), (0.064, top + 0.05, 0.005))
        for sx in (-1, 1):
            post.box((sx * 0.03, (top - 0.05) / 2, -0.028), (0.005, top + 0.05, 0.03))
            post.box((sx * 0.045, (top - 0.05) / 2, -0.042), (0.018, top + 0.05, 0.004))
        for by in (y0 + 0.08, y0 + h - 0.08):
            post.cylinder((0, by, 0.01), (0, 0, 1), 0.009, 0.004, seg=10)
    else:
        post.box((0, (top - 0.05) / 2, -0.025), (0.08, top + 0.05, 0.035))
    return f, post


def main():
    mile = int(sys.argv[sys.argv.index('--mile') + 1]) if '--mile' in sys.argv else 12
    fb, fo, fn, w, h = face(mile)
    gb, go, gn = galvanized(512, seed=904)
    out = OUT / 'models' / 'i70-mile-marker-d10'
    for lod in (0, 1):
        f, post = build(w, h, lod)
        # back face uses the same face material at UV 0,0 (green border corner) -> split: put back in post mesh
        back = Mesh(); back.p, back.n, back.uv, back.i = f.p[4:], f.n[4:], [(0.2, 0.2)] * 4, [k - 4 for k in f.i[6:]]
        front = Mesh(); front.p, front.n, front.uv, front.i = f.p[:4], f.n[:4], f.uv[:4], f.i[:6]
        tex = [png_bytes(fb), png_bytes(fo), png_bytes(fn), png_bytes(gb), png_bytes(go), png_bytes(gn)]
        mats = [pbr('D10 retroreflective sheeting', 0, 1, 2, metal=0, rough=1, alpha='MASK'), pbr('Galvanized U-channel and sign back', 3, 4, 5, metal=1, rough=1)]
        t = write_glb(out / f'raw_lod{lod}.glb', [(front, 0, 'face'), (merge(post, back), 1, 'post')], mats, tex, f'I70_MileMarker_{mile}_LOD{lod}',
                      {'mile': mile, 'sign_in': [12, round(h / IN)], 'bottom_m': 1.22, 'face': '+Z', 'lod': lod})
        print('mile marker lod', lod, 'tri', t)
    Image.fromarray(fb).save('/tmp/mile_face.png')


if __name__ == '__main__':
    main()
