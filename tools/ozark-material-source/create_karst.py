"""Original periodic mineral/erosion texture, generated without external imagery.
Run from repository root: python tools/ozark-material-source/create_karst.py.
"""
from pathlib import Path
import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(12122026)
y, x = np.mgrid[:N, :N] / N

def noise(nx, ny):
    grid = rng.random((ny, nx))
    xx, yy = x * nx, y * ny
    ix, iy = xx.astype(int), yy.astype(int)
    tx, ty = xx - ix, yy - iy
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a = grid[iy % ny, ix % nx] * (1 - tx) + grid[iy % ny, (ix+1) % nx] * tx
    b = grid[(iy+1) % ny, ix % nx] * (1 - tx) + grid[(iy+1) % ny, (ix+1) % nx] * tx
    return a * (1 - ty) + b * ty

broad = noise(4, 5)
medium = noise(13, 17)
fine = noise(56, 62)
grain = noise(173, 181)
warp = noise(5, 4)
# Weathered sedimentary beds; irregular seams, not manufactured masonry joints.
beds = np.sin(2*np.pi*(4*y + .12*warp + .045*medium))
fissures = np.exp(-((beds + .15) / .14)**2) * (.35 + .65*medium)
pits = np.clip((.30-fine)*2.9,0,1)**1.5 * (.45+.55*grain)
height = .26*broad + .14*medium + .045*fine + .012*grain + .055*beds - .105*fissures - .10*pits
shade = 0.82 + .24*broad + .16*medium + .09*fine + .06*grain - .17*fissures - .20*pits
mineral = .5 + .5*np.sin(2*np.pi*(y * 7 + .18 * broad))
base = shade[...,None] * np.array([139,133,116]) + mineral[...,None]*np.array([9,7,4])
# Tangent-space, OpenGL positive-Y normal; periodic central difference.
dx=(np.roll(height,-1,1)-np.roll(height,1,1))*7.0
dy=(np.roll(height,-1,0)-np.roll(height,1,0))*7.0
normal=np.stack([-dx,dy,np.ones_like(dx)],axis=-1)
normal /= np.linalg.norm(normal,axis=-1,keepdims=True)
orm=np.stack([np.clip(1-.36*fissures-.28*pits,.45,1),
              np.clip(.68+.17*medium+.13*pits-.08*mineral,.54,.94),
              np.zeros_like(height)],axis=-1)
out=Path('axiom0-casino/floor/kc3d')
def write(suffix,a,quality):
    Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGB').save(out/f'ozark_karst_{suffix}.webp',lossless=quality==100,quality=quality,method=6)
write('basecolor',base,90)
write('normal',(normal*.5+.5)*255,100)
write('orm',orm*255,100)
