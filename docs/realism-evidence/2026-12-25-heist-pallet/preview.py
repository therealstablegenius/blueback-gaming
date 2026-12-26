"""Orthographic CPU previews of the actual exported Three r170 geometry arrays.
No WebGL, PBR, in-game camera, physical-device or frame-time claim.
Usage: python preview.py meshes.json output-dir
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

data=json.loads(Path(sys.argv[1]).read_text())
dest=Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True)
W,H=840,550
def unit(v): return v/np.linalg.norm(v)
def render(meshes, eye, target, scale, path):
    eye=np.array(eye,float);target=np.array(target,float)
    forward=unit(target-eye); right=unit(np.cross(forward,[0.,1.,0.])); up=np.cross(right,forward)
    zz=np.full((H,W),np.inf); img=np.full((H,W,3),[28,34,43],dtype=np.uint8)
    light=unit(np.array([-2.,4.,3.]))
    def proj(v):
        o=v-target
        return np.column_stack([o@right*scale+W/2,-o@up*scale+H/2,(v-eye)@forward])
    def face(t,col):
        nor=np.cross(t[1]-t[0],t[2]-t[0]); length=np.linalg.norm(nor)
        if length<1e-10 or np.dot(nor,forward)>=0:return
        nor/=length
        # Diagnostic directional diffuse shade, not game PBR/exposure.
        shade=.38+.62*max(0.,np.dot(nor,light))
        c=np.clip(np.asarray(col)*shade,0,255).astype(np.uint8)
        q=proj(t); (x0,y0,z0),(x1,y1,z1),(x2,y2,z2)=q
        xa=max(0,int(np.floor(q[:,0].min())));xb=min(W-1,int(np.ceil(q[:,0].max())))
        ya=max(0,int(np.floor(q[:,1].min())));yb=min(H-1,int(np.ceil(q[:,1].max())))
        if xa>xb or ya>yb:return
        xx,yy=np.meshgrid(np.arange(xa,xb+1)+.5,np.arange(ya,yb+1)+.5)
        den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(den)<1e-12:return
        u=((y1-y2)*(xx-x2)+(x2-x1)*(yy-y2))/den
        v=((y2-y0)*(xx-x2)+(x0-x2)*(yy-y2))/den
        w=1-u-v; z=u*z0+v*z1+w*z2
        region=zz[ya:yb+1,xa:xb+1]; keep=(u>=-1e-9)&(v>=-1e-9)&(w>=-1e-9)&(z<region)
        region[keep]=z[keep]; img[ya:yb+1,xa:xb+1][keep]=c
    # Existing local floor y=0 in game. Neutral diagnostic plane, no claimed replica.
    q=np.array([[-7,0,-7],[-7,0,7],[7,0,7],[7,0,-7]],float)
    face(q[[0,1,2]],[102,107,113]); face(q[[0,2,3]],[102,107,113])
    for mesh in meshes:
        v=np.array(mesh['position']).reshape(-1,3)+mesh['translation']
        col=tuple((mesh['color']>>shift)&255 for shift in [16,8,0])
        for ids in np.array(mesh['indices']).reshape(-1,3):
            face(v[ids],col)
    Image.fromarray(img).save(path,quality=94)
for mode,eye,target,scale in [
 ('near',[2.6,.82,2.7],[0,.20,0],380),
 ('standing',[3.0,1.65,3.2],[0,.22,0],265),
]:
    for version in ['before','after']:
        render(data[version],eye,target,scale,dest/f'{version}-{mode}-geometry.jpg')
