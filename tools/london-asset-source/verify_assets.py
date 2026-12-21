"""Mechanical validation of GLB v2 metadata, buffers and all indexed primitives."""
import struct,json,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
out={}
for p in sorted((ROOT/'models').glob('*.glb')):
    b=p.read_bytes();magic,version,n=struct.unpack_from('<4sII',b)
    assert magic==b'glTF' and version==2 and n==len(b),p
    length,kind=struct.unpack_from('<I4s',b,12);assert kind==b'JSON'
    j=json.loads(b[20:20+length]); bl,typ=struct.unpack_from('<I4s',b,20+length);assert typ==b'BIN\x00' and 28+length+bl==len(b)
    for v in j['bufferViews']:assert v.get('byteOffset',0)+v['byteLength']<=bl
    assert j['asset']['version']=='2.0' and j['meshes'] and j['nodes']
    tri=0;primitives=0
    for m in j['meshes']:
        for prim in m['primitives']:
            assert prim.get('mode',4)==4 and 'POSITION' in prim['attributes']
            a=j['accessors'][prim['indices']]
            assert a['count']%3==0
            pos=j['accessors'][prim['attributes']['POSITION']]
            assert max(a.get('max',[0]))<pos['count']
            tri+=a['count']//3;primitives+=1
    for img in j.get('images',[]):assert 'bufferView' in img and img.get('mimeType') in ('image/png','image/jpeg')
    out[p.stem]={'triangles':tri,'primitives':primitives,'bytes':len(b),'textures':len(j.get('images',[])),'sha256':hashlib.sha256(b).hexdigest()}
assert len(out)==16
for k,v in out.items():
    if k.endswith('_lod0'):assert out[k.replace('_lod0','_lod1')]['triangles']<v['triangles'],k
(ROOT/'validated-manifest.json').write_text(json.dumps(out,indent=2)+'\n')
print('PASS: 16 self-contained GLB v2 files, indexed primitives, embedded images, smaller LOD1 triangle counts.')
