"""Deterministic CPU pinhole geometry diagnostic. Not the game's renderer."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

def unit(v):
    return v / np.linalg.norm(v)
def render(objects, eye, target, fov, out):
    width, height = 1280, 800
    eye, target = np.array(eye), np.array(target)
    f = unit(target-eye); r=unit(np.cross(f,[0,1,0])); u=np.cross(r,f)
    zoom=height/(2*np.tan(np.deg2rad(fov/2)))
    light=unit(np.array([-.45,.85,-.24]))
    canvas=np.zeros((height,width,3),np.uint8)
    for y in range(height):
        canvas[y,:]=[46+int(10*y/height),54+int(9*y/height),64+int(8*y/height)]
    depth=np.full((height,width),np.inf)
    for obj in objects:
        points=np.array(obj['p']); q=points-eye; z=q@f
        screen=np.column_stack((width/2+zoom*(q@r)/z,height/2-zoom*(q@u)/z))
        base=np.array(tuple(bytes.fromhex(obj['rgb'])),dtype=float)
        for tri in np.array(obj['idx']).reshape(-1,3):
            p=points[tri]; t=screen[tri]; zz=z[tri]
            if min(zz)<=0.01: continue
            n=np.cross(p[1]-p[0],p[2]-p[0]); norm=np.linalg.norm(n)
            if norm<1e-12:continue
            n=n/norm
            # Shade only; no claim of game lighting or material fidelity.
            shade=1 if obj.get('emissive',False) else .78 + .58 * max(0,np.dot(n,light))
            c=np.clip(base*shade,0,255).astype(np.uint8)
            x0=max(0,int(np.floor(t[:,0].min()))); x1=min(width-1,int(np.ceil(t[:,0].max())))
            y0=max(0,int(np.floor(t[:,1].min()))); y1=min(height-1,int(np.ceil(t[:,1].max())))
            if x0>x1 or y0>y1: continue
            yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; xx=xx+.5;yy=yy+.5
            (ax,ay),(bx,by),(cx,cy)=t
            den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
            if abs(den)<1e-12:continue
            w0=((by-cy)*(xx-cx)+(cx-bx)*(yy-cy))/den
            w1=((cy-ay)*(xx-cx)+(ax-cx)*(yy-cy))/den; w2=1-w0-w1
            mask=(w0>=0)&(w1>=0)&(w2>=0)
            dist=1/(w0/zz[0]+w1/zz[1]+w2/zz[2])
            region=depth[y0:y1+1,x0:x1+1]; color=canvas[y0:y1+1,x0:x1+1]
            visible=mask&(dist<region)
            region[visible]=dist[visible];color[visible]=c
    Image.fromarray(canvas).save(out,quality=92,subsampling=0)

source=json.loads(Path(sys.argv[1]).read_text())
out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True)
for label,objects in source.items():
    for view,eye,target,fov in [
        ("overview",(9,6.5,-12),(0,0,0),45),
        ("landing-eye",(4,2.6,-8.7),(.5,.85,-4.5),62),
    ]:
        render(objects,eye,target,fov,out/f'{label}-{view}-geometry.jpg')
