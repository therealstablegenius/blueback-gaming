"""Stage 2 of the Blueback human pipeline (Blender 4.5 LTS, headless): LODs, occlusion, hair layers, rigged GLB.

  blender -b --factory-startup --python-exit-code 1 --python build_humans.py -- --in /tmp/humans --out <floor>/kc3d
Writes human_<id>.glb.gz: standard glTF 2.0 (skin, AXIOM bone names, blink + smile morphs on lod0), gzip for transfer.
Mesh nodes are CHR_<id>_<part>_lod<N>. COLOR_0: skin/eyes/shoes = occlusion; cloth = occlusion, torso flag, distance to hem (5 cm);
hair = root shade in rgb, share of strands that end below this layer in alpha.
"""
import bpy, sys, os, json, gzip, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

arg = sys.argv[sys.argv.index('--') + 1:]; IN, OUT = arg[arg.index('--in') + 1], arg[arg.index('--out') + 1]; os.makedirs(OUT, exist_ok=True)
PARENT = {'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'jaw': 'head', 'eyeL': 'head', 'eyeR': 'head'}
for s in 'LR': PARENT.update({'upperArm' + s: 'chest', 'foreArm' + s: 'upperArm' + s, 'hand' + s: 'foreArm' + s, 'upperLeg' + s: 'hips', 'lowerLeg' + s: 'upperLeg' + s, 'foot' + s: 'lowerLeg' + s})
# Triangles kept per part for lod0 / lod1 / lod2 (0 = part dropped, None = untouched).
KEEP = {'skin': (None, 3000, 750), 'jacket': (7600, 2300, 640), 'pants': (5600, 1700, 480), 'top': (900, 260, 0), 'eyes': (None, 240, 0), 'shoes': (3000, 640, 180), 'hair': (1100, 420, 200), 'bun': (None, 240, 90)}
SHELLS = {'fade': (.0042, (9, 4, 1)), 'afro': (.052, (16, 7, 2)), 'bun': (.0055, (9, 4, 1))}
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

def decimate(P, UV, W, F, X, N, tris):
    if tris is None or len(F) <= tris: return P, UV, W, F, X, N
    me = bpy.data.meshes.new('d'); q, first, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); f = inv[F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])
    me.from_pydata(P[first].tolist(), [], f[ok].tolist()); ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new('r', 'DECIMATE'); m.ratio = tris / ok.sum(); m.use_symmetry = False; bpy.ops.object.modifier_apply(modifier='r')
    n = len(me.vertices); D = np.empty(n * 3); me.vertices.foreach_get('co', D); D = D.reshape(-1, 3); me.calc_loop_triangles(); G = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', G); G = G.reshape(-1, 3)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    # Attributes come from the nearest full-resolution vertices facing the same way: a sleeve resting on the
    # jacket must not borrow the jacket's weights, or the cloth webs when the arm swings.
    f = D[G]; fn = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]); DN = np.zeros_like(D)
    for c in range(3): np.add.at(DN, G[:, c], fn)
    DN = unit(DN); kd = KDTree(len(P))
    for i, v in enumerate(P): kd.insert(v, i)
    kd.balance(); near = [kd.find_n(v, 14) for v in D]; idx = np.array([[k for _, k, _ in n] for n in near]); d = np.array([[r for _, _, r in n] for n in near])
    same = (N[idx] * DN[:, None]).sum(2) > .4; same[~same.any(1)] = True; d = np.where(same, d, 1e3); o = np.argsort(d, 1)[:, :3]
    idx = np.take_along_axis(idx, o, 1); d = np.take_along_axis(d, o, 1); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True)
    mix = lambda A: (A[idx] * w[..., None]).sum(1)
    # A vertex whose weights disagree with its own cloth neighbours still borrowed from the wrong panel: follow the cloth.
    V = mix(W); e = np.unique(np.sort(np.vstack([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]), 1), axis=0); e = np.vstack([e, e[:, ::-1]])
    for _ in range(80):
        m = np.zeros_like(V); np.add.at(m, e[:, 0], V[e[:, 1]]); m /= np.maximum(np.bincount(e[:, 0], minlength=len(V)), 1)[:, None]
        bad = np.abs(V - m).sum(1) > .2; V[bad] = m[bad]
    return D, mix(UV), V, G, mix(X), unit(mix(N))

