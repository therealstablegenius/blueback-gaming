"""Optimise staged photoreal assets for the web.

- models/**/raw*.glb -> <name>.glb with meshopt geometry compression + WebP textures (<= 2048 px)
  via @gltf-transform/cli (`npx @gltf-transform/cli`, or set GLTF_TRANSFORM to a local binary).
  Three.js: GLTFLoader.setMeshoptDecoder(MeshoptDecoder) from three/examples/jsm/libs/meshopt_decoder.module.js.
- materials/**/*.png -> .webp (sRGB colour q92, data maps q94) and the PNG intermediates are removed.
KTX2/Basis is preferred for VRAM but toktx is not in this toolchain; WebP is the documented fallback.
Run: python3 tools/photoreal/optimize.py
"""
import os, subprocess, shlex, json, struct
from pathlib import Path
from PIL import Image
from pr_common import OUT

GT = os.environ.get('GLTF_TRANSFORM', 'npx --yes @gltf-transform/cli@4')


def glb_stats(p):
    b = p.read_bytes(); jl = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + jl])
    tri = 0
    for m in js['meshes']:
        for pr in m['primitives']:
            tri += js['accessors'][pr['indices']]['count'] // 3
    return tri, len(js.get('images', [])), js.get('extensionsUsed', [])


def main():
    for raw in sorted(OUT.glob('models/**/raw*.glb')):
        suffix = raw.stem.replace('raw', '')  # '', '_lod0', '_lod1'
        dst = raw.with_name(raw.parent.name + suffix + '.glb')
        cmd = f'{GT} optimize {shlex.quote(str(raw))} {shlex.quote(str(dst))} --compress meshopt --texture-compress webp --texture-size 2048 --simplify false --palette false --instance false'
        subprocess.run(cmd, shell=True, check=True, stdout=subprocess.DEVNULL)
        raw.unlink()
        print(dst.relative_to(OUT), dst.stat().st_size, glb_stats(dst))
    for png in sorted(OUT.glob('materials/**/*.png')):
        im = Image.open(png)
        if png.stem.startswith('height16'):
            png.unlink(); continue  # 16-bit height is regenerable; not shipped
        q = 92 if 'basecolor' in png.stem else 94
        im.save(png.with_suffix('.webp'), 'WEBP', quality=q, method=6, exact=True)
        png.unlink()
        print(png.with_suffix('.webp').relative_to(OUT), png.with_suffix('.webp').stat().st_size)


if __name__ == '__main__':
    main()
