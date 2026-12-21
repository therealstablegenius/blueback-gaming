"""Bake original I-70 material kit into the existing curved road's UVs.
The prototype has an 11 m half-carriageway and 24 m repeating UV length.
Keep all three line centres, widths and dash phases from roadTexture().
No road meshes, collision surfaces or traffic coordinates are replaced.
"""
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]
src = root / 'assets/photoreal/materials'
out = root / 'axiom0-casino/floor/i70-road-kit'
out.mkdir(parents=True, exist_ok=True)
asphalt = src / 'i70-asphalt-worn'
atlas = Image.open(src / 'i70-lane-markings/basecolor_alpha.webp').convert('RGBA')
# Exact existing design, in normalized UV units; 3 x 6 material tiles
# approximate a 3.66 m tile without changing the original UV geometry.
def tile(name, size):
    w,h=size
    im=Image.open(asphalt / name).convert('RGB').resize((round(w/3),round(h/6)),Image.Resampling.LANCZOS)
    result=Image.new('RGB',(im.width*3,im.height*6))
    for x in range(3):
        for y in range(6): result.paste(im,(x*im.width,y*im.height))
    return result.resize(size,Image.Resampling.LANCZOS)

def paint(size):
    w,h=size
    overlay=Image.new('RGBA',size)
    # Original 5 px / 256 coverage; atlas actual paint is ~38% of each strip.
    strip_width=round(w*5/256/.38)
    for d,k in [(7.5,2),(14.9,1),(11.2,0)]:
        x=round((d-6.5)/11*w-strip_width/2)
        strip=atlas.crop((k*256,0,(k+1)*256,1024))
        # Same two 96/512 dashes at 0 and 256; continuous lines tiled twice.
        length=round(h*(96/512 if k==0 else .5))
        part=strip.resize((strip_width,length),Image.Resampling.LANCZOS)
        for y in (0,h//2): overlay.alpha_composite(part,(x,y))
    return overlay
size=(1024,2048)
bc=tile('basecolor.webp',size)
painted=paint(size)
bc.paste(painted.convert('RGB'),mask=painted.getchannel('A'))
bc.save(out/'basecolor.webp',quality=85,method=6)
# Normal and packed roughness: reduce dimensions and flatten paint normals.
size=(512,1024)
mask=paint(size).getchannel('A')
for name,flat in [('normal.webp',(128,128,255)),('orm.webp',(255,160,0))]:
    im=tile(name,size)
    im.paste(Image.new('RGB',size,flat),mask=mask)
    # Preserve linear data channels: lossless WebP avoids chroma subsampling.
    im.save(out/name,lossless=True,method=6)
for p in sorted(out.glob('*.webp')): print(p.name,p.stat().st_size)