RAYS = unit(np.random.default_rng(4).normal(size=(56, 3)))
def occlusion(P, N, bvh, reach=.10):
    o = np.empty(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        r = RAYS * np.sign(RAYS @ n)[:, None]; s = Vector(p + n * .0025); hit = tot = 0.
        for d in r:
            c = d @ n; tot += c; h = bvh.ray_cast(s, Vector(d), reach)
            if h[0] is not None: hit += c * (1 - h[3] / reach) ** .5
        o[i] = 1 - hit / tot
    return o

def shade(P, N, k, bvh, reach):
    o = np.empty(len(P))
    for i in np.unique(k): o[k == i] = occlusion(P[k == i], N[k == i], bvh[i], reach)
    return o
def rim_edges(P, F):
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])
    _, i, n = np.unique(np.sort(inv[E], 1), axis=0, return_index=True, return_counts=True); return E[i[n == 1]]
def hem(P, N, UV, W, F, C, depth):
    """Fold open edges inward after decimation, so cloth has visible thickness and a clean rim."""
    B = rim_edges(P, F); u, k = np.unique(B, return_inverse=True); k = k.reshape(-1, 2); n = len(P); m = len(u); dark = C[u].copy(); dark[:, 0] *= .35
    F = np.vstack([F, np.c_[B[:, 1], B[:, 0], n + k[:, 0]], np.c_[B[:, 1], n + k[:, 0], n + k[:, 1]]])
    return np.vstack([P, P[u] - N[u] * depth]), np.vstack([N, N[u]]), np.vstack([UV, UV[u]]), np.vstack([W, W[u]]), F, np.vstack([C, dark])

def panels(P, N, W, F, C, rig, J):
    """Fibre coordinates in metres: along the limb, and around it from the front. Triangles are cut into sleeve, leg and
    torso panels (like a sewn garment), so the weave never stretches across a joint."""
    names = ['torso'] + ['upperArm' + s for s in 'LR'] + ['upperLeg' + s for s in 'LR']; sub = {'upperArm': ('upperArm', 'foreArm', 'hand'), 'upperLeg': ('upperLeg', 'lowerLeg', 'foot')}
    score = np.c_[np.zeros(len(P)), *[W[:, [rig.index(b + n[-1]) for b in sub[n[:-1]]]].sum(1) for n in names[1:]]]; score[:, 0] = 1 - score.sum(1); g = score[F].sum(1).argmax(1)
    u, inv = np.unique(np.c_[F.ravel(), np.repeat(g, 3)], axis=0, return_inverse=True); v, g = u.T; ax = np.array([[0, 0]] + [[J[n][0], J[n][2]] for n in names[1:]])[g]; r = np.array([.15, .06, .06, .08, .08])[g]; Q = P[v]
    return Q, N[v], np.c_[np.abs(np.arctan2(Q[:, 0] - ax[:, 0], Q[:, 2] - ax[:, 1])) * r, Q[:, 1]], W[v], inv.reshape(-1, 3), C[v]

