import json,hashlib,struct,numpy as np,trimesh as tm
from pathlib import Path
root=Path('pack')
rows=[]
for p in sorted(root.glob('*.glb')):
 b=p.read_bytes()
 assert struct.unpack('<4sII',b[:12])==(b'glTF',2,len(b))
 j=json.loads(b[20:20+int.from_bytes(b[12:16],'little')])
 assert 'cameras' not in j and 'KHR_lights_punctual' not in str(j)
 m=tm.load(p,force='mesh',process=False)
 assert np.isfinite(m.vertices).all() and m.faces.max()<len(m.vertices) and m.faces.min()>=0
 if 'class-B' in p.name:assert m.is_watertight
 if 'terrain' in p.name:assert len(m.faces)==2*[640,160,40][int(p.stem[-1])]**2
 rows.append(dict(file=p.name,triangles=len(m.faces),bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),bounds=m.bounds.tolist()))
assert len(rows)==22
(root/'assets.json').write_text(json.dumps(dict(assets=rows,units='meters',live=False,gameplayVerified=False),indent=2))
print(len(rows),sum(r['triangles'] for r in rows))
