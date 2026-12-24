"""Derive the small, game-ready I-70 files from the staged kit (assets/photoreal/).

Writes assets/photoreal/derived/i70/:
- grass-base.webp, grass-normal.webp   1K versions of materials/midwest-roadside-grass
- guardrail-lod1.glb                   LOD1 geometry only (the game reuses the LOD0 textures)
- night-env.webp                       256x128 log2-encoded copy of the night HDRI, for lighting only

night-env encoding, per channel: linear = 2 ** (byte / 255 * 16 - 10). Values above 2 ** 4 are clamped so the
distant town lights do not leave hot specks in reflections. Never shown as a sky: its horizon has savanna trees.
Run: python3 tools/photoreal/derive_i70_game.py   (NumPy + Pillow)
"""
import json, struct
from pathlib import Path
import numpy as np
from PIL import Image

KIT = Path(__file__).resolve().parents[2] / 'assets' / 'photoreal'
OUT = KIT / 'derived' / 'i70'
OUT.mkdir(parents=True, exist_ok=True)

grass = KIT / 'materials' / 'midwest-roadside-grass'
for name, out, q in [('basecolor', 'grass-base', 80), ('normal', 'grass-normal', 78)]:
    Image.open(grass / f'{name}.webp').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(OUT / f'{out}.webp', quality=q, method=6)


def strip_glb(src, dst):
    """Drop images, textures and samplers; keep materials by name and the meshopt geometry."""
    b = src.read_bytes()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n]); body = b[28 + n:]
    images = {i['bufferView'] for i in j.pop('images')}
    j.pop('textures'); j.pop('samplers', None)
    j['materials'] = [{'name': m['name']} for m in j['materials']]
    for k in ('extensionsUsed', 'extensionsRequired'):
        j[k] = [e for e in j[k] if e != 'EXT_texture_webp']
    blob = bytearray(); views = []; remap = {}
    for i, v in enumerate(j['bufferViews']):
        if i in images:
            continue
        remap[i] = len(views)
        ext = v.get('extensions', {}).get('EXT_meshopt_compression')
        part = ext or v
        while len(blob) % 8: blob.append(0)
        start = part.get('byteOffset', 0); data = body[start:start + part['byteLength']]
        part['byteOffset'] = len(blob); blob += data; views.append(v)
    for a in j['accessors']:
        a['bufferView'] = remap[a['bufferView']]
    while len(blob) % 4: blob.append(0)
    j['bufferViews'] = views; j['buffers'][0]['byteLength'] = len(blob)
    head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    dst.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(blob)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))


strip_glb(KIT / 'models' / 'i70-guardrail-mgs' / 'i70-guardrail-mgs_lod1.glb', OUT / 'guardrail-lod1.glb')


def read_hdr(path):
    b = path.read_bytes(); p = b.index(b'\n\n') + 2; e = b.index(b'\n', p)
    _, h, _, w = b[p:e].split(); h, w = int(h), int(w); p = e + 1
    img = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        assert b[p] == 2 and b[p + 1] == 2, 'new-style RLE expected'
        p += 4
        for c in range(4):
            x = 0
            while x < w:
                k = b[p]; p += 1
                if k > 128: img[y, x:x + k - 128, c] = b[p]; p += 1; x += k - 128
                else: img[y, x:x + k, c] = np.frombuffer(b, np.uint8, k, p); p += k; x += k
    return img[..., :3].astype(np.float64) * np.ldexp(1.0, img[..., 3].astype(int) - 136)[..., None]


hdr = read_hdr(KIT / 'hdri' / 'moonless-golf-night' / 'moonless_golf_1k.hdr')
small = np.minimum(hdr, 16).reshape(128, 4, 256, 4, 3).mean((1, 3))
code = np.clip(np.round((np.log2(np.maximum(small, 2.0 ** -10)) + 10) / 16 * 255), 0, 255).astype(np.uint8)
Image.fromarray(code).save(OUT / 'night-env.webp', lossless=True, method=6)
print('night env mean', small.mean((0, 1)), 'upper', small[:50].mean((0, 1)), 'max', small.max())
for f in sorted(OUT.iterdir()): print(f.name, f.stat().st_size)
