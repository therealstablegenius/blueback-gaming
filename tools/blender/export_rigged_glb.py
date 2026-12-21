"""Headless rigged-GLB export.

  blender -b model.blend -P tools/blender/export_rigged_glb.py -- --out model.glb [--strict]

(or, with the `bpy` wheel:  python tools/blender/export_rigged_glb.py --blend model.blend --out model.glb)

Applies object rotation/scale, checks naming and rig health, then exports glTF binary with skins and
every action. The .blend file on disk is never saved over. Compression happens later in build:assets.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

import naming  # noqa: E402


def apply_transforms(objects):
    """Bake rotation and scale into mesh/armature data (location kept so pivots stay put)."""
    bpy.ops.object.select_all(action="DESELECT")
    targets = [o for o in objects if o.type in {"MESH", "ARMATURE"}]
    for obj in targets:
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        obj.select_set(True)
    if targets:
        bpy.context.view_layer.objects.active = targets[0]
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return len(targets)


def validate(objects):
    problems = []
    for obj in objects:
        if obj.type not in {"MESH", "ARMATURE"}:
            continue
        problems.append(naming.check(obj.type, obj.name))
        if obj.type == "ARMATURE":
            problems += [naming.check("BONE", b.name) for b in obj.data.bones]
            continue
        problems += [naming.check("MATERIAL", s.material.name) for s in obj.material_slots if s.material]
        armature = obj.find_armature()
        if armature:
            bones = {b.name for b in armature.data.bones if b.use_deform}
            groups = {g.index for g in obj.vertex_groups if g.name in bones}
            loose = sum(1 for v in obj.data.vertices if not any(g.group in groups and g.weight > 0 for g in v.groups))
            if loose:
                problems.append(f"mesh '{obj.name}': {loose} vertices have no bone weight")
    problems += [naming.check("ACTION", a.name) for a in bpy.data.actions]
    return [p for p in problems if p]


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("--blend", help="open this file first (needed only when run via the bpy wheel)")
    parser.add_argument("--out", required=True)
    parser.add_argument("--strict", action="store_true", help="fail on naming/rig problems")
    args = parser.parse_args(argv)
    if args.blend:
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    objects = list(bpy.context.view_layer.objects)
    apply_transforms(objects)
    problems = validate(objects)
    for problem in problems:
        print("AXIOM WARN:", problem)
    if problems and args.strict:
        sys.exit(1)
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(args.out), export_format="GLB", export_yup=True,
        export_skins=True, export_animations=True, export_animation_mode="ACTIONS",
        export_morph=True, export_apply=False, export_tangents=False,
        export_cameras=False, export_lights=False,
    )
    print("AXIOM exported", args.out, os.path.getsize(args.out), "bytes")


if __name__ == "__main__":
    main()
