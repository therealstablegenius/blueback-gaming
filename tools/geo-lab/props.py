import numpy as np,trimesh as tm,json
from pathlib import Path
out=Path('pack')
def box(x,y,z,a,b,c,col):
 m=tm.creation.box([a,b,c]);m.apply_translation([x,y,z+c/2]);m.visual.face_colors=col;return m
def cyl(x,y,z,r,h,col,n=12):
 m=tm.creation.cylinder(r,h,sections=n);m.apply_translation([x,y,z+h/2]);m.visual.face_colors=col;return m
def save(name,parts):
 m=tm.util.concatenate(parts)
 m.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]))
 m.export(out/(name+'.glb'))
white=[220,229,232,255];blue=[32,64,98,255];orange=[245,151,40,255];dark=[30,39,43,255]
save('prop-control-tower',[cyl(0,0,0,3,25,white,8),cyl(0,0,25,5,1,dark,8),cyl(0,0,26,4.8,3,blue,8),cyl(0,0,29,5,1,white,8),cyl(0,0,30,.17,3,orange)])
save('prop-hangar',[box(0,0,0,36,28,11,white),box(0,-14,0,31,.2,9,blue),box(0,0,11,37,29,.6,dark)]+[box(x,-14.2,0,.15,.15,9,white) for x in range(-15,16,5)])
save('prop-beacon',[cyl(0,0,0,.25,4,white),cyl(0,0,4,.5,.5,orange),cyl(0,0,4.5,.6,.1,dark)])
save('prop-baggage-cart',[box(0,0,.35,1.6,3,.2,orange),box(0,0,1.8,1.65,3.1,.15,white)]+[box(x,y,.55,.08,.08,1.25,blue) for x in [-.74,.74] for y in [-1.4,1.4]]+[box(x,y,0,.25,.5,.48,dark) for x in [-.73,.73] for y in [-1,1]])
save('prop-windsock',[cyl(0,0,0,.06,4,white)]+[box(.18+i*.36,0,3.7-i*.04,.36,.5-i*.055,.5-i*.055,orange if i%2==0 else white) for i in range(6)])
save('glyph-ring',[cyl(np.cos(i*np.pi/12),np.sin(i*np.pi/12),0,.14,.1,orange,6) for i in range(24)])
save('glyph-column',[cyl(0,0,0,.5,1,orange,6)])
cells=json.load(open(out/'reports.json'))['cells']
assert len(set((x,y) for x,y,n in cells))==len(cells)
save('KC-report-grid-2025',[box((x+94.5)*86600,(y-39.1)*111132,0,1480,1980,n*2,[37,163,173,255]) for x,y,n in cells])
