import json,numpy as np,trimesh as tm,shapely as sh
from pathlib import Path
out=Path('pack')
def write(name,mesh,color):
 mesh.visual.face_colors=color
 mesh.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]))
 assert np.isfinite(mesh.vertices).all()
 mesh.export(out/(name+'.glb'))
for code in ['MCI','MKC']:
 info=json.load(open('/tmp/'+code+'.json'))
 dem=np.load('/tmp/'+code+'.npy')
 for level,step in enumerate([1,4,16]):
  z=dem[::step,::step];n=len(z)
  x,y=np.meshgrid(np.linspace(-3200,3200,n),np.linspace(3200,-3200,n))
  i=np.arange(n*n).reshape(n,n)[:-1,:-1].flatten()
  faces=np.vstack([np.c_[i,i+n,i+1],np.c_[i+n,i+n+1,i+1]])
  write(f'{code}-terrain-lod{level}',tm.Trimesh(np.c_[x.flat,y.flat,z.flat],faces,process=False),[84,124,94,255])
 for k,r in info['runways'].items():
  a,b=np.array(list(r['ends'].values()))
  delta=b-a
  offset=np.array([-delta[1],delta[0],0])/np.linalg.norm(delta[:2])*float(r['widthFt'])*.1524
  assert abs(np.linalg.norm(delta[:2])-float(r['lengthFt'])*.3048)<20
  write(code+'-runway-'+k.replace('/','-'),tm.Trimesh([a-offset,b-offset,b+offset,a+offset],[[0,1,2],[0,2,3]]),[61,69,78,255])
 for sector in info['sectors']:
  shape=sh.geometry.shape(sector.pop('shape'))
  assert shape.is_valid
  if sector['base']!='MSL':
   sector['hold']='Surface floor requires regional terrain'
   continue
  parts=[]
  for polygon in sh.get_parts(shape):
   poly=polygon.simplify(5,preserve_topology=True)
   m=tm.creation.extrude_polygon(poly,sector['top']-sector['bottom'],engine='earcut')
   assert m.is_watertight
   parts.append(m.apply_translation([0,0,sector['bottom']]))
  write('MCI-class-B-'+sector['name'].replace(' ','-'),tm.util.concatenate(parts),[71,173,225,255])
 (out/(code+'.json')).write_text(json.dumps(info,indent=2))
