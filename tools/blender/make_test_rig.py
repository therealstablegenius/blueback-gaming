"""Original procedural two-bone test rig, to verify the export pipeline.
  blender -b -P tools/blender/make_test_rig.py -- --out /tmp/rig.blend
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
out = argv[argv.index("--out") + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

armature = bpy.data.armatures.new("RIG_test_leg")
rig = bpy.data.objects.new("RIG_test_leg", armature)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
parent = None
for name, head, tail in (("thigh.L", (0, 0, 1), (0, -0.02, 0.5)), ("shin.L", (0, -0.02, 0.5), (0, 0, 0))):
    bone = armature.edit_bones.new(name)
    bone.head, bone.tail, bone.parent = head, tail, parent
    parent = bone
bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=1, location=(0, 0, 0.5))
mesh = bpy.context.object
mesh.name = "CHR_test_leg"
bpy.ops.object.transform_apply(location=True)
material = bpy.data.materials.new("MAT_test")
mesh.data.materials.append(material)
for name, keep in (("thigh.L", lambda z: z > 0.5), ("shin.L", lambda z: z <= 0.5)):
    group = mesh.vertex_groups.new(name=name)
    group.add([v.index for v in mesh.data.vertices if keep(v.co.z)], 1.0, "REPLACE")
mesh.modifiers.new("rig", "ARMATURE").object = rig
mesh.parent = rig

rig.animation_data_create()
rig.animation_data.action = bpy.data.actions.new("test_leg|bend")
pose = rig.pose.bones["shin.L"]
pose.rotation_mode = "XYZ"
for frame, angle in ((1, 0.0), (15, 0.9), (30, 0.0)):
    pose.rotation_euler = (angle, 0, 0)
    pose.keyframe_insert("rotation_euler", frame=frame)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))
