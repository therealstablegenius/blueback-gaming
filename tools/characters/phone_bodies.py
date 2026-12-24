"""Phone copies of the skinned men: the middle and far detail levels of human_<id>.glb.gz, repacked as detail 0 and 1.
No new shapes and no dependencies: python3 tools/characters/phone_bodies.py axiom0-casino/floor/kc3d marcus strong"""
import gzip, json, os, re, struct, sys

def pack(folder, cid):
    raw = gzip.open(f'{folder}/human_{cid}.glb.gz').read(); n = struct.unpack('<I', raw[12:16])[0]
    j = json.loads(raw[20:20 + n]); data = raw[28 + n:]; views, accs, meshes, blob = [], [], [], bytearray()
    def accessor(i):
        a = dict(j['accessors'][i]); v = dict(j['bufferViews'][a['bufferView']]); o = v.get('byteOffset', 0)
        while len(blob) % 4: blob.append(0)
        v['byteOffset'] = len(blob); blob.extend(data[o:o + v['byteLength']]); a['bufferView'] = len(views); views.append(v); accs.append(a); return len(accs) - 1
    nodes, moved = [], {}
    for i, node in enumerate(j['nodes']):
        if 'mesh' in node:
            m = json.loads(json.dumps(j['meshes'][node['mesh']])); lod = int(re.search(r'_lod(\d)$', m['name'])[1])
            if lod == 0: continue
            m['name'] = node['name'] = re.sub(r'_lod\d$', f'_lod{lod - 1}', m['name'])
            for p in m['primitives']: p['attributes'] = {k: accessor(v) for k, v in p['attributes'].items()}; p['indices'] = accessor(p['indices'])
            node['mesh'] = len(meshes); meshes.append(m)
        moved[i] = len(nodes); nodes.append(node)
    for node in nodes:
        if 'children' in node: node['children'] = [moved[c] for c in node['children']]
    for s in j['skins']: s['joints'] = [moved[c] for c in s['joints']]; s['skeleton'] = moved[s['skeleton']]; s['inverseBindMatrices'] = accessor(s['inverseBindMatrices'])
    j['scenes'][0]['nodes'] = [moved[i] for i in j['scenes'][0]['nodes'] if i in moved]
    while len(blob) % 4: blob.append(0)
    j.update(nodes=nodes, meshes=meshes, accessors=accs, bufferViews=views, buffers=[{'byteLength': len(blob)}])
    t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    out = f'{folder}/human_{cid}_phone.glb.gz'
    open(out, 'wb').write(gzip.compress(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(blob)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob), 9, mtime=0))
    print(cid, len(meshes), 'parts', sum(accs[p['indices']]['count'] // 3 for m in meshes for p in m['primitives']), 'triangles', os.path.getsize(out), 'bytes')
for cid in sys.argv[2:]: pack(sys.argv[1], cid)
