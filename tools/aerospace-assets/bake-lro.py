"""Blender 4.3 offline baking of static educational LRO tiers; see manifest.
blender -b --factory-startup --python bake-lro.py -- decoded.glb OUTPUT_DIR
"""
import bpy, sys, pathlib, math
from mathutils import Vector
source, output = map(pathlib.Path, sys.argv[sys.argv.index("--")+1:])
output.mkdir(parents=True, exist_ok=True)
# NASA 2006 deployed layout: solar array approx. 4.2 m along long axis.
# Decoded back plate's source-space long axis extent: 32.258003.
SCALE=4.2/32.25800323486328
for name, ratio in [('high',1),('medium',0.42),('low',0.18)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    bpy.context.view_layer.update()
    for o in meshes:
        world=o.matrix_world.copy()
        o.parent=None
        o.matrix_world=world
        # Scale about original model origin, preserving all relative positions.
        o.matrix_world.translation*=SCALE
        o.scale*=SCALE
    for o in list(bpy.context.scene.objects):
        if o.type != 'MESH': bpy.data.objects.remove(o,do_unlink=True)
    for o in meshes:
        n=len(o.data.polygons); material=o.data.materials[0].name
        # Preserve all patterned solar-panel faces and small/hard-to-see pieces.
        if ratio<1 and n>320 and not material.startswith('LRO-solarpanel-') :
            bpy.context.view_layer.objects.active=o
            mod=o.modifiers.new('Reserve metric LOD','DECIMATE')
            mod.ratio=max(ratio, 160/n)
            bpy.ops.object.modifier_apply(modifier=mod.name)
    # Merge by exact source material to reduce static draw calls; no invented pivots.
    batches={}
    for o in meshes: batches.setdefault(o.data.materials[0].name,[]).append(o)
    for material, group in batches.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in group: o.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        if len(group)>1: bpy.ops.object.join()
        bpy.context.object.name=material
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    bpy.ops.export_scene.gltf(filepath=str((output/f'{name}.glb').resolve()),export_format='GLB',export_animations=False,export_draco_mesh_compression_enable=False)