class Glb:
    def __init__(s): s.b = bytearray(); s.j = {'asset': {'version': '2.0', 'generator': 'Blueback tools/characters'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'skins': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    def view(s, a, target=None):
        while len(s.b) % 4: s.b.append(0)
        v = {'buffer': 0, 'byteOffset': len(s.b), 'byteLength': a.nbytes}
        if target: v['target'] = target
        s.b += a.tobytes(); s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, ct, ty, norm=False, target=34962, mm=False):
        d = {'bufferView': s.view(a, target), 'componentType': ct, 'count': len(a) if ty != 'SCALAR' else a.size, 'type': ty}
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def acc_n8(s, n):
        v = s.view(n, 34962); s.j['bufferViews'][v]['byteStride'] = 4; s.j['accessors'].append({'bufferView': v, 'componentType': 5120, 'normalized': True, 'count': len(n), 'type': 'VEC3'}); return len(s.j['accessors']) - 1
    def sparse(s, D):
        k = np.where(np.abs(D).max(1) > 2e-5)[0]
        if not len(k): k = np.array([0])
        v = np.round(D[k], 5).astype('<f4'); s.j['accessors'].append({'componentType': 5126, 'count': len(D), 'type': 'VEC3', 'min': np.minimum(v.min(0), 0).tolist(), 'max': np.maximum(v.max(0), 0).tolist(), 'sparse': {'count': len(k), 'indices': {'bufferView': s.view(k.astype('<u2')), 'componentType': 5123}, 'values': {'bufferView': s.view(v)}}}); return len(s.j['accessors']) - 1
    def save(s, path):
        while len(s.b) % 4: s.b.append(0)
        s.j['buffers'] = [{'byteLength': len(s.b)}]; t = json.dumps(s.j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
        raw = struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(s.b)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(s.b), 0x004E4942) + bytes(s.b)
        open(path, 'wb').write(gzip.compress(raw, 9, mtime=0)); return len(raw)

MAT = {'skin': (.55, .33, .24, .5), 'jacket': (.3, .33, .38, .8), 'pants': (.16, .17, .2, .85), 'top': (.2, .2, .22, .85), 'eyes': (1, 1, 1, .1), 'shoes': (.3, .3, .32, .6), 'sole': (.8, .79, .76, .8), 'hair': (.05, .035, .025, .9), 'bun': (.05, .035, .025, .9)}
def build(cid):
    z = np.load(f'{IN}/{cid}.npz', allow_pickle=False); rig = [str(x) for x in z['rig']]; J = json.loads(str(z['joints'])); meta = json.loads(str(z['meta'])); parts = [p for p in KEEP if p + '_P' in z]
    G = {p: [z[f'{p}_{a}'] for a in ('P', 'UV', 'W', 'F', 'X', 'N')] for p in parts}
    solid = [p for p in parts if p not in ('hair', 'bun', 'eyes')]; off, P, F = 0, [], []
    for p in solid: P.append(G[p][0]); F.append(G[p][3] + off); off += len(P[-1])
    # One occluder per limb: a hanging hand must not leave a baked shadow on the hip once the arm moves away.
    limb = lambda W: np.c_[np.full(len(W), .5), *[W[:, [rig.index(b + s) for b in bs]].sum(1) for bs in (('upperArm', 'foreArm', 'hand'), ('upperLeg', 'lowerLeg', 'foot')) for s in 'LR']].argmax(1)
    P, F = np.vstack(P), np.vstack(F); own = limb(np.vstack([G[p][2] for p in solid])); bvh = [BVHTree.FromPolygons(P.tolist(), F[(own[F] == k).any(1)].tolist()) for k in range(5)]
    g = Glb(); order = ['hips'] + [n for n in list(PARENT)]; node = {}
    for n in order: node[n] = len(g.j['nodes']); o = J[PARENT[n]] if n in PARENT else (0, 0, 0); g.j['nodes'].append({'name': n, 'translation': [round(a - b, 5) for a, b in zip(J[n], o)]})
    for n, p in PARENT.items(): g.j['nodes'][node[p]].setdefault('children', []).append(node[n])
    bind = np.tile(np.eye(4), (len(order), 1, 1)); bind[:, 3, :3] = [-np.array(J[n]) for n in order]
    g.j['skins'] = [{'name': 'RIG_' + cid, 'joints': [node[n] for n in order], 'skeleton': node['hips'], 'inverseBindMatrices': g.acc(bind.reshape(-1, 16).astype('<f4'), 5126, 'MAT4', target=None)}]
    mats = {}; roots = [node['hips']]; stats = {}
    def emit(part, lod, P, N, UV, W, F, C, morph=None):
        if part not in mats: r, gg, b, ro = MAT[part]; mats[part] = len(g.j['materials']); m = {'name': 'MAT_' + part, 'pbrMetallicRoughness': {'baseColorFactor': [r, gg, b, 1], 'metallicFactor': 0, 'roughnessFactor': ro}}; g.j['materials'].append(m)
        full = np.zeros((len(P), len(order))); full[:, [order.index(n) for n in rig]] = W
        if part == 'eyes': full[:] = 0; full[P[:, 0] > 0, order.index('eyeL')] = 1; full[P[:, 0] <= 0, order.index('eyeR')] = 1
        ji = np.argsort(-full, 1)[:, :4]; jw = np.take_along_axis(full, ji, 1); jw /= jw.sum(1, keepdims=True); q = np.floor(jw * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1); ji[q == 0] = 0
        n8 = np.zeros((len(P), 4), 'i1'); n8[:, :3] = np.round(unit(N) * 127)  # KHR_mesh_quantization
        a = {'POSITION': g.acc(np.round(P, 4).astype('<f4'), 5126, 'VEC3', mm=True), 'NORMAL': g.acc_n8(n8), 'TEXCOORD_0': g.acc(np.round(UV, 4).astype('<f4'), 5126, 'VEC2'), 'JOINTS_0': g.acc(ji.astype('u1'), 5121, 'VEC4'), 'WEIGHTS_0': g.acc(q.astype('u1'), 5121, 'VEC4', True), 'COLOR_0': g.acc(np.round(np.clip(C, 0, 1) * 255).astype('u1'), 5121, 'VEC4', True)}
        pr = {'attributes': a, 'indices': g.acc(F.astype('<u2').ravel(), 5123, 'SCALAR', target=34963), 'material': mats[part]}; me = {'name': f'CHR_{cid}_{part}_lod{lod}', 'primitives': [pr]}
        if morph is not None: pr['targets'] = [{'POSITION': g.sparse(m)} for m in morph]; me['extras'] = {'targetNames': ['blink', 'smile']}; me['weights'] = [0, 0]
        g.j['meshes'].append(me); g.j['nodes'].append({'name': me['name'], 'mesh': len(g.j['meshes']) - 1, 'skin': 0}); roots.append(len(g.j['nodes']) - 1); stats[lod] = stats.get(lod, 0) + len(F)
    grey = lambda a: np.c_[a, a, a, np.ones(len(a))]
    for lod in range(3):
        for p in parts:
            k = KEEP[p][lod]
            if k == 0: continue
            if p == 'jacket' and meta['wear'] == 'dress' and k: k = int(k * 1.15)
            P, UV, W, F, X, N = decimate(*G[p], k)
            if p == 'bun': PP = np.vstack([P, P + N * .0035]); n = len(P); emit(p, lod, PP, np.tile(N, (2, 1)), np.tile(UV, (2, 1)), np.tile(W, (2, 1)), np.vstack([F, F + n]), np.vstack([np.tile([.62, .62, .62, 0], (n, 1)), np.tile([.95, .95, .95, .55], (n, 1))])); continue
            if p == 'hair':
                depth, layers = SHELLS[meta['hair']]; n = layers[lod]; rows = []; grow = unit(N * .35 + unit(P - np.array(J['head']) - [0, .035, -.012])) if meta['hair'] == 'afro' else N
                for i in range(n):
                    t = (i + 1) / n; e = X[:, 1]; crown = .55 + .45 * X[:, 0] if meta['hair'] in ('fade', 'afro') else np.ones(len(P)); Q = P + grow * (.0036 - .0026 * (1 - e) + depth * t * crown * (.25 + .75 * e))[:, None]
                    end = np.clip(.05 + .85 * t ** 1.3 * (1.15 - .3 * e) + (1 - e) ** 1.5 * .62, 0, .97) if n > 1 else np.where(e > .25, 0, .5); sh = np.full(len(P), .42 + .58 * t); rows.append((Q, np.c_[sh, sh, sh, end]))
                PP = np.vstack([r[0] for r in rows]); emit('hair', lod, PP, np.tile(N, (n, 1)), np.tile(UV, (n, 1)), np.tile(W, (n, 1)), np.vstack([F + i * len(P) for i in range(n)]), np.vstack([r[1] for r in rows])); continue
            ao = np.ones(len(P)) if p == 'eyes' else shade(P, N, limb(W), bvh, .045 if p == 'skin' else .10)
            if p in ('jacket', 'pants', 'top'):
                rim = P[np.unique(rim_edges(P, F))]; kd = KDTree(len(rim))
                for i, v in enumerate(rim): kd.insert(v, i)
                kd.balance(); hd = np.array([kd.find(v)[2] for v in P]) / .05; body = 1 - W[:, [rig.index(b + s) for s in 'LR' for b in ('upperArm', 'foreArm', 'hand', 'upperLeg', 'lowerLeg', 'foot')]].sum(1)
                C = np.c_[ao, body, hd, .5 + P[:, 0] / .4]; P, N, UV, W, F, C = hem(*panels(P, N, W, F, C, rig, J), .008); emit(p, lod, P, N, UV, W, F, C); continue
            if p == 'eyes': ao = 1 - .55 * step(.0, .75, N[:, 1])   # the upper lid's shadow
            if p == 'shoes':
                s = X[F].mean(1)[:, 0] > .5
                for nm, sel in (('shoes', ~s), ('sole', s)): u, inv = np.unique(F[sel], return_inverse=True); emit(nm, lod, P[u], N[u], UV[u], W[u], inv.reshape(-1, 3), grey(ao[u]))
                continue
            emit(p, lod, P, N, UV, W, F, grey(ao), z['morph'] if p == 'skin' and lod == 0 else None)
    g.j['scenes'][0]['nodes'] = roots; g.j['extras'] = dict(meta, id=cid); raw = g.save(f'{OUT}/human_{cid}.glb.gz'); print('BUILT', cid, stats, raw, os.path.getsize(f'{OUT}/human_{cid}.glb.gz'))
only = arg[arg.index('--only') + 1].split(',') if '--only' in arg else None
for f in sorted(os.listdir(IN)):
    if f.endswith('.npz') and (not only or f[:-4] in only): build(f[:-4])
