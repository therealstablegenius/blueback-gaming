"""Render the offline Three projection JSON using a simple CPU painter.
Usage: node the-don-tests/rock_geometry_preview.mjs > projection.json
       python the-don-tests/rock_geometry_preview.py projection.json output.png
Not WebGL, gameplay, lighting validation or a performance benchmark.
"""
import json,sys
from PIL import Image,ImageDraw,ImageFont
d=json.load(open(sys.argv[1]))
W,H=1100,408
im=Image.new('RGB',(W,H),'#202b31');draw=ImageDraw.Draw(im)
try:
 f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
 fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
except OSError:
 f=fb=ImageFont.load_default()
for j,frame in enumerate(d['frames']):
 x=12+j*362;y=44;s=340
 panel=Image.new('RGB',(s,s),'#a3a8a1');pd=ImageDraw.Draw(panel)
 def pp(p):return ((p[0]+1)*s/2,(1-p[1])*s/2)
 pd.polygon([pp(p) for p in d['ground']],fill='#c3a078')
 for p in frame['polygons']:
  col=tuple(max(0,min(255,round(c*255))) for c in p['color'])
  pd.polygon([pp(q) for q in p['points']],fill=col)
 im.paste(panel,(x,y));draw.text((x,15),f"{frame['label']} — {frame['triangles']} triangles",font=fb,fill='white')
draw.text((12,389),'CPU geometry projection · same camera · original shape and material colors · NOT an in-game WebGL screenshot',font=f,fill='white')
im.save(sys.argv[2],optimize=True)
