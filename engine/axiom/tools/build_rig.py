"""Builds the calibration human: an original, fully scripted 1.78 m skinned figure with a walk and idle cycle.

This is a TEST FIGURE for the rig, IK and compression path, not final character art. It fixes the
conventions that real characters must follow: metres, feet at the origin, facing glTF +Z, and these bone names.
Run: npm run rig   ->   source/calibration-human.glb
"""
import bpy, math, os
from mathutils import Vector, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'source', 'calibration-human.glb')
FPS, FRAMES = 30, 32

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# name: (parent, head, tail). Blender axes: Z up, the figure faces -Y, its left side is +X.
B = {
    'hips':  (None,    (0, 0, .95),        (0, 0, 1.07)),
    'spine': ('hips',  (0, 0, 1.07),       (0, -.005, 1.24)),
    'chest': ('spine', (0, -.005, 1.24),   (0, .01, 1.47)),
    'neck':  ('chest', (0, .01, 1.47),     (0, 0, 1.56)),
    'head':  ('neck',  (0, 0, 1.56),       (0, 0, 1.78)),
}
for s, k in (('L', 1), ('R', -1)):
    B.update({
        f'shoulder{s}':  ('chest',          (k*.03, .01, 1.43),  (k*.17, .015, 1.43)),
        f'upperArm{s}':  (f'shoulder{s}',   (k*.17, .015, 1.43), (k*.225, .025, 1.15)),
        f'foreArm{s}':   (f'upperArm{s}',   (k*.225, .025, 1.15), (k*.25, -.015, .90)),
        f'hand{s}':      (f'foreArm{s}',    (k*.25, -.015, .90), (k*.255, -.035, .73)),
        f'upperLeg{s}':  ('hips',           (k*.09, 0, .93),     (k*.095, -.012, .50)),
        f'lowerLeg{s}':  (f'upperLeg{s}',   (k*.095, -.012, .50), (k*.10, .02, .085)),
        f'foot{s}':      (f'lowerLeg{s}',   (k*.10, .02, .085),  (k*.11, -.12, .025)),
        f'toe{s}':       (f'foot{s}',       (k*.11, -.12, .025), (k*.113, -.19, .02)),
    })

