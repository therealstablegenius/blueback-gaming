"""Paired CPU orthographic geometry diagnostic, NOT a browser/PBR screenshot.
Read actual Three primitive vertices recorded from the production batch function.
Render average texture colors with fixed diffuse shading and an independent z-buffer.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

root=Path(sys.argv[1])
parts=json.loads((root/'geometry.json').read_text())
w,h=680,510
eye=np.array([2.7,2.06,2.1])
target=np.array([-.10,1.02,-.52])
def unit(x): return x/np.linalg.norm(x)
f=unit(target-eye)
right=unit(np.cross(f,[0,1,0]))
up=np.cross(right,f)
light=unit(np.array([1,.9,.65]))
scale=240
for name,objects in parts.items():
    if name.startswith('default'): continue
    rgb=np.full((h,w,3),[29,36,39],dtype=np.uint8)
    depth=np.full((h,w),np.inf)
    for obj in objects:
        for tri in np.asarray(obj['geometry']).reshape(-1,3,3):
            norm=np.cross(tri[1]-tri[0],tri[2]-tri[0])
            if np.linalg.norm(norm)<1e-10: continue
            norm=unit(norm)
            if np.dot(norm,f)>=0: continue # front-facing triangles only
            d=tri-target
            x=d@right*scale+w/2
            y=-d@up*scale+h/2
            z=(tri-eye)@f
            xa=max(int(np.floor(x.min())),0);xb=min(int(np.ceil(x.max())),w-1)
            ya=max(int(np.floor(y.min())),0);yb=min(int(np.ceil(y.max())),h-1)
            if xa>xb or ya>yb:continue
            xx,yy=np.meshgrid(np.arange(xa,xb+1)+.5,np.arange(ya,yb+1)+.5)
            den=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
            if abs(den)<1e-9:continue
            a=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/den
            b=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/den
            c=1-a-b
            zz=a*z[0]+b*z[1]+c*z[2]
            sub=depth[ya:yb+1,xa:xb+1]
            valid=(a>=-1e-8)&(b>=-1e-8)&(c>=-1e-8)&(zz<sub)
            sub[valid]=zz[valid]
            val=.48+.52*max(0,np.dot(norm,light))
            pix=np.clip(np.array(obj['rgb'])*val,0,255).astype(np.uint8)
            rgb[ya:yb+1,xa:xb+1][valid]=pix
    Image.fromarray(rgb).save(root/(name+'.png'))
