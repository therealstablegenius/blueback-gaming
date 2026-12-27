"""Generate tier manifest compatible with AXIOM AssetLibrary; not an activation."""
import json,struct,hashlib,pathlib,sys
d=pathlib.Path(sys.argv[1])
def info(path):
    b=path.read_bytes()
    assert b[:4]==b'glTF' and struct.unpack_from('<I',b,4)[0]==2
    g=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
    primitives=[p for m in g['meshes'] for p in m['primitives']]
    return dict(file=path.name,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),triangles=sum(g['accessors'][p['indices']]['count']//3 if 'indices'in p else g['accessors'][p['attributes']['POSITION']]['count']//3 for p in primitives),textureGpuBytes=0,textures=[],materials=len(g.get('materials',[])),drawPrimitives=len(primitives),extensions=g.get('extensionsUsed',[]))
manifest={'version':1,'assets':{'lro-science':{'source':'original.glb','variants':{t:info(d/(t+'.glb')) for t in ('high','medium','low')}}}}
(d/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps(manifest,indent=2))