arm = bpy.data.armatures.new('CalibrationRig')
rig = bpy.data.objects.new('CalibrationRig', arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for n, (p, h, t) in B.items():
    e = arm.edit_bones.new(n); e.head, e.tail = h, t
    if p: e.parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')

# ---- Body volume: overlapping ellipsoids along anatomical landmarks, fused by a voxel remesh. ----
blobs = []
def blob(c, r): blobs.append((Vector(c), Vector(r if hasattr(r, '__len__') else (r, r, r))))
def limb(a, b, prof, n=14):
    a, b = Vector(a), Vector(b)
    for i in range(n + 1):
        t = i / n; f = t * (len(prof) - 1); j = min(int(f), len(prof) - 2); u = f - j; u = u*u*(3 - 2*u)
        blob(a.lerp(b, t), prof[j] * (1 - u) + prof[j + 1] * u)
TORSO = ((.90,.150,.098,.012),(.95,.160,.105,.014),(1.0,.152,.098,.008),(1.06,.136,.088,0),(1.12,.128,.083,-.004),(1.18,.134,.088,-.005),
                     (1.24,.146,.097,-.004),(1.30,.157,.105,0),(1.36,.160,.104,.004),(1.41,.146,.088,.010),(1.45,.105,.066,.012))
for (z0, *a), (z1, *b) in zip(TORSO, TORSO[1:]):         # 1 cm steps, so the fused surface has no ribs
    for i in range(6):
        t = i / 6; z = z0 + (z1 - z0)*t; rx, ry, y = (p + (q - p)*t for p, q in zip(a, b)); blob((0, y, z), (rx, ry, .062))
limb((0, .012, 1.44), (0, -.002, 1.60), (.064, .055, .054), 6)
blob((0, .004, 1.685), (.074, .092, .094)); blob((0, -.028, 1.635), (.054, .062, .072)); blob((0, -.052, 1.592), (.032, .03, .024)); blob((0, -.096, 1.648), (.011, .014, .02))
for k in (1, -1):
    blob((k*.076, .006, 1.66), (.010, .018, .030))
    blob((k*.055, .066, .955), (.074, .062, .078)); blob((k*.068, -.058, 1.335), (.072, .042, .056))
    limb((k*.06, .012, 1.445), (k*.165, .015, 1.42), (.050, .058, .060), 6)
    limb((k*.172, .015, 1.418), (k*.225, .025, 1.15), (.060, .052, .047, .043, .038))
    limb((k*.225, .025, 1.15), (k*.25, -.015, .90), (.038, .044, .038, .030, .026))
    blob((k*.252, -.022, .855), (.018, .040, .052)); blob((k*.254, -.034, .795), (.015, .036, .055)); blob((k*.246, -.062, .845), (.013, .015, .036))
    limb((k*.088, .004, .91), (k*.095, -.010, .50), (.090, .086, .076, .062, .054), 18)
    limb((k*.095, -.010, .50), (k*.10, .02, .10), (.054, .054, .050, .039, .036), 18)
    blob((k*.097, .030, .37), (.047, .050, .092))
    blob((k*.10, .036, .042), (.034, .042, .042))
    for i in range(8):
        t = i / 7; blob((k*(.10 + .012*t), .02 - .185*t, .046 - .018*t), (.036 + .010*math.sin(math.pi*t), .038, .040 - .014*t))

verts, faces = [], []
for c, r in blobs:
    base = len(verts); U, V = 20, 12
    verts.append(c + Vector((0, 0, r.z)))
    for v in range(1, V):
        th = math.pi * v / V
        for u in range(U):
            ph = 2 * math.pi * u / U
            verts.append(c + Vector((r.x*math.sin(th)*math.cos(ph), r.y*math.sin(th)*math.sin(ph), r.z*math.cos(th))))
    verts.append(c - Vector((0, 0, r.z))); last = len(verts) - 1
    for u in range(U):
        w = (u + 1) % U
        faces.append((base, base + 1 + u, base + 1 + w))
        for v in range(V - 2):
            a = base + 1 + v*U
            faces.append((a + u, a + U + u, a + U + w, a + w))
        a = base + 1 + (V - 2)*U; faces.append((a + u, last, a + w))
me = bpy.data.meshes.new('CalibrationHuman'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
body = bpy.data.objects.new('CalibrationHuman', me); bpy.context.collection.objects.link(body)
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active = body
m = body.modifiers.new('fuse', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .008
m = body.modifiers.new('smooth', 'SMOOTH'); m.factor = .5; m.iterations = 9
m = body.modifiers.new('reduce', 'DECIMATE'); m.ratio = .24
for n in ('fuse', 'smooth', 'reduce'): bpy.ops.object.modifier_apply(modifier=n)
for v in body.data.vertices:
    if v.co.z < .004: v.co.z = .004   # flat soles
for p in body.data.polygons: p.use_smooth = True

# ---- Three materials so clothing, skin and shoes read separately under light. ----
def mat(name, rgb, rough):
    x = bpy.data.materials.new(name); x.use_nodes = True; n = x.node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = (*rgb, 1); n.inputs['Roughness'].default_value = rough; body.data.materials.append(x)
mat('skin', (.20, .095, .052), .52); mat('shirt', (.60, .115, .028), .86); mat('trousers', (.028, .038, .065), .90); mat('shoes', (.045, .042, .040), .55)
import bmesh
bm = bmesh.new(); bm.from_mesh(body.data)
for z in (.075, 1.02, 1.24, 1.485):                      # cut real edges where the materials meet, so hems are straight
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=1e-4)
bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(body.data); bm.free()
for p in body.data.polygons:
    x, y, z = p.center; ax = abs(x)
    if z < .075: i = 3
    elif ax > .185 and z < 1.24: i = 0           # bare arms below the sleeve
    elif z < 1.02: i = 2
    elif z < 1.485: i = 1
    else: i = 0
    p.material_index = i

# ---- Skin weights by bone heat, limited to the 4 influences glTF supports. ----
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
bpy.context.view_layer.objects.active = body
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
unweighted = sum(1 for v in body.data.vertices if not v.groups)
assert unweighted == 0, f'{unweighted} vertices have no bone'

# ---- Animation: joint angles are written about the figure's own axes, then moved into each bone's space. ----
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def turn(bone, *axis_deg):
    q = Quaternion()
    for axis, d in axis_deg: q = Quaternion(axis, math.radians(d)) @ q
    rest = arm.bones[bone].matrix_local.to_quaternion(); pb = rig.pose.bones[bone]
    pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = rest.inverted() @ q @ rest
def curve(keys, t):
    """Smooth periodic interpolation through (phase, value) keys."""
    t %= 1; ks = sorted(keys); ks = [(ks[-1][0]-1, ks[-1][1])] + ks + [(ks[0][0]+1, ks[0][1])]
    for (a, va), (b, vb) in zip(ks, ks[1:]):
        if a <= t <= b: u = (t-a)/(b-a); u = u*u*(3-2*u); return va + (vb-va)*u
# Normal adult gait in degrees over one stride; phase 0 is heel strike.
HIP   = [(0, 27), (.12, 23), (.30, 5), (.50, -11), (.60, -5), (.75, 20), (.88, 29)]
KNEE  = [(0, 4), (.14, 17), (.38, 4), (.52, 22), (.70, 61), (.86, 26), (.96, 3)]
ANKLE = [(0, 1), (.08, -6), (.42, 11), (.60, -17), (.76, 1), (.90, 1)]
def pose(walk, t):
    for s, off in (('L', 0), ('R', .5)):
        p = t + off; k = 1 if s == 'L' else -1; w = walk
        # Rotating about +X swings a hanging limb toward -Y, the way the figure faces, when negative.
        turn(f'upperLeg{s}', (X, -w*curve(HIP, p)), (Y, -k*1.0)); turn(f'lowerLeg{s}', (X, w*curve(KNEE, p) + (1-w)*2)); turn(f'foot{s}', (X, -w*curve(ANKLE, p)))
        turn(f'toe{s}', (X, -w*22*max(0, math.exp(-((p % 1 - .55)/.07)**2))))
        swing = -math.cos(2*math.pi*p)
        turn(f'upperArm{s}', (X, -w*20*swing), (Y, -k*2)); turn(f'foreArm{s}', (X, -(14 + w*(12 + 9*swing))))
    a = 2*math.pi*t
    turn('hips', (Z, walk*4*math.cos(a)), (Y, walk*2.2*math.sin(a))); turn('spine', (Z, -walk*4*math.cos(a)), (X, walk*2))
    turn('chest', (Z, -walk*4*math.cos(a)), (X, (1-walk)*.8*math.sin(a))); turn('neck', (Z, walk*2*math.cos(a))); turn('head', (Z, walk*2*math.cos(a)), (X, -walk*2))
bpy.context.scene.render.fps = FPS
rig.animation_data_create()
def lowest():
    bpy.context.view_layer.update()
    return min(min((rig.pose.bones[f'foot{s}'].head.z - .085), (rig.pose.bones[f'toe{s}'].head.z - .025), (rig.pose.bones[f'toe{s}'].tail.z - .02)) for s in 'LR')
def heel(s): return rig.pose.bones[f'foot{s}'].head.copy()
for name, frames, w in (('walk', FRAMES, 1), ('idle', 90, 0)):
    act = bpy.data.actions.new(name); rig.animation_data.action = act; stance = []
    for f in range(frames + 1):
        pose(w, f / frames)
        hips = rig.pose.bones['hips']; hips.location = (0, 0, 0)
        drop = lowest()                                  # keep the supporting foot on the ground
        hips.location = arm.bones['hips'].matrix_local.to_quaternion().inverted() @ Vector((0, 0, -drop))
        if w: bpy.context.view_layer.update(); stance.append(heel('L').y)
        for pb in rig.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=f)
        hips.keyframe_insert('location', frame=f)
    if w:
        i, j = round(.12*frames), round(.42*frames)
        speed = (stance[j] - stance[i]) / ((j - i) / FPS)
        rig['walkSpeed'] = round(speed, 3); print('walk speed from stance foot: %.3f m/s' % speed)
    tr = rig.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act)
rig.animation_data.action = None

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_extras=True, export_skins=True, export_def_bones=False, export_yup=True, export_optimize_animation_size=True)
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
print(f'calibration-human: {len(body.data.vertices)} vertices, {tris} triangles, {len(arm.bones)} bones -> {os.path.getsize(OUT)} bytes')
