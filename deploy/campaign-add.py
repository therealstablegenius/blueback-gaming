#!/usr/bin/env python3
"""Add a picture or a video to the campaign pack that every Blueback game shows on its signs, trucks, buses and screens.

  python3 deploy/campaign-add.py poster.jpg --as poster            a finished 4:3 sign, shown whole
  python3 deploy/campaign-add.py howard.jpg --as photo             a photo: set beside the name, and made into a bus and truck banner
  python3 deploy/campaign-add.py clip.mov  --as video [--crop x:y:w:h] [--seconds 20]    a silent loop for the screens
  python3 deploy/campaign-add.py --drop poster-01                  take one out

Everything gets the "paid for by" line in a strip big enough to read. Needs Pillow and ffmpeg. The games pick up the new
pack.json by themselves the next time a page opens; nothing else has to change."""
import argparse, json, re, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

PACK = Path(__file__).resolve().parent.parent / 'axiom0-casino/floor/campaign'
NAVY, RED, WHITE = (25, 46, 88), (214, 0, 0), (255, 255, 255)
FONTS = ['/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/Library/Fonts/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf']
FONT = next((f for f in FONTS if Path(f).exists()), None)

def fit(d, text, x, y, w, h, fill):
    """Text as big as fits the box, centered in it."""
    s = h
    while s > 8 and d.textbbox((0, 0), text, font=ImageFont.truetype(FONT, s))[2] > w: s -= 1
    d.text((x + w / 2, y + h / 2), text, font=ImageFont.truetype(FONT, int(s)), fill=fill, anchor='mm')

def strip(im, line, h):
    """The disclosure strip along the bottom of a finished sign."""
    d = ImageDraw.Draw(im); W, H = im.size; d.rectangle([0, H - h, W, H], fill=WHITE); fit(d, line, 14, H - h, W - 28, int(h * 0.74), NAVY); return im

def poster(src, line):
    W, H, S = 1024, 768, 50; im = Image.new('RGB', (W, H), NAVY); src = src.convert('RGBA'); flat = Image.new('RGBA', src.size, WHITE + (255,)); flat.alpha_composite(src)
    p = ImageOps.contain(flat.convert('RGB'), (W, H - S), Image.LANCZOS); im.paste(p, ((W - p.width) // 2, (H - S - p.height) // 2)); return strip(im, line, S)

def photo(src, line, y):
    W, H, S = 1024, 768, 50; im = Image.new('RGB', (W, H), NAVY); d = ImageDraw.Draw(im)
    im.paste(ImageOps.fit(src.convert('RGB'), (470, H - S), Image.LANCZOS, centering=(0.5, y)), (0, 0)); d.rectangle([470, 0, 480, H - S], fill=WHITE)
    fit(d, 'VOTE', 500, 60, 504, 120, WHITE); fit(d, 'HOWARD', 500, 190, 504, 150, WHITE); fit(d, 'RICE', 500, 330, 504, 200, WHITE); d.rectangle([500, 540, 1004, 676], fill=RED)
    fit(d, '3RD DISTRICT', 516, 548, 472, 66, WHITE); fit(d, 'IN-DISTRICT', 516, 610, 472, 58, WHITE); return strip(im, line, S)

def banner(src, line, y):
    W, H, S = 1600, 400, 40; im = Image.new('RGB', (W, H), NAVY); d = ImageDraw.Draw(im)
    im.paste(ImageOps.fit(src.convert('RGB'), (380, H - S), Image.LANCZOS, centering=(0.5, y)), (0, 0)); d.rectangle([380, 0, 388, H - S], fill=WHITE)
    fit(d, 'VOTE HOWARD RICE', 410, 18, 1170, 190, WHITE); d.rectangle([388, 222, W, H - S], fill=RED); fit(d, '3RD DISTRICT  \u2022  IN-DISTRICT', 410, 236, 1170, 110, WHITE); return strip(im, line, S)

def video(src, out, line, crop, seconds):
    with tempfile.TemporaryDirectory() as t:
        s = Path(t) / 's.png'; strip(Image.new('RGB', (640, 40), WHITE), line, 40).save(s)
        chain = (f'crop={":".join((crop.split(":") + [])[2:] + crop.split(":")[:2])},' if crop else '') + 'fps=24,scale=640:440:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(440-ih)/2:color=0x192E58,setsar=1'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', str(s), '-filter_complex', f'[0:v]{chain}[v];[v][1:v]overlay=0:440[o]', '-map', '[o]', '-an', *(['-t', str(seconds)] if seconds else []),
                        '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', str(out)], check=True)

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('file', nargs='?'); a.add_argument('--as', dest='kind', choices=['poster', 'photo', 'video']); a.add_argument('--name'); a.add_argument('--crop'); a.add_argument('--seconds', type=float); a.add_argument('--face', type=float, default=0.2); a.add_argument('--drop'); o = a.parse_args()
    f = PACK / 'pack.json'; pack = json.loads(f.read_text()); line = pack['paidFor'].upper()
    if o.drop:
        for k in ('signs', 'banners', 'videos'):
            for n in [n for n in pack[k] if Path(n).stem == o.drop]: pack[k].remove(n); (PACK / n).unlink(missing_ok=True)
    else:
        if not o.file or not o.kind: a.error('give a file and --as poster, photo or video')
        def put(k, ext, base): # the next free number, so nothing is overwritten
            n = 1
            while (PACK / f'{base}-{n:02}.{ext}').exists(): n += 1
            name = f'{base}-{n:02}.{ext}'; pack[k].append(name); return PACK / name
        base = re.sub(r'[^a-z0-9-]+', '-', (o.name or o.kind).lower())
        if o.kind == 'video': video(o.file, put('videos', 'mp4', base), line, o.crop, o.seconds)
        else:
            src = ImageOps.exif_transpose(Image.open(o.file))
            if o.kind == 'poster': poster(src, line).save(put('signs', 'webp', base), quality=86, method=6)
            else: photo(src, line, o.face).save(put('signs', 'webp', base), quality=86, method=6); banner(src, line, o.face).save(put('banners', 'webp', 'banner'), quality=86, method=6)
    f.write_text(json.dumps(pack, indent=2, ensure_ascii=False) + '\n'); print(json.dumps(pack, indent=1))
