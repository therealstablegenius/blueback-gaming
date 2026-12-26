"""Offline geometry diagnostic. Not the Three renderer, gameplay, PBR or a browser screenshot."""
import json, numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
p=Path('evidence')
texture=np.array(Image.open('baseline/axiom0-casino/floor/street-kit-atlas-color.webp').convert('RGB'))
W,H=720,450
for tier in ['near','far']:
 for variant in ['baseline','candidate']:
  s=json.loads((p/f'{variant}-{tier}.json').read_text())
  pos=np.array(s['p']).reshape(-1,3);norm=np.array(s['n']).reshape(-1,3);uv=np.array(s['t']).reshape(-1,2);col=np.array(s['c']).reshape(-1,3);idx=np.array(s['i']).reshape(-1,3)
  eye=np.array([2.5,.9,2.6]);target=np.array([0,.45,0]);forward=target-eye;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,forward)
  light=np.array([.5,1,.8]);light/=np.linalg.norm(light)
  xy=np.array([(pos-target)@right*300+W/2,-(pos-target)@up*300+H/2]).T
  depth=(pos-eye)@forward
  rgb=np.zeros((H,W,3),dtype=np.uint8);rgb[:]=[221,225,225];db=np.full((H,W),np.inf)
  for tri in idx:
   a,b,c=xy[tri];n=norm[tri].mean(axis=0)
   if n@(eye-pos[tri].mean(axis=0))<=0:continue
   xmin=max(0,int(np.floor(min(a[0],b[0],c[0]))));xmax=min(W-1,int(np.ceil(max(a[0],b[0],c[0]))));ymin=max(0,int(np.floor(min(a[1],b[1],c[1]))));ymax=min(H-1,int(np.ceil(max(a[1],b[1],c[1]))))
   x,y=np.meshgrid(np.arange(xmin,xmax+1)+.5,np.arange(ymin,ymax+1)+.5)
   det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
   if abs(det)<1e-8:continue
   u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det;w=1-u-v
   d=u*depth[tri[0]]+v*depth[tri[1]]+w*depth[tri[2]];z=db[ymin:ymax+1,xmin:xmax+1];mask=(u>=-1e-7)&(v>=-1e-7)&(w>=-1e-7)&(d<z)
   tex=u[...,None]*uv[tri[0]]+v[...,None]*uv[tri[1]]+w[...,None]*uv[tri[2]]
   tx=np.clip((tex[...,0]*texture.shape[1]).astype(int),0,texture.shape[1]-1);ty=np.clip(((1-tex[...,1])*texture.shape[0]).astype(int),0,texture.shape[0]-1)
   tint=u[...,None]*col[tri[0]]+v[...,None]*col[tri[1]]+w[...,None]*col[tri[2]]
   shade=.48+.52*max(0,n@light)
   pixel=np.clip(texture[ty,tx]*tint*shade,0,255).astype(np.uint8)
   z[mask]=d[mask];rgb[ymin:ymax+1,xmin:xmax+1][mask]=pixel[mask]
  img=Image.fromarray(rgb);d=ImageDraw.Draw(img);d.text((15,14),f'{variant.upper()} | {tier} geometry | identical orthographic view',fill=(20,20,20));d.text((15,H-30),'CPU atlas-color diagnostic (not browser rendering)',fill=(30,30,30))
  img.save(p/f'{variant}-{tier}-geometry.jpg',quality=87)
