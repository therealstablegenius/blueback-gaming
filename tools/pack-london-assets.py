"""Prepare original London asset kit for streaming. Offline source pack remains full resolution."""
import gzip, hashlib, io, json, struct, sys
from pathlib import Path
from PIL import Image
src=Path(sys.argv[1])
out=Path(sys.argv[2])
(out/'models').mkdir(parents=True,exist_ok=True)
(out/'textures').mkdir(parents=True,exist_ok=True)
def save_texture(name,im,kind):
    # Explicit 512/256 tiers; opaque JPEG 4:4:4 for color and compact linear data.
    # Lossy normal/roughness derivatives are a deliberate bandwidth compromise; source remains lossless.
    for size in (512,256):
        im2=im.convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
        p=out/'textures'/f'{name}-{size}.jpg'
        if not p.exists():im2.save(p,quality=92 if kind=='normal' else 87,subsampling=0)
for folder in sorted((src/'materials').iterdir()):
    for p in sorted(folder.iterdir()):
        if p.stem=='height':continue
        save_texture(folder.name+'-'+p.stem, Image.open(p), p.stem)
mapping={'Soot-aged London stock brick':'soot_brick','Portland limestone':'portland_limestone','Granite setts':'granite_setts','Rain-dark asphalt':'rain_dark_asphalt','Baked Georgian facade':'georgian_bay','Baked stone facade':'limestone_bay'}
manifest={}
for f in sorted((src/'models').glob('*.glb')):
    b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);old=b[20+n+8:]
    # Use texture references per material rather than repeating images inside each model.
    image_set={i['bufferView'] for i in d.get('images',[])}
    for mat in d['materials']:
        key=mapping.get(mat.get('name'))
        pbr=mat.get('pbrMetallicRoughness',{})
        for container,field,kind in [(mat,'normalTexture','normal'),(mat,'emissiveTexture','emissive'),(pbr,'baseColorTexture','basecolor'),(pbr,'metallicRoughnessTexture','roughness')]:
            if field not in container:continue
            assert key,mat
            image=d['images'][d['textures'][container[field]['index']]['source']]
            image.clear();image.update(uri='../textures/'+key+'-'+kind+'-512.jpg',mimeType='image/jpeg')
    vv=d['bufferViews'];bb=bytearray();new=[];remap={}
    for i,v in enumerate(vv):
        if i in image_set:continue
        while len(bb)%4:bb.append(0)
        remap[i]=len(new);new.append({**v,'byteOffset':len(bb)})
        bb+=old[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    for a in d['accessors']:
        if 'bufferView' in a:a['bufferView']=remap[a['bufferView']]
    d['bufferViews']=new
    while len(bb)%4:bb.append(0)
    d['buffers']=[{'byteLength':len(bb)}]
    j=json.dumps(d,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
    body=struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bb),b'BIN\x00')+bb
    glb=struct.pack('<4sII',b'glTF',2,12+len(body))+body
    packed=gzip.compress(glb,9,mtime=0)
    path=out/'models'/(f.stem+'.glb.gz');path.write_bytes(packed)
    manifest[f.stem]={'original_sha256':hashlib.sha256(b).hexdigest(),'runtime_sha256':hashlib.sha256(packed).hexdigest(),'bytes':len(packed),'decoded_bytes':len(glb)}
(out/'manifest.json').write_text(json.dumps({'provenance':'Original Blueback London Environment Kit v1, 2026-12-21; procedural, no third party assets','models':manifest,'textures':'Shared 512/256 opaque JPEG derivatives (color sRGB, normal/roughness linear)'},indent=2)+'\n')
